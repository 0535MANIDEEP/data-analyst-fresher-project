"""Run every query in sql/analysis.sql against the local SQLite database."""
from __future__ import annotations

import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SQL_FILE = ROOT / "sql" / "analysis.sql"
DB = ROOT / "data" / "superstore.db"
OUT = ROOT / "outputs" / "query_results.txt"


def format_table(columns: list[str], rows: list[tuple]) -> str:
    lines = [" | ".join(columns)]
    lines.append("-+-".join("-" * len(c) for c in columns))
    for row in rows:
        lines.append(" | ".join("NULL" if v is None else str(v) for v in row))
    return "\n".join(lines)


def main() -> None:
    text = SQL_FILE.read_text(encoding="utf-8")
    parts = re.split(r"(?m)^-- (Q\d+ \| .+)$", text)

    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    sections: list[str] = []

    for i in range(1, len(parts), 2):
        title = parts[i].strip()
        statement = parts[i + 1].strip()
        cur = conn.execute(statement)
        columns = [d[0] for d in cur.description]
        rows = [tuple(r) for r in cur.fetchall()]
        sections.append(f"{title}\n{format_table(columns, rows)}\nrows returned: {len(rows)}")
        print(f"{title} -> {len(rows)} rows")

    conn.close()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("\n\n".join(sections) + "\n", encoding="utf-8")
    print(f"wrote {OUT}")


if __name__ == "__main__":
    main()
