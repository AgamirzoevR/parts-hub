package main

import (
	"context"
	"errors"
	"net/http"
	"os"
	"strings"
	"sync"
	"testing"
)

func seededStore(t *testing.T) (*Store, context.Context) {
	t.Helper()
	store, _ := testStore(t)
	ctx := context.Background()
	if err := SeedCatalog(ctx, store.pool); err != nil {
		t.Fatalf("seed catalog: %v", err)
	}
	return store, ctx
}

func TestMigrateIsIdempotent(t *testing.T) {
	store, _ := testStore(t)
	ctx := context.Background()

	for i := 0; i < 2; i++ {
		if err := Migrate(ctx, store.pool); err != nil {
			t.Fatalf("migrate run %d: %v", i, err)
		}
	}
}

func TestSeedIfEmpty(t *testing.T) {
	store, _ := testStore(t)
	ctx := context.Background()

	if err := SeedIfEmpty(ctx, store.pool); err != nil {
		t.Fatalf("first seed: %v", err)
	}
	products, err := store.ListProducts(ctx, "", "", "")
	if err != nil {
		t.Fatalf("list: %v", err)
	}
	if len(products) != 16 {
		t.Fatalf("seeded %d products, want 16", len(products))
	}

	// Sell one item, then ensure the second seed run does not reset stock.
	if _, err := store.CreateOrder(ctx, validOrderInput()); err != nil {
		t.Fatalf("create order: %v", err)
	}
	if err := SeedIfEmpty(ctx, store.pool); err != nil {
		t.Fatalf("second seed: %v", err)
	}
	product, found, err := store.GetProduct(ctx, 3)
	if err != nil || !found {
		t.Fatalf("get product: %v found=%v", err, found)
	}
	if product.Stock != 7 {
		t.Fatalf("stock = %d, want 7 (seed must not run again)", product.Stock)
	}
}

func TestListProductsAll(t *testing.T) {
	store, ctx := seededStore(t)

	products, err := store.ListProducts(ctx, "", "", "")
	if err != nil {
		t.Fatalf("list products: %v", err)
	}
	if len(products) != 16 {
		t.Fatalf("got %d products, want 16", len(products))
	}
	if products[0].ID != 1 {
		t.Fatalf("default order should start with id 1, got %d", products[0].ID)
	}
}

func TestListProductsFilters(t *testing.T) {
	store, ctx := seededStore(t)

	displays, err := store.ListProducts(ctx, "displays", "", "")
	if err != nil {
		t.Fatalf("list displays: %v", err)
	}
	if len(displays) != 5 {
		t.Fatalf("got %d displays, want 5", len(displays))
	}
	for _, p := range displays {
		if p.Category != "displays" {
			t.Fatalf("unexpected category %q", p.Category)
		}
	}

	usb, err := store.ListProducts(ctx, "", "usb", "")
	if err != nil {
		t.Fatalf("search usb: %v", err)
	}
	if len(usb) != 1 || usb[0].SKU != "CN-TYPEC-IP15" {
		t.Fatalf("usb search = %+v", usb)
	}

	iphone, err := store.ListProducts(ctx, "", "  IPHONE  ", "")
	if err != nil {
		t.Fatalf("search iphone: %v", err)
	}
	if len(iphone) == 0 {
		t.Fatal("expected iphone matches")
	}
	for _, p := range iphone {
		haystack := strings.ToLower(p.Name + " " + p.Brand + " " + p.Model + " " + p.SKU + " " + p.Description)
		if !strings.Contains(haystack, "iphone") {
			t.Fatalf("product %q should not match iphone", p.Name)
		}
	}

	batteries, err := store.ListProducts(ctx, "", "аккумулятор", "")
	if err != nil {
		t.Fatalf("search batteries: %v", err)
	}
	if len(batteries) != 2 {
		t.Fatalf("got %d batteries, want 2", len(batteries))
	}

	none, err := store.ListProducts(ctx, "", "несуществующий", "")
	if err != nil {
		t.Fatalf("search empty: %v", err)
	}
	if len(none) != 0 {
		t.Fatalf("expected no results, got %d", len(none))
	}

	combined, err := store.ListProducts(ctx, "displays", "samsung", "")
	if err != nil {
		t.Fatalf("combined filter: %v", err)
	}
	if len(combined) != 1 || combined[0].ID != 3 {
		t.Fatalf("combined filter = %+v", combined)
	}
}

func TestListProductsSorting(t *testing.T) {
	store, ctx := seededStore(t)

	asc, err := store.ListProducts(ctx, "", "", "price_asc")
	if err != nil {
		t.Fatalf("price_asc: %v", err)
	}
	for i := 1; i < len(asc); i++ {
		if asc[i-1].Price > asc[i].Price {
			t.Fatalf("price_asc broken: %d before %d", asc[i-1].Price, asc[i].Price)
		}
	}

	desc, err := store.ListProducts(ctx, "", "", "price_desc")
	if err != nil {
		t.Fatalf("price_desc: %v", err)
	}
	for i := 1; i < len(desc); i++ {
		if desc[i-1].Price < desc[i].Price {
			t.Fatalf("price_desc broken: %d before %d", desc[i-1].Price, desc[i].Price)
		}
	}

	byName, err := store.ListProducts(ctx, "", "", "name")
	if err != nil {
		t.Fatalf("name: %v", err)
	}
	for i := 1; i < len(byName); i++ {
		if byName[i-1].Name > byName[i].Name {
			t.Fatalf("name sort broken: %q before %q", byName[i-1].Name, byName[i].Name)
		}
	}

	fallback, err := store.ListProducts(ctx, "", "", "' OR 1=1 --")
	if err != nil {
		t.Fatalf("fallback sort: %v", err)
	}
	if fallback[0].ID != 1 {
		t.Fatalf("unknown sort should fall back to id, got %d", fallback[0].ID)
	}
}

func TestStoreGetProduct(t *testing.T) {
	store, ctx := seededStore(t)

	product, found, err := store.GetProduct(ctx, 1)
	if err != nil || !found {
		t.Fatalf("get product: %v found=%v", err, found)
	}
	if product.SKU == "" || product.Price != 12990 {
		t.Fatalf("unexpected product: %+v", product)
	}

	if _, found, err := store.GetProduct(ctx, 4242); err != nil || found {
		t.Fatalf("missing product: err=%v found=%v", err, found)
	}
}

func TestStoreCategories(t *testing.T) {
	store, ctx := seededStore(t)

	categories, err := store.Categories(ctx)
	if err != nil {
		t.Fatalf("categories: %v", err)
	}
	if len(categories) != len(categoryOrder) {
		t.Fatalf("got %d categories, want %d", len(categories), len(categoryOrder))
	}

	counts := make(map[string]int, len(categories))
	for _, c := range categories {
		counts[c.Slug] = c.Count
		if c.Title == "" {
			t.Fatalf("category %q has no title", c.Slug)
		}
	}
	if counts["displays"] != 5 || counts["boards"] != 3 || counts["batteries"] != 2 {
		t.Fatalf("unexpected counts: %v", counts)
	}

	if _, err := store.pool.Exec(ctx, `DELETE FROM products WHERE category = 'tools'`); err != nil {
		t.Fatalf("delete tools: %v", err)
	}
	categories, err = store.Categories(ctx)
	if err != nil {
		t.Fatalf("categories after delete: %v", err)
	}
	for _, c := range categories {
		if c.Slug == "tools" && c.Count != 0 {
			t.Fatalf("empty category still has count %d", c.Count)
		}
	}
	if len(categories) != len(categoryOrder) {
		t.Fatalf("empty categories must stay in the list, got %d", len(categories))
	}
}

func TestCreateOrderStoresEverything(t *testing.T) {
	store, ctx := seededStore(t)

	order, err := store.CreateOrder(ctx, validOrderInput())
	if err != nil {
		t.Fatalf("create order: %v", err)
	}

	if order.ID != "ORD-0001" {
		t.Fatalf("order id = %q, want ORD-0001", order.ID)
	}
	if order.Status != "new" {
		t.Fatalf("status = %q", order.Status)
	}
	if order.CreatedAt.IsZero() {
		t.Fatal("createdAt is zero")
	}
	if order.Customer.Name != "Иван Петров" {
		t.Fatalf("customer name = %q, want trimmed", order.Customer.Name)
	}
	if len(order.Items) != 2 {
		t.Fatalf("got %d items, want 2 merged lines", len(order.Items))
	}

	// ids are sorted: 3 (6990) x1, 12 (2990) x3
	if order.Items[0].ProductID != 3 || order.Items[0].Quantity != 1 {
		t.Fatalf("first item = %+v", order.Items[0])
	}
	if order.Items[1].ProductID != 12 || order.Items[1].Quantity != 3 {
		t.Fatalf("second item = %+v", order.Items[1])
	}
	wantTotal := 6990 + 2990*3
	if order.Total != wantTotal {
		t.Fatalf("total = %d, want %d", order.Total, wantTotal)
	}
	if order.Delivery != 0 {
		t.Fatalf("delivery = %d, want free", order.Delivery)
	}

	// Stock is reserved.
	product, _, err := store.GetProduct(ctx, 12)
	if err != nil {
		t.Fatalf("get product: %v", err)
	}
	if product.Stock != 19 {
		t.Fatalf("stock = %d, want 19", product.Stock)
	}

	// The order round-trips through the database.
	stored, found, err := store.GetOrder(ctx, "ord-0001")
	if err != nil || !found {
		t.Fatalf("get order: %v found=%v", err, found)
	}
	if stored.Total != wantTotal || len(stored.Items) != 2 {
		t.Fatalf("stored order = %+v", stored)
	}
	if stored.Items[1].SKU != "BAT-IP13" || stored.Customer.Comment != "После 18:00" {
		t.Fatalf("stored order details = %+v", stored)
	}
}

func TestCreateOrderNumbersIncrement(t *testing.T) {
	store, ctx := seededStore(t)

	first, err := store.CreateOrder(ctx, validOrderInput())
	if err != nil {
		t.Fatalf("first order: %v", err)
	}
	second, err := store.CreateOrder(ctx, validOrderInput())
	if err != nil {
		t.Fatalf("second order: %v", err)
	}

	if first.ID != "ORD-0001" || second.ID != "ORD-0002" {
		t.Fatalf("ids = %q, %q", first.ID, second.ID)
	}

	for _, id := range []string{"ORD-0001", "ORD-0002", "ord-0002"} {
		if _, found, err := store.GetOrder(ctx, id); err != nil || !found {
			t.Fatalf("order %q not found: %v", id, err)
		}
	}
	if _, found, err := store.GetOrder(ctx, "ORD-9999"); err != nil || found {
		t.Fatalf("unknown order: err=%v found=%v", err, found)
	}
}

func TestCreateOrderDelivery(t *testing.T) {
	store, ctx := seededStore(t)

	cheap, err := store.CreateOrder(ctx, OrderInput{
		Customer: Customer{Name: "Пётр", Phone: "+7 900 000-00-00", Address: "Казань, Баумана, 5"},
		Items:    []OrderItemInput{{ProductID: 16, Quantity: 1}},
	})
	if err != nil {
		t.Fatalf("cheap order: %v", err)
	}
	if cheap.Delivery != deliveryCost {
		t.Fatalf("delivery = %d, want %d", cheap.Delivery, deliveryCost)
	}

	if _, err := store.pool.Exec(ctx, `UPDATE products SET price = 5000 WHERE id = 16`); err != nil {
		t.Fatalf("update price: %v", err)
	}
	boundary, err := store.CreateOrder(ctx, OrderInput{
		Customer: Customer{Name: "Пётр", Phone: "+7 900 000-00-00", Address: "Казань, Баумана, 5"},
		Items:    []OrderItemInput{{ProductID: 16, Quantity: 1}},
	})
	if err != nil {
		t.Fatalf("boundary order: %v", err)
	}
	if boundary.Total != 5000 || boundary.Delivery != 0 {
		t.Fatalf("boundary total=%d delivery=%d", boundary.Total, boundary.Delivery)
	}
}

func TestCreateOrderRejectsBadRequests(t *testing.T) {
	store, ctx := seededStore(t)

	cases := []struct {
		name   string
		input  OrderInput
		status int
	}{
		{
			name: "empty cart",
			input: OrderInput{
				Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
			},
			status: http.StatusUnprocessableEntity,
		},
		{
			name: "unknown product",
			input: OrderInput{
				Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
				Items:    []OrderItemInput{{ProductID: 4242, Quantity: 1}},
			},
			status: http.StatusNotFound,
		},
		{
			name: "not enough stock",
			input: OrderInput{
				Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
				Items:    []OrderItemInput{{ProductID: 1, Quantity: 99}},
			},
			status: http.StatusConflict,
		},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			_, err := store.CreateOrder(ctx, tc.input)
			if err == nil {
				t.Fatal("expected an error")
			}
			var orderErr *OrderError
			if !errors.As(err, &orderErr) {
				t.Fatalf("error type = %T", err)
			}
			if orderErr.Status != tc.status {
				t.Fatalf("status = %d, want %d", orderErr.Status, tc.status)
			}
		})
	}

	// A failed order must not reserve stock.
	var orders int
	if err := store.pool.QueryRow(ctx, `SELECT count(*) FROM orders`).Scan(&orders); err != nil {
		t.Fatalf("count orders: %v", err)
	}
	if orders != 0 {
		t.Fatalf("orders = %d, want 0", orders)
	}
	product, _, err := store.GetProduct(ctx, 1)
	if err != nil {
		t.Fatalf("get product: %v", err)
	}
	if product.Stock != 12 {
		t.Fatalf("stock = %d, want 12", product.Stock)
	}
}

func TestCreateOrderAllowsExactStock(t *testing.T) {
	store, ctx := seededStore(t)

	order, err := store.CreateOrder(ctx, OrderInput{
		Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
		Items:    []OrderItemInput{{ProductID: 7, Quantity: 3}},
	})
	if err != nil {
		t.Fatalf("create order: %v", err)
	}
	if order.Total != 7490*3 {
		t.Fatalf("total = %d", order.Total)
	}

	product, _, err := store.GetProduct(ctx, 7)
	if err != nil {
		t.Fatalf("get product: %v", err)
	}
	if product.Stock != 0 {
		t.Fatalf("stock = %d, want 0", product.Stock)
	}

	// The next order cannot take sold out items.
	_, err = store.CreateOrder(ctx, OrderInput{
		Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
		Items:    []OrderItemInput{{ProductID: 7, Quantity: 1}},
	})
	var orderErr *OrderError
	if !errors.As(err, &orderErr) || orderErr.Status != http.StatusConflict {
		t.Fatalf("expected 409, got %v", err)
	}
}

func TestCreateOrderConcurrentStock(t *testing.T) {
	store, ctx := seededStore(t)

	if _, err := store.pool.Exec(ctx, `UPDATE products SET stock = 5 WHERE id = 2`); err != nil {
		t.Fatalf("set stock: %v", err)
	}

	var wg sync.WaitGroup
	results := make(chan error, 2)
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			_, err := store.CreateOrder(ctx, OrderInput{
				Customer: Customer{Name: "Иван", Phone: "1234567", Address: "Москва, Ленина 1"},
				Items:    []OrderItemInput{{ProductID: 2, Quantity: 4}},
			})
			results <- err
		}()
	}
	wg.Wait()
	close(results)

	success, conflicts := 0, 0
	for err := range results {
		if err == nil {
			success++
			continue
		}
		var orderErr *OrderError
		if errors.As(err, &orderErr) && orderErr.Status == http.StatusConflict {
			conflicts++
			continue
		}
		t.Fatalf("unexpected error: %v", err)
	}

	if success != 1 || conflicts != 1 {
		t.Fatalf("success=%d conflicts=%d, want 1/1", success, conflicts)
	}
	product, _, err := store.GetProduct(ctx, 2)
	if err != nil {
		t.Fatalf("get product: %v", err)
	}
	if product.Stock != 1 {
		t.Fatalf("stock = %d, want 1", product.Stock)
	}
}

func TestDatabaseURL(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgres://custom")
	if got := DatabaseURL(); got != "postgres://custom" {
		t.Fatalf("DatabaseURL() = %q", got)
	}

	t.Setenv("DATABASE_URL", "")
	if got := DatabaseURL(); got != DefaultDatabaseURL {
		t.Fatalf("DatabaseURL() = %q, want the default", got)
	}
}

func TestOpenDBRejectsBadURL(t *testing.T) {
	if _, err := OpenDB(context.Background(), "://not-a-url"); err == nil {
		t.Fatal("expected a parse error")
	}
}

func TestStoreReturnsErrorsWhenDatabaseIsDown(t *testing.T) {
	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set, skipping PostgreSQL integration tests")
	}

	ctx := context.Background()
	pool, err := OpenDB(ctx, dsn)
	if err != nil {
		t.Fatalf("open database: %v", err)
	}
	pool.Close()

	store := NewStore(pool)
	if err := store.Ping(ctx); err == nil {
		t.Error("Ping should fail on a closed pool")
	}
	if _, err := store.ListProducts(ctx, "", "", ""); err == nil {
		t.Error("ListProducts should fail on a closed pool")
	}
	if _, _, err := store.GetProduct(ctx, 1); err == nil {
		t.Error("GetProduct should fail on a closed pool")
	}
	if _, err := store.Categories(ctx); err == nil {
		t.Error("Categories should fail on a closed pool")
	}
	if _, err := store.CreateOrder(ctx, validOrderInput()); err == nil {
		t.Error("CreateOrder should fail on a closed pool")
	}
	if _, _, err := store.GetOrder(ctx, "ORD-0001"); err == nil {
		t.Error("GetOrder should fail on a closed pool")
	}
}
