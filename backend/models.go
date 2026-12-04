package main

import "time"

// Product is a spare part for a mobile phone.
type Product struct {
	ID          int    `json:"id"`
	SKU         string `json:"sku"`
	Name        string `json:"name"`
	Brand       string `json:"brand"`
	Model       string `json:"model"`
	Category    string `json:"category"`
	Price       int    `json:"price"` // price in whole rubles
	Stock       int    `json:"stock"`
	Description string `json:"description"`
	Emoji       string `json:"emoji"`
}

// Category is a product group shown in the catalog sidebar.
type Category struct {
	Slug  string `json:"slug"`
	Title string `json:"title"`
	Count int    `json:"count"`
}

// Customer contains contact and delivery details of an order.
type Customer struct {
	Name    string `json:"name"`
	Phone   string `json:"phone"`
	Email   string `json:"email"`
	Address string `json:"address"`
	Comment string `json:"comment"`
}

// OrderItem is a product snapshot at the moment of ordering.
type OrderItem struct {
	ProductID int    `json:"productId"`
	SKU       string `json:"sku"`
	Name      string `json:"name"`
	Price     int    `json:"price"`
	Quantity  int    `json:"quantity"`
	Sum       int    `json:"sum"`
}

// Order is a placed order.
type Order struct {
	ID        string      `json:"id"`
	CreatedAt time.Time   `json:"createdAt"`
	Status    string      `json:"status"`
	Customer  Customer    `json:"customer"`
	Items     []OrderItem `json:"items"`
	Total     int         `json:"total"`
	Delivery  int         `json:"delivery"`
}

// OrderItemInput is a single line of the order creation request.
type OrderItemInput struct {
	ProductID int `json:"productId"`
	Quantity  int `json:"quantity"`
}

// OrderInput is the body of POST /api/orders.
type OrderInput struct {
	Customer Customer         `json:"customer"`
	Items    []OrderItemInput `json:"items"`
}

// OrderError is an error that already knows its HTTP status code.
type OrderError struct {
	Status  int
	Message string
}

func (e *OrderError) Error() string { return e.Message }

var categoryTitles = map[string]string{
	"displays":   "Дисплеи",
	"boards":     "Платы",
	"connectors": "Разъёмы",
	"batteries":  "Аккумуляторы",
	"cameras":    "Камеры",
	"tools":      "Инструменты",
}

var categoryOrder = []string{"displays", "boards", "connectors", "batteries", "cameras", "tools"}
