"""Export three charts from the cleaned data for the project README."""
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
CLEAN = ROOT / "data" / "superstore_clean.csv"
OUT = ROOT / "outputs" / "charts"

df = pd.read_csv(CLEAN)
OUT.mkdir(parents=True, exist_ok=True)

monthly = df.groupby("order_month", as_index=False)["sales"].sum()
monthly["ma3"] = monthly["sales"].rolling(3).mean()
fig, ax = plt.subplots(figsize=(11, 4))
ax.plot(monthly["order_month"], monthly["sales"], color="#9bb8c4", label="Monthly sales")
ax.plot(monthly["order_month"], monthly["ma3"], color="#173f5f", linewidth=2, label="3-month average")
ax.set_title("Sales by month, 2015-2018")
ax.set_ylabel("Sales (USD)")
ax.legend(frameon=False)
ax.tick_params(axis="x", rotation=90, labelsize=7)
fig.tight_layout()
fig.savefig(OUT / "monthly_sales.png", dpi=140)
plt.close(fig)

band = (df.groupby("discount_band", observed=True)
          .apply(lambda g: g["profit"].sum() / g["sales"].sum(), include_groups=False))
fig, ax = plt.subplots(figsize=(7, 4))
colors = ["#2e7d32" if v >= 0 else "#c62828" for v in band.values]
ax.bar(band.index.astype(str), band.values * 100, color=colors)
ax.axhline(0, color="#333333", linewidth=0.8)
ax.set_title("Profit margin by discount band")
ax.set_ylabel("Margin (%)")
fig.tight_layout()
fig.savefig(OUT / "discount_margin.png", dpi=140)
plt.close(fig)

region = (df.groupby("region")
            .agg(sales=("sales", "sum"), profit=("profit", "sum"))
            .sort_values("sales", ascending=False))
region["margin"] = region["profit"] / region["sales"] * 100
fig, ax = plt.subplots(figsize=(7, 4))
ax.bar(region.index, region["sales"] / 1000, color="#173f5f")
ax.set_title("Sales by region (bar) and margin (labels)")
ax.set_ylabel("Sales (USD thousands)")
for i, (_, row) in enumerate(region.iterrows()):
    ax.text(i, row["sales"] / 1000, f"{row['margin']:.1f}%", ha="center", va="bottom", fontsize=9)
fig.tight_layout()
fig.savefig(OUT / "region_sales.png", dpi=140)
plt.close(fig)

print("wrote", OUT)
