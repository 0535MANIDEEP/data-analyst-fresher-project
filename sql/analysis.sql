-- Superstore sales analysis. SQLite syntax.
-- Each block is numbered so run_analysis.py can execute them one by one.
-- Business questions are written above each query.

-- Q01 | Overall business snapshot: how big is the business and how profitable?
SELECT
    ROUND(SUM(sales), 2)                       AS total_sales,
    ROUND(SUM(profit), 2)                      AS total_profit,
    ROUND(SUM(profit) / SUM(sales), 4)         AS profit_margin,
    COUNT(DISTINCT order_id)                   AS orders,
    COUNT(DISTINCT customer_id)                AS customers,
    ROUND(AVG(discount), 4)                    AS avg_discount
FROM orders;

-- Q02 | Monthly sales trend with a 3-month moving average (window function)
WITH monthly AS (
    SELECT order_month,
           SUM(sales)  AS sales,
           SUM(profit) AS profit
    FROM orders
    GROUP BY order_month
)
SELECT order_month,
       ROUND(sales, 2)  AS sales,
       ROUND(profit, 2) AS profit,
       ROUND(AVG(sales) OVER (
           ORDER BY order_month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
       ), 2) AS sales_ma3
FROM monthly
ORDER BY order_month;

-- Q03 | Year on year sales and profit growth (LAG)
WITH yearly AS (
    SELECT order_year, SUM(sales) AS sales, SUM(profit) AS profit
    FROM orders
    GROUP BY order_year
), growth AS (
    SELECT order_year, sales, profit,
           LAG(sales) OVER (ORDER BY order_year) AS prior_sales,
           LAG(profit) OVER (ORDER BY order_year) AS prior_profit
    FROM yearly
)
SELECT order_year,
       ROUND(sales, 2)  AS sales,
       ROUND(profit, 2) AS profit,
       ROUND(100.0 * (sales - prior_sales) / NULLIF(prior_sales, 0), 2)  AS sales_growth_pct,
       ROUND(100.0 * (profit - prior_profit) / NULLIF(prior_profit, 0), 2) AS profit_growth_pct
FROM growth
ORDER BY order_year;

-- Q04 | Which regions drive sales, and how profitable are they?
SELECT region,
       COUNT(DISTINCT order_id) AS orders,
       ROUND(SUM(sales), 2)     AS sales,
       ROUND(SUM(profit), 2)    AS profit,
       ROUND(SUM(profit) / SUM(sales), 4) AS margin,
       ROUND(100.0 * SUM(sales) / SUM(SUM(sales)) OVER (), 2) AS sales_share_pct
FROM orders
GROUP BY region
ORDER BY sales DESC;

-- Q05 | Category and sub-category profitability, ranked
SELECT category,
       sub_category,
       ROUND(SUM(sales), 2)  AS sales,
       ROUND(SUM(profit), 2) AS profit,
       RANK() OVER (ORDER BY SUM(profit) DESC) AS profit_rank
FROM orders
GROUP BY category, sub_category
ORDER BY profit DESC;

-- Q06 | Top 10 products by sales, with cumulative share of total
WITH product_sales AS (
    SELECT product_name, SUM(sales) AS sales
    FROM orders
    GROUP BY product_name
), ranked AS (
    SELECT product_name,
           SUM(sales) AS sales,
           ROUND(100.0 * SUM(sales) / SUM(SUM(sales)) OVER (), 2) AS pct_of_total,
           ROUND(100.0 * SUM(SUM(sales)) OVER (
               ORDER BY SUM(sales) DESC ROWS UNBOUNDED PRECEDING
           ) / SUM(SUM(sales)) OVER (), 2) AS cumulative_pct
    FROM product_sales
    GROUP BY product_name
)
SELECT product_name,
       ROUND(sales, 2) AS sales,
       pct_of_total,
       cumulative_pct
FROM ranked
ORDER BY sales DESC
LIMIT 10;

-- Q07 | Which sub-categories lose money overall, and how often?
SELECT sub_category,
       ROUND(SUM(sales), 2)  AS sales,
       ROUND(SUM(profit), 2) AS profit,
       ROUND(AVG(discount), 4) AS avg_discount,
       SUM(CASE WHEN profit < 0 THEN 1 ELSE 0 END) AS loss_lines
FROM orders
GROUP BY sub_category
HAVING SUM(profit) < 0
ORDER BY profit;

-- Q08 | Does discounting hurt margin? Compare profit by discount band
SELECT discount_band,
       COUNT(*)             AS lines,
       ROUND(AVG(discount), 3) AS avg_discount,
       ROUND(SUM(sales), 2)    AS sales,
       ROUND(SUM(profit), 2)   AS profit,
       ROUND(SUM(profit) / SUM(sales), 4) AS margin
FROM orders
GROUP BY discount_band
ORDER BY avg_discount;

-- Q09 | Top 10 customers by profit, with order count and average order value
SELECT customer_name,
       segment,
       COUNT(DISTINCT order_id) AS orders,
       ROUND(SUM(sales), 2)     AS sales,
       ROUND(SUM(profit), 2)    AS profit,
       ROUND(SUM(sales) / COUNT(DISTINCT order_id), 2) AS aov
FROM orders
GROUP BY customer_name, segment
ORDER BY profit DESC
LIMIT 10;

-- Q10 | Top 10 states by sales and their margin
SELECT state,
       ROUND(SUM(sales), 2)  AS sales,
       ROUND(SUM(profit), 2) AS profit,
       ROUND(SUM(profit) / SUM(sales), 4) AS margin
FROM orders
GROUP BY state
ORDER BY sales DESC
LIMIT 10;

-- Q11 | Does ship mode affect delivery time or profitability?
SELECT ship_mode,
       COUNT(*) AS lines,
       ROUND(AVG(ship_days), 2) AS avg_ship_days,
       ROUND(SUM(sales), 2)     AS sales,
       ROUND(SUM(profit), 2)    AS profit
FROM orders
GROUP BY ship_mode
ORDER BY avg_ship_days;

-- Q12 | Customer retention: how many customers ordered more than once?
WITH customer_orders AS (
    SELECT customer_id, COUNT(DISTINCT order_id) AS order_count
    FROM orders
    GROUP BY customer_id
)
SELECT COUNT(*) AS customers,
       SUM(CASE WHEN order_count > 1 THEN 1 ELSE 0 END) AS repeat_customers,
       ROUND(100.0 * SUM(CASE WHEN order_count > 1 THEN 1 ELSE 0 END) / COUNT(*), 2) AS repeat_rate_pct,
       ROUND(AVG(order_count), 2) AS avg_orders_per_customer
FROM customer_orders;

-- Q13 | Average order value by customer segment
WITH order_totals AS (
    SELECT order_id, segment, SUM(sales) AS order_sales
    FROM orders
    GROUP BY order_id, segment
)
SELECT segment,
       COUNT(*) AS orders,
       ROUND(AVG(order_sales), 2) AS aov,
       ROUND(MIN(order_sales), 2) AS smallest_order,
       ROUND(MAX(order_sales), 2) AS largest_order
FROM order_totals
GROUP BY segment
ORDER BY aov DESC;

-- Q14 | Best performing sub-category inside each region (ROW_NUMBER)
WITH region_sub AS (
    SELECT region,
           sub_category,
           SUM(profit) AS profit,
           ROW_NUMBER() OVER (PARTITION BY region ORDER BY SUM(profit) DESC) AS rn
    FROM orders
    GROUP BY region, sub_category
)
SELECT region, sub_category, ROUND(profit, 2) AS profit
FROM region_sub
WHERE rn = 1
ORDER BY region;
