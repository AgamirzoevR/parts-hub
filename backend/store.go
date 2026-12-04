package main

import (
	"context"
	"errors"
	"fmt"
	"sort"
	"strings"
	"unicode"
	"unicode/utf8"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// Store persists the catalog and orders in PostgreSQL.
type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

// Ping verifies that the database is reachable.
func (s *Store) Ping(ctx context.Context) error {
	return s.pool.Ping(ctx)
}

const productColumns = "id, sku, name, brand, model, category, price, stock, description, emoji"

// ListProducts returns the filtered and sorted catalog.
func (s *Store) ListProducts(ctx context.Context, category, query, sortBy string) ([]Product, error) {
	query = strings.ToLower(strings.TrimSpace(query))
	category = strings.TrimSpace(category)

	rows, err := s.pool.Query(ctx, `
		SELECT `+productColumns+`
		FROM products
		WHERE ($1 = '' OR category = $1)
		  AND ($2 = '' OR position($2 in search_text) > 0)
		ORDER BY `+orderByClause(sortBy),
		category, query,
	)
	if err != nil {
		return nil, fmt.Errorf("list products: %w", err)
	}
	defer rows.Close()

	products, err := scanProducts(rows)
	if err != nil {
		return nil, err
	}
	return products, nil
}

// orderByClause maps the public sort values to a fixed SQL fragment.
// Unknown values fall back to the default order.
func orderByClause(sortBy string) string {
	switch sortBy {
	case "price_asc":
		return "price ASC, id ASC"
	case "price_desc":
		return "price DESC, id ASC"
	case "name":
		return "name ASC, id ASC"
	default:
		return "id ASC"
	}
}

func scanProducts(rows pgx.Rows) ([]Product, error) {
	products := make([]Product, 0, 16)
	for rows.Next() {
		var p Product
		if err := rows.Scan(&p.ID, &p.SKU, &p.Name, &p.Brand, &p.Model, &p.Category, &p.Price, &p.Stock, &p.Description, &p.Emoji); err != nil {
			return nil, fmt.Errorf("scan product: %w", err)
		}
		products = append(products, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate products: %w", err)
	}
	return products, nil
}

// GetProduct returns a single product by ID.
func (s *Store) GetProduct(ctx context.Context, id int) (Product, bool, error) {
	var p Product
	err := s.pool.QueryRow(ctx, `SELECT `+productColumns+` FROM products WHERE id = $1`, id).
		Scan(&p.ID, &p.SKU, &p.Name, &p.Brand, &p.Model, &p.Category, &p.Price, &p.Stock, &p.Description, &p.Emoji)
	if errors.Is(err, pgx.ErrNoRows) {
		return Product{}, false, nil
	}
	if err != nil {
		return Product{}, false, fmt.Errorf("get product %d: %w", id, err)
	}
	return p, true, nil
}

// Categories returns all known categories with product counts, empty ones included.
func (s *Store) Categories(ctx context.Context) ([]Category, error) {
	rows, err := s.pool.Query(ctx, `SELECT category, count(*) FROM products GROUP BY category`)
	if err != nil {
		return nil, fmt.Errorf("count categories: %w", err)
	}
	defer rows.Close()

	counts := make(map[string]int, len(categoryOrder))
	for rows.Next() {
		var slug string
		var count int
		if err := rows.Scan(&slug, &count); err != nil {
			return nil, fmt.Errorf("scan category: %w", err)
		}
		counts[slug] = count
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterate categories: %w", err)
	}

	result := make([]Category, 0, len(categoryOrder))
	for _, slug := range categoryOrder {
		result = append(result, Category{
			Slug:  slug,
			Title: categoryTitles[slug],
			Count: counts[slug],
		})
	}
	return result, nil
}

const deliveryCost = 350
const freeDeliveryFrom = 5000

func deliveryFor(total int) int {
	if total >= freeDeliveryFrom {
		return 0
	}
	return deliveryCost
}

// digitCount returns the number of digits, mirroring the frontend phone check.
func digitCount(value string) int {
	count := 0
	for _, r := range value {
		if unicode.IsDigit(r) {
			count++
		}
	}
	return count
}

// searchText builds the lower-cased haystack used by the catalog search.
// It runs in Go so the result does not depend on the database locale.
func searchText(p Product) string {
	return strings.ToLower(strings.Join([]string{
		p.Name, p.Brand, p.Model, p.SKU, p.Description,
	}, " "))
}

// normalizeCustomer trims every text field of the customer.
func normalizeCustomer(c Customer) Customer {
	return Customer{
		Name:    strings.TrimSpace(c.Name),
		Phone:   strings.TrimSpace(c.Phone),
		Email:   strings.TrimSpace(c.Email),
		Address: strings.TrimSpace(c.Address),
		Comment: strings.TrimSpace(c.Comment),
	}
}

// prepareOrder validates the request and merges duplicated product lines.
// The returned ids are sorted, which keeps row locking deterministic.
func prepareOrder(input OrderInput) (Customer, map[int]int, []int, *OrderError) {
	customer := normalizeCustomer(input.Customer)

	if utf8.RuneCountInString(customer.Name) < 2 {
		return Customer{}, nil, nil, &OrderError{Status: 422, Message: "Укажите имя получателя"}
	}
	if digitCount(customer.Phone) < 6 {
		return Customer{}, nil, nil, &OrderError{Status: 422, Message: "Укажите корректный телефон"}
	}
	if utf8.RuneCountInString(customer.Address) < 5 {
		return Customer{}, nil, nil, &OrderError{Status: 422, Message: "Укажите адрес доставки"}
	}
	if len(input.Items) == 0 {
		return Customer{}, nil, nil, &OrderError{Status: 422, Message: "Корзина пуста"}
	}

	quantities := make(map[int]int, len(input.Items))
	for _, item := range input.Items {
		if item.Quantity < 1 || item.Quantity > 99 {
			return Customer{}, nil, nil, &OrderError{Status: 422, Message: "Количество товара должно быть от 1 до 99"}
		}
		quantities[item.ProductID] += item.Quantity
	}

	ids := make([]int, 0, len(quantities))
	for id := range quantities {
		ids = append(ids, id)
	}
	sort.Ints(ids)

	return customer, quantities, ids, nil
}

// CreateOrder validates the cart, reserves stock and stores the order in one transaction.
func (s *Store) CreateOrder(ctx context.Context, input OrderInput) (Order, error) {
	customer, quantities, ids, orderErr := prepareOrder(input)
	if orderErr != nil {
		return Order{}, orderErr
	}

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return Order{}, fmt.Errorf("begin order: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	rows, err := tx.Query(ctx, `
		SELECT id, sku, name, price, stock
		FROM products
		WHERE id = ANY($1)
		ORDER BY id
		FOR UPDATE`, ids)
	if err != nil {
		return Order{}, fmt.Errorf("lock products: %w", err)
	}

	type lockedProduct struct {
		SKU   string
		Name  string
		Price int
		Stock int
	}
	locked := make(map[int]lockedProduct, len(ids))
	for rows.Next() {
		var id int
		var p lockedProduct
		if err := rows.Scan(&id, &p.SKU, &p.Name, &p.Price, &p.Stock); err != nil {
			rows.Close()
			return Order{}, fmt.Errorf("scan locked product: %w", err)
		}
		locked[id] = p
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return Order{}, fmt.Errorf("iterate locked products: %w", err)
	}

	for _, id := range ids {
		p, ok := locked[id]
		if !ok {
			return Order{}, &OrderError{Status: 404, Message: fmt.Sprintf("Товар #%d не найден", id)}
		}
		if p.Stock < quantities[id] {
			return Order{}, &OrderError{
				Status:  409,
				Message: fmt.Sprintf("Недостаточно товара «%s» на складе", p.Name),
			}
		}
	}

	var number int64
	if err := tx.QueryRow(ctx, `SELECT nextval('order_number_seq')`).Scan(&number); err != nil {
		return Order{}, fmt.Errorf("next order number: %w", err)
	}
	orderID := fmt.Sprintf("ORD-%04d", number)

	order := Order{
		ID:       orderID,
		Status:   "new",
		Customer: customer,
		Items:    make([]OrderItem, 0, len(ids)),
	}
	for _, id := range ids {
		p := locked[id]
		qty := quantities[id]
		sum := p.Price * qty
		order.Items = append(order.Items, OrderItem{
			ProductID: id,
			SKU:       p.SKU,
			Name:      p.Name,
			Price:     p.Price,
			Quantity:  qty,
			Sum:       sum,
		})
		order.Total += sum
	}
	order.Delivery = deliveryFor(order.Total)

	if err := tx.QueryRow(ctx, `
		INSERT INTO orders (
			id, status, customer_name, customer_phone, customer_email,
			customer_address, customer_comment, total, delivery
		)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING created_at`,
		order.ID, order.Status, customer.Name, customer.Phone, customer.Email,
		customer.Address, customer.Comment, order.Total, order.Delivery,
	).Scan(&order.CreatedAt); err != nil {
		return Order{}, fmt.Errorf("insert order: %w", err)
	}

	for position, item := range order.Items {
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_items (order_id, position, product_id, sku, name, price, quantity, sum)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
			order.ID, position, item.ProductID, item.SKU, item.Name, item.Price, item.Quantity, item.Sum,
		); err != nil {
			return Order{}, fmt.Errorf("insert order item: %w", err)
		}
		if _, err := tx.Exec(ctx, `UPDATE products SET stock = stock - $2 WHERE id = $1`, item.ProductID, item.Quantity); err != nil {
			return Order{}, fmt.Errorf("reserve stock: %w", err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return Order{}, fmt.Errorf("commit order: %w", err)
	}

	return order, nil
}

// GetOrder returns a stored order by ID. IDs are case-insensitive.
func (s *Store) GetOrder(ctx context.Context, id string) (Order, bool, error) {
	id = strings.ToUpper(strings.TrimSpace(id))

	var order Order
	err := s.pool.QueryRow(ctx, `
		SELECT id, created_at, status, customer_name, customer_phone,
		       customer_email, customer_address, customer_comment, total, delivery
		FROM orders
		WHERE id = $1`, id).
		Scan(
			&order.ID, &order.CreatedAt, &order.Status,
			&order.Customer.Name, &order.Customer.Phone, &order.Customer.Email,
			&order.Customer.Address, &order.Customer.Comment,
			&order.Total, &order.Delivery,
		)
	if errors.Is(err, pgx.ErrNoRows) {
		return Order{}, false, nil
	}
	if err != nil {
		return Order{}, false, fmt.Errorf("get order %q: %w", id, err)
	}

	rows, err := s.pool.Query(ctx, `
		SELECT product_id, sku, name, price, quantity, sum
		FROM order_items
		WHERE order_id = $1
		ORDER BY position`, id)
	if err != nil {
		return Order{}, false, fmt.Errorf("load order items: %w", err)
	}
	defer rows.Close()

	order.Items = make([]OrderItem, 0, 4)
	for rows.Next() {
		var item OrderItem
		if err := rows.Scan(&item.ProductID, &item.SKU, &item.Name, &item.Price, &item.Quantity, &item.Sum); err != nil {
			return Order{}, false, fmt.Errorf("scan order item: %w", err)
		}
		order.Items = append(order.Items, item)
	}
	if err := rows.Err(); err != nil {
		return Order{}, false, fmt.Errorf("iterate order items: %w", err)
	}

	return order, true, nil
}
