package main

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

type fakeShop struct {
	pingErr       error
	products      []Product
	listErr       error
	product       Product
	productFound  bool
	productErr    error
	categories    []Category
	categoriesErr error
	order         Order
	createErr     error
	orderFound    bool
	orderErr      error

	lastCategory  string
	lastQuery     string
	lastSort      string
	lastProductID int
	lastOrderID   string
	lastInput     OrderInput
}

func (f *fakeShop) Ping(context.Context) error { return f.pingErr }

func (f *fakeShop) ListProducts(_ context.Context, category, query, sortBy string) ([]Product, error) {
	f.lastCategory, f.lastQuery, f.lastSort = category, query, sortBy
	if f.listErr != nil {
		return nil, f.listErr
	}
	return f.products, nil
}

func (f *fakeShop) GetProduct(_ context.Context, id int) (Product, bool, error) {
	f.lastProductID = id
	return f.product, f.productFound, f.productErr
}

func (f *fakeShop) Categories(context.Context) ([]Category, error) {
	if f.categoriesErr != nil {
		return nil, f.categoriesErr
	}
	return f.categories, nil
}

func (f *fakeShop) CreateOrder(_ context.Context, input OrderInput) (Order, error) {
	f.lastInput = input
	if f.createErr != nil {
		return Order{}, f.createErr
	}
	return f.order, nil
}

func (f *fakeShop) GetOrder(_ context.Context, id string) (Order, bool, error) {
	f.lastOrderID = id
	return f.order, f.orderFound, f.orderErr
}

func newTestServer() (http.Handler, *fakeShop) {
	shop := &fakeShop{
		products:     seedProducts(),
		product:      seedProducts()[0],
		productFound: true,
		categories: []Category{
			{Slug: "displays", Title: "Дисплеи", Count: 5},
			{Slug: "boards", Title: "Платы", Count: 3},
		},
		order: Order{
			ID:       "ORD-0001",
			Status:   "new",
			Customer: Customer{Name: "Иван"},
			Total:    12990,
		},
		orderFound: true,
	}
	return NewServer(shop), shop
}

func doRequest(t *testing.T, handler http.Handler, method, target, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(method, target, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	return rec
}

func decodeJSON[T any](t *testing.T, rec *httptest.ResponseRecorder) T {
	t.Helper()
	var payload T
	if err := json.Unmarshal(rec.Body.Bytes(), &payload); err != nil {
		t.Fatalf("decode response: %v, body: %s", err, rec.Body.String())
	}
	return payload
}

func assertJSONContentType(t *testing.T, rec *httptest.ResponseRecorder) {
	t.Helper()
	if got := rec.Header().Get("Content-Type"); got != "application/json; charset=utf-8" {
		t.Fatalf("Content-Type = %q", got)
	}
}

func TestHealth(t *testing.T) {
	handler, shop := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/health", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	assertJSONContentType(t, rec)
	if body := decodeJSON[map[string]string](t, rec); body["status"] != "ok" {
		t.Fatalf("status body = %q", body["status"])
	}

	shop.pingErr = errors.New("db is down")
	rec = doRequest(t, handler, http.MethodGet, "/api/health", "")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
	if payload := decodeJSON[map[string]string](t, rec); payload["error"] == "" {
		t.Fatal("expected an error message")
	}
}

func TestListProducts(t *testing.T) {
	handler, shop := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/products?category=displays&q=iphone&sort=price_asc", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	payload := decodeJSON[struct {
		Items []Product `json:"items"`
		Total int       `json:"total"`
	}](t, rec)

	if len(payload.Items) != len(seedProducts()) {
		t.Fatalf("got %d products, want %d", len(payload.Items), len(seedProducts()))
	}
	if payload.Total != len(payload.Items) {
		t.Fatalf("total %d does not match items %d", payload.Total, len(payload.Items))
	}
	if shop.lastCategory != "displays" || shop.lastQuery != "iphone" || shop.lastSort != "price_asc" {
		t.Fatalf("query not forwarded: %q %q %q", shop.lastCategory, shop.lastQuery, shop.lastSort)
	}
}

func TestListProductsEmptyResultIsArray(t *testing.T) {
	handler, shop := newTestServer()
	shop.products = []Product{}

	rec := doRequest(t, handler, http.MethodGet, "/api/products", "")
	body := strings.TrimSpace(rec.Body.String())
	if body != `{"items":[],"total":0}` {
		t.Fatalf("body = %s, want an empty JSON array", body)
	}
}

func TestListProductsFailure(t *testing.T) {
	handler, shop := newTestServer()
	shop.listErr = errors.New("db failed")

	rec := doRequest(t, handler, http.MethodGet, "/api/products", "")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

func TestGetProduct(t *testing.T) {
	handler, shop := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/products/1", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	product := decodeJSON[Product](t, rec)
	if product.ID != 1 || shop.lastProductID != 1 {
		t.Fatalf("unexpected product: %+v (asked for %d)", product, shop.lastProductID)
	}

	shop.productFound = false
	rec = doRequest(t, handler, http.MethodGet, "/api/products/9999", "")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}

	rec = doRequest(t, handler, http.MethodGet, "/api/products/abc", "")
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}

	shop.productErr = errors.New("db failed")
	rec = doRequest(t, handler, http.MethodGet, "/api/products/1", "")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

func TestCategories(t *testing.T) {
	handler, shop := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/categories", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	categories := decodeJSON[[]Category](t, rec)
	if len(categories) != len(shop.categories) {
		t.Fatalf("got %d categories", len(categories))
	}

	shop.categoriesErr = errors.New("db failed")
	rec = doRequest(t, handler, http.MethodGet, "/api/categories", "")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

func TestCreateOrder(t *testing.T) {
	handler, shop := newTestServer()

	body := `{
		"customer": {"name": "Иван", "phone": "+7 900 123-45-67", "address": "Москва, ул. Ленина, 1"},
		"items": [{"productId": 1, "quantity": 2}]
	}`
	rec := doRequest(t, handler, http.MethodPost, "/api/orders", body)
	if rec.Code != http.StatusCreated {
		t.Fatalf("status = %d, want 201, body: %s", rec.Code, rec.Body.String())
	}

	order := decodeJSON[Order](t, rec)
	if order.ID != "ORD-0001" {
		t.Fatalf("order id = %q", order.ID)
	}
	if shop.lastInput.Items[0].ProductID != 1 || shop.lastInput.Items[0].Quantity != 2 {
		t.Fatalf("input not forwarded: %+v", shop.lastInput)
	}
}

func TestCreateOrderBrokenJSON(t *testing.T) {
	handler, _ := newTestServer()

	rec := doRequest(t, handler, http.MethodPost, "/api/orders", `{"customer":`)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}
	if payload := decodeJSON[map[string]string](t, rec); payload["error"] == "" {
		t.Fatal("expected an error message")
	}
}

func TestCreateOrderBusinessErrors(t *testing.T) {
	handler, shop := newTestServer()

	cases := []struct {
		name   string
		err    error
		status int
	}{
		{"validation", &OrderError{Status: http.StatusUnprocessableEntity, Message: "Корзина пуста"}, http.StatusUnprocessableEntity},
		{"unknown product", &OrderError{Status: http.StatusNotFound, Message: "Товар #42 не найден"}, http.StatusNotFound},
		{"no stock", &OrderError{Status: http.StatusConflict, Message: "Недостаточно товара"}, http.StatusConflict},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			shop.createErr = tc.err
			rec := doRequest(t, handler, http.MethodPost, "/api/orders", `{"customer":{},"items":[]}`)
			if rec.Code != tc.status {
				t.Fatalf("status = %d, want %d", rec.Code, tc.status)
			}
			if payload := decodeJSON[map[string]string](t, rec); payload["error"] == "" {
				t.Fatal("expected an error message")
			}
		})
	}
}

func TestCreateOrderInternalError(t *testing.T) {
	handler, shop := newTestServer()
	shop.createErr = errors.New("connection lost")

	rec := doRequest(t, handler, http.MethodPost, "/api/orders", `{"customer":{},"items":[]}`)
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

func TestGetOrder(t *testing.T) {
	handler, shop := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/orders/ORD-0001", "")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200", rec.Code)
	}
	if shop.lastOrderID != "ORD-0001" {
		t.Fatalf("order id not forwarded: %q", shop.lastOrderID)
	}

	shop.orderFound = false
	rec = doRequest(t, handler, http.MethodGet, "/api/orders/ORD-9999", "")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}

	shop.orderErr = errors.New("db failed")
	rec = doRequest(t, handler, http.MethodGet, "/api/orders/ORD-0001", "")
	if rec.Code != http.StatusInternalServerError {
		t.Fatalf("status = %d, want 500", rec.Code)
	}
}

func TestMethodNotAllowed(t *testing.T) {
	handler, _ := newTestServer()

	cases := []struct {
		method string
		path   string
		allow  string
	}{
		{http.MethodDelete, "/api/products", http.MethodGet},
		{http.MethodPost, "/api/products", http.MethodGet},
		{http.MethodPost, "/api/categories", http.MethodGet},
		{http.MethodGet, "/api/orders", http.MethodPost},
		{http.MethodDelete, "/api/orders/ORD-0001", http.MethodGet},
		{http.MethodPut, "/api/products/1", http.MethodGet},
		{http.MethodPost, "/api/health", http.MethodGet},
	}

	for _, tc := range cases {
		t.Run(tc.method+" "+tc.path, func(t *testing.T) {
			rec := doRequest(t, handler, tc.method, tc.path, "")
			if rec.Code != http.StatusMethodNotAllowed {
				t.Fatalf("status = %d, want 405", rec.Code)
			}
			if allow := rec.Header().Get("Allow"); allow != tc.allow {
				t.Fatalf("Allow = %q, want %q", allow, tc.allow)
			}
		})
	}
}

func TestUnknownRoute(t *testing.T) {
	handler, _ := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/nope", "")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
	assertJSONContentType(t, rec)

	rec = doRequest(t, handler, http.MethodGet, "/other", "")
	if rec.Code != http.StatusNotFound {
		t.Fatalf("status = %d, want 404", rec.Code)
	}
}

func TestCORSPreflight(t *testing.T) {
	handler, _ := newTestServer()

	rec := doRequest(t, handler, http.MethodOptions, "/api/products", "")
	if rec.Code != http.StatusNoContent {
		t.Fatalf("status = %d, want 204", rec.Code)
	}
	if origin := rec.Header().Get("Access-Control-Allow-Origin"); origin != "*" {
		t.Fatalf("Access-Control-Allow-Origin = %q, want *", origin)
	}
	if methods := rec.Header().Get("Access-Control-Allow-Methods"); !strings.Contains(methods, "POST") {
		t.Fatalf("Access-Control-Allow-Methods = %q", methods)
	}
}

func TestCORSHeadersOnAPIResponses(t *testing.T) {
	handler, _ := newTestServer()

	rec := doRequest(t, handler, http.MethodGet, "/api/health", "")
	if origin := rec.Header().Get("Access-Control-Allow-Origin"); origin != "*" {
		t.Fatalf("Access-Control-Allow-Origin = %q", origin)
	}
}

func TestRequestBodyLimit(t *testing.T) {
	handler, _ := newTestServer()

	huge := `{"customer":{"name":"` + strings.Repeat("a", 2<<20) + `"},"items":[]}`
	rec := doRequest(t, handler, http.MethodPost, "/api/orders", huge)
	if rec.Code != http.StatusBadRequest {
		t.Fatalf("status = %d, want 400", rec.Code)
	}
}
