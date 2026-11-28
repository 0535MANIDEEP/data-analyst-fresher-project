# Superstore sales analysis: SQL and Python

A practice project for entry-level data analyst roles. I used the public Kaggle *Sample - Superstore* dataset (via [this GitHub copy](https://gist.github.com/nnbphuong/38db511db14542f3ba9ef16e69d3814c)) and answered questions a sales manager would actually ask.

The file has 9,994 order lines dated 2015-01-03 to 2018-12-30.

## Questions I answered

1. How much did we sell and how much profit did we keep?
2. Which regions and sub-categories make money, and which lose money?
3. Does discounting help or hurt margin?
4. Which customers and states are worth keeping?
5. How often do customers come back?

## What is in this folder

| File | Purpose |
| --- | --- |
| `data/superstore.csv` | Raw downloaded dataset, unchanged |
| `data/superstore_clean.csv` | Cleaned data produced by the notebook and `prepare.py` |
| `data/superstore.db` | Local SQLite database, built from the cleaned data |
| `sql/schema.sql` | Table definition and indexes |
| `sql/analysis.sql` | 14 numbered analytical queries with the business question above each |
| `python/prepare.py` | Cleans the CSV and loads SQLite |
| `python/cleaning_and_exploration.ipynb` | pandas cleaning, checks and cross-checks against the SQL |
| `python/run_analysis.py` | Runs all 14 queries and writes the output file |
| `python/make_charts.py` | Exports three charts with matplotlib |
| `outputs/query_results.txt` | Actual results from every query, saved as evidence |
| `outputs/charts/` | Monthly sales trend, margin by discount band, sales by region |
| `docs/` | Filterable HTML dashboard, published with GitHub Pages |

## Run it

```bash
python python/prepare.py
python python/run_analysis.py
python python/make_charts.py
python python/make_dashboard_data.py
```

Open `python/cleaning_and_exploration.ipynb` in Jupyter to see the cleaning decisions step by step. Only `pandas` is required; SQLite ships with Python.

## Cleaning decisions

- Renamed columns to snake_case so the SQL reads cleanly.
- Parsed both date columns and checked that no date failed to parse.
- Trimmed whitespace from every text field.
- Left the 11 blank postal codes blank rather than guessing a value.
- Removed exact duplicates; this file had none.
- Derived month, year, shipping days, profit margin and discount bands.
- Kept negative profit values. They are real losses, not bad rows to delete.

## Findings

All numbers below come from `outputs/query_results.txt`, not from memory.

- Sales **$2,297,200.86**, profit **$286,397.02**, margin **12.47%** across **5,009 orders** and **793 customers**. Average discount was 15.62%.
- West produced 31.58% of sales at a 14.94% margin. Central had the weakest margin at 7.92%.
- Copiers were the most profitable sub-category at **$55,617.82**. Tables lost **$17,725.48**, Bookcases lost **$3,472.56** and Supplies lost **$1,189.10**. Tables and Bookcases carried average discounts of 26.13% and 21.11%.
- Margin by discount band: 0% = **29.51%**, 11 to 20% = 11.58%, 21 to 30% = **-10.05%**, 31%+ = **-48.16%**. Deep discounting is the clearest driver of losses in this file.
- California was the largest state by sales ($457,687.63) at a 16.69% margin. Texas sold $170,188.05 at a **-15.12%** margin.
- 781 of 793 customers ordered more than once (98.49%), averaging 6.32 orders each.
- 2018 sales were $733,215.26, up 20.36% on 2017. Profit rose 14.24%.

## Dashboard

`docs/index.html` is a filterable dashboard built with plain HTML, CSS and JavaScript — no BI platform licence. Filter by region, discount band, year and sub-category; every KPI and chart recomputes in the browser from the same cleaned rows in `docs/data.js`. It is published at [0535manideep.github.io/data-analyst-fresher-project](https://0535manideep.github.io/data-analyst-fresher-project/).

## What I would do next

- Check whether the loss-making sub-categories are caused by discount policy or by product cost before recommending a price change.
- Add a small test file that asserts the cleaning rules and the headline totals, so the numbers cannot change silently.

## Honest note

This is public sample data, not a company system. The project shows I can clean data, write SQL with CTEs and window functions, and explain what the result means. It does not claim business impact.
