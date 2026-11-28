"""Export the cleaned Superstore rows as a compact JS payload for the dashboard."""

import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "superstore_clean.csv"
TARGET = ROOT / "dashboard" / "data.js"

COLUMNS = [
    "order_month",
    "order_year",
    "region",
    "discount_band",
    "sub_category",
    "state",
    "segment",
    "order_id",
    "customer_id",
    "sales",
    "profit",
    "discount",
    "quantity",
]


def main():
    with SOURCE.open(newline="", encoding="utf-8") as handle:
        rows = list(csv.DictReader(handle))

    payload = {
        "columns": COLUMNS,
        "rows": [
            [
                row["order_month"],
                int(row["order_year"]),
                row["region"],
                row["discount_band"],
                row["sub_category"],
                row["state"],
                row["segment"],
                row["order_id"],
                row["customer_id"],
                round(float(row["sales"]), 2),
                round(float(row["profit"]), 2),
                round(float(row["discount"]), 4),
                int(row["quantity"]),
            ]
            for row in rows
        ],
    }

    TARGET.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
    TARGET.write_text("window.DASHBOARD_DATA=" + text + ";\n", encoding="utf-8")
    print(f"Wrote {len(rows)} rows to {TARGET} ({len(text) / 1024:.0f} KB)")


if __name__ == "__main__":
    main()
