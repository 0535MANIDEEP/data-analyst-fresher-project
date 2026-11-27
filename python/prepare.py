"""Clean the raw Superstore CSV and build a local SQLite database.

Run from the project root:  python python/prepare.py
No database server is needed; SQLite is part of Python.
"""
from __future__ import annotations

import sqlite3
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "superstore.csv"
CLEAN = ROOT / "data" / "superstore_clean.csv"
DB = ROOT / "data" / "superstore.db"

RENAME = {
    "Row ID": "row_id",
    "Order ID": "order_id",
    "Order Date": "order_date",
    "Ship Date": "ship_date",
    "Ship Mode": "ship_mode",
    "Customer ID": "customer_id",
    "Customer Name": "customer_name",
    "Segment": "segment",
    "Country": "country",
    "City": "city",
    "State": "state",
    "Postal Code": "postal_code",
    "Region": "region",
    "Product ID": "product_id",
    "Category": "category",
    "Sub-Category": "sub_category",
    "Product Name": "product_name",
    "Sales": "sales",
    "Quantity": "quantity",
    "Discount": "discount",
    "Profit": "profit",
}

TEXT_COLS = [
    "order_id", "ship_mode", "customer_id", "customer_name", "segment",
    "city", "state", "postal_code", "region", "product_id",
    "category", "sub_category", "product_name",
]


def clean(raw: pd.DataFrame) -> pd.DataFrame:
    """Return an analysis-ready copy. Nothing is invented or silently dropped."""
    df = raw.rename(columns=RENAME).copy()

    df["order_date"] = pd.to_datetime(df["order_date"], errors="coerce")
    df["ship_date"] = pd.to_datetime(df["ship_date"], errors="coerce")

    for col in TEXT_COLS:
        df[col] = df[col].astype("string").str.strip()

    # 11 postal codes are blank in the source. Leave them blank rather than guess.
    df["postal_code"] = df["postal_code"].replace({"": pd.NA})

    df["order_month"] = df["order_date"].dt.strftime("%Y-%m")
    df["order_year"] = df["order_date"].dt.year.astype("Int64")
    df["ship_days"] = (df["ship_date"] - df["order_date"]).dt.days
    df["profit_margin"] = (df["profit"] / df["sales"]).round(4)
    df["discount_band"] = pd.cut(
        df["discount"],
        bins=[-0.001, 0, 0.10, 0.20, 0.30, 1.0],
        labels=["0%", "1-10%", "11-20%", "21-30%", "31%+"],
    )

    before = len(df)
    df = df.drop_duplicates().reset_index(drop=True)
    print(f"duplicate rows removed: {before - len(df)}")
    print(f"missing postal codes kept as blank: {df['postal_code'].isna().sum()}")
    print(f"negative shipping durations: {(df['ship_days'] < 0).sum()}")
    return df


def build_database(df: pd.DataFrame) -> None:
    conn = sqlite3.connect(DB)
    try:
        df.to_sql("orders", conn, if_exists="replace", index=False)
        conn.execute("CREATE INDEX IF NOT EXISTS idx_orders_date ON orders(order_date)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id)")
        conn.commit()
    finally:
        conn.close()


def main() -> None:
    raw = pd.read_csv(RAW, encoding="latin-1")
    print(f"raw rows: {len(raw)}")
    df = clean(raw)
    df.to_csv(CLEAN, index=False)
    build_database(df)
    print(f"wrote {CLEAN}")
    print(f"wrote {DB}")


if __name__ == "__main__":
    main()
