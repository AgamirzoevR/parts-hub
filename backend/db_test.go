package main

import (
	"context"
	"os"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"
)

// testPool connects to the database from TEST_DATABASE_URL and truncates it.
// Without the variable the integration tests are skipped, so `go test ./...`
// still works on a machine without PostgreSQL.
func testPool(t *testing.T) *pgxpool.Pool {
	t.Helper()

	dsn := os.Getenv("TEST_DATABASE_URL")
	if dsn == "" {
		t.Skip("TEST_DATABASE_URL is not set, skipping PostgreSQL integration tests")
	}

	ctx := context.Background()
	pool, err := OpenDB(ctx, dsn)
	if err != nil {
		t.Fatalf("open test database: %v", err)
	}
	t.Cleanup(pool.Close)

	if err := Migrate(ctx, pool); err != nil {
		t.Fatalf("migrate: %v", err)
	}
	if err := ResetForTests(ctx, pool); err != nil {
		t.Fatalf("reset database: %v", err)
	}
	return pool
}

func testStore(t *testing.T) (*Store, *pgxpool.Pool) {
	t.Helper()
	pool := testPool(t)
	return NewStore(pool), pool
}

// ResetForTests empties every table and restarts the order number sequence.
func ResetForTests(ctx context.Context, pool *pgxpool.Pool) error {
	_, err := pool.Exec(ctx, `
		TRUNCATE order_items, orders, products RESTART IDENTITY;
		ALTER SEQUENCE order_number_seq RESTART WITH 1;`)
	return err
}
