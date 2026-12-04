CREATE TABLE IF NOT EXISTS products (
    id          integer PRIMARY KEY,
    sku         text    NOT NULL UNIQUE,
    name        text    NOT NULL,
    brand       text    NOT NULL,
    model       text    NOT NULL,
    category    text    NOT NULL,
    price       integer NOT NULL CHECK (price >= 0),
    stock       integer NOT NULL CHECK (stock >= 0),
    description text    NOT NULL DEFAULT '',
    emoji       text    NOT NULL DEFAULT '',
    -- Lower-cased searchable text built by the application, so search works
    -- for Cyrillic regardless of the database LC_CTYPE.
    search_text text    NOT NULL DEFAULT ''
);

ALTER TABLE products ADD COLUMN IF NOT EXISTS search_text text NOT NULL DEFAULT '';

CREATE INDEX IF NOT EXISTS products_category_idx ON products (category);

CREATE TABLE IF NOT EXISTS orders (
    id               text        PRIMARY KEY,
    created_at       timestamptz NOT NULL DEFAULT now(),
    status           text        NOT NULL DEFAULT 'new',
    customer_name    text        NOT NULL,
    customer_phone   text        NOT NULL,
    customer_email   text        NOT NULL DEFAULT '',
    customer_address text        NOT NULL,
    customer_comment text        NOT NULL DEFAULT '',
    total            integer     NOT NULL CHECK (total >= 0),
    delivery         integer     NOT NULL CHECK (delivery >= 0)
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);

CREATE TABLE IF NOT EXISTS order_items (
    order_id   text    NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    position   integer NOT NULL,
    product_id integer NOT NULL,
    sku        text    NOT NULL,
    name       text    NOT NULL,
    price      integer NOT NULL CHECK (price >= 0),
    quantity   integer NOT NULL CHECK (quantity > 0),
    sum        integer NOT NULL CHECK (sum >= 0),
    PRIMARY KEY (order_id, position)
);

CREATE SEQUENCE IF NOT EXISTS order_number_seq;
