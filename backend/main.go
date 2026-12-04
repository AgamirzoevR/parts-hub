package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	connectCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()

	pool, err := OpenDB(connectCtx, DatabaseURL())
	if err != nil {
		log.Fatalf("database: %v", err)
	}
	defer pool.Close()

	if err := Migrate(connectCtx, pool); err != nil {
		log.Fatalf("database: %v", err)
	}
	if err := SeedIfEmpty(connectCtx, pool); err != nil {
		log.Fatalf("database: %v", err)
	}

	server := &http.Server{
		Addr:              ":" + port,
		Handler:           NewServer(NewStore(pool)),
		ReadHeaderTimeout: 5 * time.Second,
	}

	go func() {
		log.Printf("parts shop API is listening on http://localhost:%s", port)
		if err := server.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatalf("server stopped: %v", err)
		}
	}()

	<-ctx.Done()
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer shutdownCancel()
	if err := server.Shutdown(shutdownCtx); err != nil {
		log.Printf("shutdown: %v", err)
	}
	log.Println("server stopped")
}
