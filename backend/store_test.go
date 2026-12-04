package main

import (
	"errors"
	"net/http"
	"reflect"
	"strings"
	"testing"
)

func TestDeliveryFor(t *testing.T) {
	cases := []struct {
		total int
		want  int
	}{
		{0, deliveryCost},
		{1, deliveryCost},
		{4999, deliveryCost},
		{5000, 0},
		{12990, 0},
	}
	for _, tc := range cases {
		if got := deliveryFor(tc.total); got != tc.want {
			t.Errorf("deliveryFor(%d) = %d, want %d", tc.total, got, tc.want)
		}
	}
}

func validOrderInput() OrderInput {
	return OrderInput{
		Customer: Customer{
			Name:    "  Иван Петров ",
			Phone:   " +7 900 123-45-67 ",
			Email:   " ivan@example.com ",
			Address: " Москва, ул. Ленина, 1 ",
			Comment: " После 18:00 ",
		},
		Items: []OrderItemInput{
			{ProductID: 12, Quantity: 2},
			{ProductID: 3, Quantity: 1},
			{ProductID: 12, Quantity: 1},
		},
	}
}

func TestPrepareOrderMergesAndSorts(t *testing.T) {
	customer, quantities, ids, err := prepareOrder(validOrderInput())
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if customer.Name != "Иван Петров" || customer.Comment != "После 18:00" {
		t.Fatalf("customer was not trimmed: %+v", customer)
	}
	wantQuantities := map[int]int{3: 1, 12: 3}
	if !reflect.DeepEqual(quantities, wantQuantities) {
		t.Fatalf("quantities = %v, want %v", quantities, wantQuantities)
	}
	if !reflect.DeepEqual(ids, []int{3, 12}) {
		t.Fatalf("ids = %v, want sorted [3 12]", ids)
	}
}

func TestPrepareOrderValidation(t *testing.T) {
	cases := []struct {
		name    string
		mutate  func(*OrderInput)
		message string
	}{
		{"short name", func(in *OrderInput) { in.Customer.Name = " И " }, "Укажите имя получателя"},
		{"short phone", func(in *OrderInput) { in.Customer.Phone = "123" }, "Укажите корректный телефон"},
		{"phone without digits", func(in *OrderInput) { in.Customer.Phone = "позвоните мне" }, "Укажите корректный телефон"},
		{"short address", func(in *OrderInput) { in.Customer.Address = "Мск" }, "Укажите адрес доставки"},
		{"empty cart", func(in *OrderInput) { in.Items = nil }, "Корзина пуста"},
		{"zero quantity", func(in *OrderInput) { in.Items[0].Quantity = 0 }, "Количество товара должно быть от 1 до 99"},
		{"too many", func(in *OrderInput) { in.Items[0].Quantity = 100 }, "Количество товара должно быть от 1 до 99"},
	}

	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			input := validOrderInput()
			tc.mutate(&input)

			_, _, _, err := prepareOrder(input)
			if err == nil {
				t.Fatal("expected a validation error")
			}
			var orderErr *OrderError
			if !errors.As(err, &orderErr) {
				t.Fatalf("error type = %T, want *OrderError", err)
			}
			if orderErr.Status != http.StatusUnprocessableEntity {
				t.Fatalf("status = %d, want 422", orderErr.Status)
			}
			if orderErr.Message != tc.message {
				t.Fatalf("message = %q, want %q", orderErr.Message, tc.message)
			}
		})
	}
}

func TestDigitCount(t *testing.T) {
	cases := map[string]int{
		"+7 900 123-45-67": 11,
		"123":              3,
		"позвоните мне":    0,
		"":                 0,
	}
	for value, want := range cases {
		if got := digitCount(value); got != want {
			t.Errorf("digitCount(%q) = %d, want %d", value, got, want)
		}
	}
}

func TestSearchText(t *testing.T) {
	text := searchText(Product{
		Name:        "Дисплей iPhone 13 OLED",
		Brand:       "Apple",
		Model:       "iPhone 13",
		SKU:         "DSP-IP13-OLED",
		Description: "Оригинальный модуль",
	})

	for _, want := range []string{"дисплей", "iphone", "apple", "dsp-ip13-oled", "оригинальный"} {
		if !strings.Contains(text, want) {
			t.Errorf("searchText does not contain %q: %q", want, text)
		}
	}
}

func TestNormalizeCustomer(t *testing.T) {
	got := normalizeCustomer(Customer{
		Name:    "  Иван  ",
		Phone:   " 123456 ",
		Email:   " a@b.c ",
		Address: " Москва ",
		Comment: "  ",
	})
	want := Customer{Name: "Иван", Phone: "123456", Email: "a@b.c", Address: "Москва", Comment: ""}
	if got != want {
		t.Fatalf("normalizeCustomer = %+v, want %+v", got, want)
	}
}

func TestOrderByClause(t *testing.T) {
	cases := map[string]string{
		"":                           "id ASC",
		"name":                       "name ASC, id ASC",
		"price_asc":                  "price ASC, id ASC",
		"price_desc":                 "price DESC, id ASC",
		"id; DROP TABLE products;--": "id ASC",
		"PRICE_ASC":                  "id ASC",
	}
	for sortBy, want := range cases {
		if got := orderByClause(sortBy); got != want {
			t.Errorf("orderByClause(%q) = %q, want %q", sortBy, got, want)
		}
	}
}

func TestOrderErrorImplementsError(t *testing.T) {
	err := error(&OrderError{Status: 409, Message: "нет на складе"})
	if err.Error() != "нет на складе" {
		t.Fatalf("Error() = %q", err.Error())
	}
}

func TestSeedProductsAreConsistent(t *testing.T) {
	products := seedProducts()
	if len(products) != 16 {
		t.Fatalf("seed has %d products, want 16", len(products))
	}

	ids := make(map[int]bool, len(products))
	skus := make(map[string]bool, len(products))
	for _, p := range products {
		if ids[p.ID] {
			t.Fatalf("duplicate product id %d", p.ID)
		}
		if skus[p.SKU] {
			t.Fatalf("duplicate sku %q", p.SKU)
		}
		ids[p.ID] = true
		skus[p.SKU] = true

		if p.Price <= 0 || p.Stock < 0 {
			t.Fatalf("product %q has invalid price/stock", p.Name)
		}
		if _, ok := categoryTitles[p.Category]; !ok {
			t.Fatalf("product %q uses unknown category %q", p.Name, p.Category)
		}
	}

	for _, slug := range categoryOrder {
		if categoryTitles[slug] == "" {
			t.Fatalf("category %q has no title", slug)
		}
	}
}
