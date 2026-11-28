(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const data = window.DASHBOARD_DATA;
  const columns = data.columns;
  const idx = Object.fromEntries(columns.map((name, i) => [name, i]));
  const rows = data.rows.map(function (r) {
    return {
      month: r[idx.order_month],
      year: r[idx.order_year],
      region: r[idx.region],
      band: r[idx.discount_band],
      subcat: r[idx.sub_category],
      state: r[idx.state],
      order: r[idx.order_id],
      customer: r[idx.customer_id],
      sales: r[idx.sales],
      profit: r[idx.profit],
      discount: r[idx.discount],
    };
  });

  const controls = {
    region: document.getElementById("region"),
    band: document.getElementById("band"),
    year: document.getElementById("year"),
    subcat: document.getElementById("subcat"),
  };

  function money(value) {
    return "$" + Math.round(value).toLocaleString("en-US");
  }

  function signedMoney(value) {
    return (value < 0 ? "-" : "") + money(Math.abs(value));
  }

  function percent(value) {
    return value.toFixed(2) + "%";
  }

  function svgElement(tag, attrs, text) {
    const node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key]);
    });
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function svgRoot(width, height) {
    const svg = svgElement("svg", { viewBox: "0 0 " + width + " " + height, role: "img" });
    return svg;
  }

  function emptyChart(target) {
    target.innerHTML = "";
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "No rows match these filters.";
    target.appendChild(p);
  }

  function fillOptions(select, values, allLabel) {
    values.forEach(function (value) {
      const option = document.createElement("option");
      option.value = String(value);
      option.textContent = String(value);
      select.appendChild(option);
    });
    select.setAttribute("aria-label", allLabel);
  }

  function uniqueSorted(key) {
    return Array.from(new Set(rows.map(function (r) { return r[key]; }))).sort();
  }

  fillOptions(controls.region, uniqueSorted("region"), "Region");
  fillOptions(controls.band, uniqueSorted("band"), "Discount band");
  fillOptions(controls.year, uniqueSorted("year"), "Year");
  fillOptions(controls.subcat, uniqueSorted("subcat"), "Sub-category");

  function selectedRows() {
    return rows.filter(function (r) {
      return (controls.region.value === "all" || r.region === controls.region.value)
        && (controls.band.value === "all" || r.band === controls.band.value)
        && (controls.year.value === "all" || String(r.year) === controls.year.value)
        && (controls.subcat.value === "all" || r.subcat === controls.subcat.value);
    });
  }

  function totals(list) {
    const sales = list.reduce(function (sum, r) { return sum + r.sales; }, 0);
    const profit = list.reduce(function (sum, r) { return sum + r.profit; }, 0);
    const discount = list.reduce(function (sum, r) { return sum + r.discount; }, 0);
    return {
      sales: sales,
      profit: profit,
      margin: sales ? (profit / sales) * 100 : 0,
      orders: new Set(list.map(function (r) { return r.order; })).size,
      customers: new Set(list.map(function (r) { return r.customer; })).size,
      discount: list.length ? (discount / list.length) * 100 : 0,
    };
  }

  function groupBy(list, key) {
    const groups = new Map();
    list.forEach(function (r) {
      const name = r[key];
      const entry = groups.get(name) || { name: name, sales: 0, profit: 0 };
      entry.sales += r.sales;
      entry.profit += r.profit;
      groups.set(name, entry);
    });
    return Array.from(groups.values());
  }

  function kpiCard(label, value, hint, tone) {
    return '<div class="kpi"><p class="label">' + label + '</p><p class="value '
      + (tone || "") + '">' + value + '</p><p class="hint">' + hint + '</p></div>';
  }

  function renderKpis(list, t) {
    const kpis = document.getElementById("kpis");
    const tone = t.profit < 0 ? "negative" : "positive";
    kpis.innerHTML = kpiCard("Sales", money(t.sales), "Sum of line sales")
      + kpiCard("Profit", signedMoney(t.profit), "Loss in red when negative", tone)
      + kpiCard("Profit margin", percent(t.margin), "Profit ÷ sales", t.margin < 0 ? "negative" : "positive")
      + kpiCard("Orders", t.orders.toLocaleString("en-US"), "Distinct order IDs")
      + kpiCard("Customers", t.customers.toLocaleString("en-US"), "Distinct customer IDs")
      + kpiCard("Avg discount", t.discount.toFixed(2) + "%", "Mean of line discounts");
  }

  function renderMonthly(target, list) {
    const grouped = groupBy(list, "month").sort(function (a, b) { return a.name.localeCompare(b.name); });
    if (!grouped.length) { emptyChart(target); return; }

    const width = 720, height = 260;
    const left = 64, right = 16, top = 16, bottom = 46;
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const rawMax = Math.max.apply(null, grouped.map(function (d) { return d.sales; }));
    const step = Math.pow(10, Math.floor(Math.log10(rawMax)));
    const yMax = Math.ceil(rawMax / step) * step;
    const xAt = function (i) { return left + (grouped.length === 1 ? plotW / 2 : (i * plotW) / (grouped.length - 1)); };
    const yAt = function (v) { return top + plotH - (v / yMax) * plotH; };

    const svg = svgRoot(width, height);
    for (let i = 0; i <= 4; i++) {
      const value = (yMax / 4) * i;
      const y = yAt(value);
      svg.appendChild(svgElement("line", { class: "grid", x1: left, y1: y, x2: width - right, y2: y }));
      svg.appendChild(svgElement("text", { x: left - 8, y: y + 4, "text-anchor": "end" }, "$" + Math.round(value / 1000) + "k"));
    }

    const points = grouped.map(function (d, i) { return xAt(i) + "," + yAt(d.sales); }).join(" ");
    const areaPoints = left + "," + (top + plotH) + " " + points + " " + (xAt(grouped.length - 1)) + "," + (top + plotH);
    svg.appendChild(svgElement("polygon", { class: "area", points: areaPoints }));
    svg.appendChild(svgElement("polyline", { class: "line", points: points }));

    grouped.forEach(function (d, i) {
      if (i % 6 === 0 || i === grouped.length - 1) {
        svg.appendChild(svgElement("text", { x: xAt(i), y: height - 18, "text-anchor": "middle" }, d.name));
      }
    });
    target.innerHTML = "";
    target.appendChild(svg);
  }

  function renderBars(target, items, options) {
    if (!items.length) { emptyChart(target); return; }

    const width = 520;
    const rowH = options.rowH || 26;
    const top = 10, bottom = 24;
    const labelW = options.labelW || 110;
    const padR = options.padR || 78;
    const trackW = width - labelW - padR;
    const height = top + bottom + items.length * rowH;
    const maxAbs = Math.max.apply(null, items.map(function (d) { return Math.abs(d.value); })) || 1;
    const center = labelW + trackW / 2;
    const diverging = !!options.diverging;

    const svg = svgRoot(width, height);
    if (diverging) {
      svg.appendChild(svgElement("line", { class: "axis", x1: center, y1: top, x2: center, y2: height - bottom }));
    } else {
      svg.appendChild(svgElement("line", { class: "axis", x1: labelW, y1: top, x2: labelW, y2: height - bottom }));
    }

    items.forEach(function (d, i) {
      const y = top + i * rowH + 4;
      const barH = rowH - 10;
      const origin = diverging ? center : labelW;
      const length = (Math.abs(d.value) / maxAbs) * (diverging ? trackW / 2 : trackW);
      const x = d.value < 0 ? origin - length : origin;
      const barClass = d.value < 0 ? "bar-neg" : "bar-pos";

      svg.appendChild(svgElement("text", { x: labelW - 8, y: y + barH - 2, "text-anchor": "end" }, d.label));
      svg.appendChild(svgElement("rect", { class: barClass, x: x, y: y, width: length, height: barH, rx: 2 }));
      const labelX = diverging
        ? (d.value < 0 ? origin - length - 6 : origin + length + 6)
        : (labelW + length + 6);
      const anchor = diverging && d.value < 0 ? "end" : "start";
      svg.appendChild(svgElement("text", { class: "value-label", x: labelX, y: y + barH - 2, "text-anchor": anchor }, options.format(d.value)));
      if (d.secondary) {
        svg.appendChild(svgElement("text", { x: width - 2, y: y + barH - 2, "text-anchor": "end" }, d.secondary));
      }
    });

    target.innerHTML = "";
    target.appendChild(svg);
  }

  function renderRegions(target, list) {
    const items = groupBy(list, "region").sort(function (a, b) { return b.sales - a.sales; }).map(function (d) {
      return { label: d.name, value: d.sales, secondary: "profit " + signedMoney(d.profit) };
    });
    renderBars(target, items, { labelW: 84, padR: 104, format: money });
  }

  function renderBands(target, list) {
    const items = groupBy(list, "band").map(function (d) {
      return { label: d.name, value: d.sales ? (d.profit / d.sales) * 100 : 0 };
    });
    items.sort(function (a, b) { return b.value - a.value; });
    renderBars(target, items, { labelW: 84, padR: 60, diverging: true, format: function (v) { return v.toFixed(1) + "%"; } });
  }

  function renderSubcategories(target, list) {
    const items = groupBy(list, "subcat").sort(function (a, b) { return b.profit - a.profit; }).map(function (d) {
      return { label: d.name, value: d.profit };
    });
    renderBars(target, items, { labelW: 128, padR: 88, diverging: true, rowH: 22, format: signedMoney });
  }

  function renderStates(target, list) {
    const items = groupBy(list, "state").map(function (d) {
      return { name: d.name, sales: d.sales, profit: d.profit, margin: d.sales ? (d.profit / d.sales) * 100 : 0, orders: 0 };
    });
    const orderCounts = new Map();
    list.forEach(function (r) {
      const set = orderCounts.get(r.state) || new Set();
      set.add(r.order);
      orderCounts.set(r.state, set);
    });
    items.forEach(function (d) { d.orders = (orderCounts.get(d.name) || new Set()).size; });
    items.sort(function (a, b) { return b.sales - a.sales; });

    target.innerHTML = "";
    if (!items.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 5;
      td.textContent = "No rows match these filters.";
      tr.appendChild(td);
      target.appendChild(tr);
      return;
    }
    items.slice(0, 10).forEach(function (d) {
      const tr = document.createElement("tr");
      [d.name, money(d.sales), signedMoney(d.profit), percent(d.margin), d.orders.toLocaleString("en-US")].forEach(function (value, i) {
        const td = document.createElement("td");
        if (i > 0) td.className = "num";
        if ((i === 2 || i === 3) && (d.profit < 0 || d.margin < 0)) td.classList.add("loss");
        td.textContent = value;
        tr.appendChild(td);
      });
      target.appendChild(tr);
    });
  }

  function render() {
    const list = selectedRows();
    const t = totals(list);
    document.getElementById("rowCount").textContent =
      list.length.toLocaleString("en-US") + " of " + rows.length.toLocaleString("en-US") + " order lines in view";
    renderKpis(list, t);
    renderMonthly(document.getElementById("chartMonthly"), list);
    renderRegions(document.getElementById("chartRegion"), list);
    renderBands(document.getElementById("chartBand"), list);
    renderSubcategories(document.getElementById("chartSubcat"), list);
    renderStates(document.getElementById("stateRows"), list);
  }

  Object.keys(controls).forEach(function (key) {
    controls[key].addEventListener("change", render);
  });
  document.getElementById("reset").addEventListener("click", function () {
    Object.keys(controls).forEach(function (key) { controls[key].value = "all"; });
    render();
  });

  render();
})();
