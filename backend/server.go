package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
)

// Shop is the data access layer used by the HTTP API.
type Shop interface {
	Ping(ctx context.Context) error
	ListProducts(ctx context.Context, category, query, sortBy string) ([]Product, error)
	GetProduct(ctx context.Context, id int) (Product, bool, error)
	Categories(ctx context.Context) ([]Category, error)
	CreateOrder(ctx context.Context, input OrderInput) (Order, error)
	GetOrder(ctx context.Context, id string) (Order, bool, error)
}

// Server implements the HTTP API of the shop.
type Server struct {
	shop Shop
}

func NewServer(shop Shop) *Server {
	return &Server{shop: shop}
}

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if !strings.HasPrefix(r.URL.Path, "/api/") {
		http.NotFound(w, r)
		return
	}

	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusNoContent)
		return
	}

	s.route(w, r, strings.TrimPrefix(r.URL.Path, "/api"))
}

func (s *Server) route(w http.ResponseWriter, r *http.Request, path string) {
	switch {
	case path == "/health":
		if !allowMethod(w, r, http.MethodGet) {
			return
		}
		if err := s.shop.Ping(r.Context()); err != nil {
			internalError(w, "health check", err)
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})

	case path == "/categories":
		if !allowMethod(w, r, http.MethodGet) {
			return
		}
		categories, err := s.shop.Categories(r.Context())
		if err != nil {
			internalError(w, "list categories", err)
			return
		}
		writeJSON(w, http.StatusOK, categories)

	case path == "/products":
		if !allowMethod(w, r, http.MethodGet) {
			return
		}
		s.handleListProducts(w, r)

	case strings.HasPrefix(path, "/products/"):
		s.handleProduct(w, r, strings.TrimPrefix(path, "/products/"))

	case path == "/orders":
		if !allowMethod(w, r, http.MethodPost) {
			return
		}
		s.handleCreateOrder(w, r)

	case strings.HasPrefix(path, "/orders/"):
		if !allowMethod(w, r, http.MethodGet) {
			return
		}
		s.handleGetOrder(w, r)

	default:
		writeError(w, http.StatusNotFound, "Страница не найдена")
	}
}

func (s *Server) handleListProducts(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	products, err := s.shop.ListProducts(
		r.Context(),
		query.Get("category"),
		query.Get("q"),
		query.Get("sort"),
	)
	if err != nil {
		internalError(w, "list products", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"items": products,
		"total": len(products),
	})
}

func (s *Server) handleProduct(w http.ResponseWriter, r *http.Request, rawID string) {
	if !allowMethod(w, r, http.MethodGet) {
		return
	}
	id, err := strconv.Atoi(strings.TrimSuffix(rawID, "/"))
	if err != nil {
		writeError(w, http.StatusBadRequest, "Некорректный идентификатор товара")
		return
	}
	product, ok, err := s.shop.GetProduct(r.Context(), id)
	if err != nil {
		internalError(w, "get product", err)
		return
	}
	if !ok {
		writeError(w, http.StatusNotFound, "Товар не найден")
		return
	}
	writeJSON(w, http.StatusOK, product)
}

func (s *Server) handleCreateOrder(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)

	var input OrderInput
	decoder := json.NewDecoder(r.Body)
	if err := decoder.Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "Некорректный JSON в запросе")
		return
	}

	order, err := s.shop.CreateOrder(r.Context(), input)
	if err != nil {
		var orderErr *OrderError
		if errors.As(err, &orderErr) {
			writeError(w, orderErr.Status, orderErr.Message)
			return
		}
		internalError(w, "create order", err)
		return
	}

	writeJSON(w, http.StatusCreated, order)
}

func (s *Server) handleGetOrder(w http.ResponseWriter, r *http.Request) {
	id := strings.TrimPrefix(r.URL.Path, "/api/orders/")
	order, ok, err := s.shop.GetOrder(r.Context(), id)
	if err != nil {
		internalError(w, "get order", err)
		return
	}
	if !ok {
		writeError(w, http.StatusNotFound, "Заказ не найден")
		return
	}
	writeJSON(w, http.StatusOK, order)
}

func allowMethod(w http.ResponseWriter, r *http.Request, method string) bool {
	if r.Method == method {
		return true
	}
	w.Header().Set("Allow", method)
	writeError(w, http.StatusMethodNotAllowed, "Метод не поддерживается")
	return false
}

func internalError(w http.ResponseWriter, operation string, err error) {
	log.Printf("%s: %v", operation, err)
	writeError(w, http.StatusInternalServerError, "Внутренняя ошибка сервера")
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(payload); err != nil {
		log.Printf("encode response: %v", err)
	}
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
