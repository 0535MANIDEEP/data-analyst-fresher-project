-- Table used by analysis.sql. Built automatically by python/prepare.py.
-- Run `python python/prepare.py` first; it loads all 9,994 rows into a local SQLite file.

CREATE TABLE orders (
    row_id          INTEGER,
    order_id        TEXT,
    order_date      TEXT,   -- ISO YYYY-MM-DD
    ship_date       TEXT,
    ship_mode       TEXT,
    customer_id     TEXT,
    customer_name   TEXT,
    segment         TEXT,
    country         TEXT,
    city            TEXT,
    state           TEXT,
    postal_code     TEXT,   -- 11 source values are blank; kept blank, not guessed
    region          TEXT,
    product_id      TEXT,
    category        TEXT,
    sub_category    TEXT,
    product_name    TEXT,
    sales           REAL,
    quantity        INTEGER,
    discount        REAL,
    profit          REAL,
    order_month     TEXT,   -- derived: YYYY-MM
    order_year      INTEGER,
    ship_days       INTEGER,
    profit_margin   REAL,   -- profit / sales
    discount_band   TEXT
);

CREATE INDEX idx_orders_date ON orders(order_date);
CREATE INDEX idx_orders_customer ON orders(customer_id);
