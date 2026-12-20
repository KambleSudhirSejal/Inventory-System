import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchAllPartnersMovements,
  fetchAllPartnersStock,
  fetchProducts,
} from "../services/api";
import "../styling/Dashboard.css";

const TAG = "[Stockwise:Dashboard]";
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const toArray = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.content)) return payload.content;
  if (Array.isArray(payload?.stocks)) return payload.stocks;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

const Dashboard = () => {
  const [products, setProducts] = useState([]);
  const [partnerStocks, setPartnerStocks] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hoveredBar, setHoveredBar] = useState(null);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      console.log(TAG, "loadDashboard() started", {
        hasToken: Boolean(localStorage.getItem("token")),
      });
      try {
        const [prodRes, stockRes, movRes] = await Promise.all([
          fetchProducts(),
          fetchAllPartnersStock(),
          fetchAllPartnersMovements(),
        ]);
        if (!active) return;

        const prodList = toArray(prodRes?.data);
        const stockList = toArray(stockRes?.data);
        const movList = toArray(movRes?.data);

        console.log(TAG, "loadDashboard() success", {
          products: prodList.length,
          partnerStocks: stockList.length,
          movements: movList.length,
          rawStockIsArray: Array.isArray(stockRes?.data),
        });

        setProducts(prodList);
        setPartnerStocks(stockList);
        setMovements(movList);
      } catch (err) {
        console.error(TAG, "loadDashboard() failed", {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
        });
        if (!active) return;
        setProducts([]);
        setPartnerStocks([]);
        setMovements([]);
        setError(
          typeof err.response?.data === "string"
            ? err.response.data
            : err.response?.data?.error || "Failed to load dashboard data."
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const kpis = useMemo(() => {
    const stocks = Array.isArray(partnerStocks) ? partnerStocks : [];
    const prods = Array.isArray(products) ? products : [];
    const movs = Array.isArray(movements) ? movements : [];

    const unitsOnHand = stocks.reduce((sum, s) => sum + (Number(s?.quantity) || 0), 0);
    const productsCount = prods.length;

    const stockByProduct = new Map();
    stocks.forEach((s) => {
      stockByProduct.set(
        s?.productId,
        (stockByProduct.get(s?.productId) || 0) + (Number(s?.quantity) || 0)
      );
    });

    const lowStockCount = prods.filter((p) => {
      const total = stockByProduct.get(p?.id) || 0;
      const threshold = p?.lowStockThreshold ?? 5;
      return total <= threshold;
    }).length;

    const uniqueCustomers = new Set(
      movs
        .filter((m) => m?.type === "OUT" && m?.counterparty)
        .map((m) => m.counterparty.trim().toLowerCase())
    ).size;

    const computed = { unitsOnHand, productsCount, lowStockCount, uniqueCustomers };
    console.log(TAG, "KPIs computed", computed);
    return computed;
  }, [products, partnerStocks, movements]);

  const partnerBreakdown = useMemo(() => {
    const stocks = Array.isArray(partnerStocks) ? partnerStocks : [];
    const totals = new Map();

    stocks.forEach((s) => {
      const key = s?.partnerId ?? s?.partnerName;
      const prev = totals.get(key) || {
        id: key,
        name: s?.partnerName || `Partner #${s?.partnerId}`,
        units: 0,
      };
      prev.units += Number(s?.quantity) || 0;
      totals.set(key, prev);
    });

    const list = Array.from(totals.values()).sort((a, b) => b.units - a.units);
    const totalUnits = list.reduce((sum, p) => sum + p.units, 0) || 1;
    return list.map((p) => ({
      ...p,
      pct: Math.round((p.units / totalUnits) * 100),
    }));
  }, [partnerStocks]);

  const weeklyMovement = useMemo(() => {
    const movs = Array.isArray(movements) ? movements : [];
    const buckets = DAY_LABELS.map((day) => ({ day, inQty: 0, outQty: 0 }));

    movs.forEach((m) => {
      const d = m?.createdAt ? new Date(m.createdAt) : null;
      if (!d || Number.isNaN(d.getTime())) return;
      const bucket = buckets[d.getDay()];
      const absQty = Math.abs(Number(m?.quantity) || 0);
      if (m?.type === "IN") bucket.inQty += absQty;
      else bucket.outQty += absQty;
    });

    const maxVal = Math.max(1, ...buckets.flatMap((b) => [b.inQty, b.outQty]));

    return buckets.map((b) => ({
      ...b,
      inPct: Math.round((b.inQty / maxVal) * 100),
      outPct: Math.round((b.outQty / maxVal) * 100),
    }));
  }, [movements]);

  const recentTransactions = useMemo(
    () => (Array.isArray(movements) ? movements.slice(0, 5) : []),
    [movements]
  );

  const handleBarHover = (e, item, type) => {
    const chartRect = e.currentTarget.closest(".bar-chart")?.getBoundingClientRect();
    const barRect = e.currentTarget.getBoundingClientRect();
    if (!chartRect || !barRect) return;

    const rawX = barRect.left - chartRect.left + barRect.width / 2;
    const clampedX = Math.max(88, Math.min(chartRect.width - 88, rawX));
    const topY = Math.max(12, barRect.top - chartRect.top - 10);

    const isIn = type === "IN";
    const totalIn = weeklyMovement.reduce((s, d) => s + d.inQty, 0) || 1;
    const totalOut = weeklyMovement.reduce((s, d) => s + d.outQty, 0) || 1;
    const qty = isIn ? item.inQty : item.outQty;

    setHoveredBar({
      day: item.day,
      type,
      qty,
      sharePct: Math.round((qty / (isIn ? totalIn : totalOut)) * 100),
      otherQty: isIn ? item.outQty : item.inQty,
      x: clampedX,
      y: topY,
    });
  };

  return (
    <div className="dashboard-content">
      <div className="hero-banner">
        <div>
          <span className="hero-badge">Live partnership</span>
          <h1>Good stock. Clear picture.</h1>
          <p>
            See what your partners hold on hand, then record incoming stock or sales in a few steps.
          </p>
        </div>
        <div className="hero-actions">
          <Link to="/stock-in" className="btn-hero-white" style={{ textDecoration: "none" }}>
            ↓ Receive stock
          </Link>
          <Link to="/stock-out" className="btn-hero-outline" style={{ textDecoration: "none" }}>
            Record a sale
          </Link>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Units on hand</div>
            <div className="kpi-value">{loading ? "—" : kpis.unitsOnHand}</div>
            <div className="kpi-sub">Across all partners</div>
          </div>
          <div className="kpi-icon">📦</div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Products tracked</div>
            <div className="kpi-value">{loading ? "—" : kpis.productsCount}</div>
            <div className="kpi-sub">Active catalog items</div>
          </div>
          <div className="kpi-icon">🧊</div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Low-stock items</div>
            <div className="kpi-value">{loading ? "—" : kpis.lowStockCount}</div>
            <div className="kpi-sub">Review and restock soon</div>
          </div>
          <div className="kpi-icon warn">⚠️</div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Customers</div>
            <div className="kpi-value">{loading ? "—" : kpis.uniqueCustomers}</div>
            <div className="kpi-sub">From recorded sales</div>
          </div>
          <div className="kpi-icon">👥</div>
        </div>
      </div>

      <div className="middle-grid">
        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Stock movement</h3>
              <p>Incoming and outgoing units by day</p>
            </div>
            <span className="pill-tag">Partnership</span>
          </div>

          <div
            className="bar-chart"
            style={{ position: "relative" }}
            onMouseLeave={() => setHoveredBar(null)}
          >
            {hoveredBar && (
              <div
                className="bar-tooltip"
                role="tooltip"
                style={{ left: `${hoveredBar.x}px`, top: `${hoveredBar.y}px` }}
              >
                <div className="bar-tooltip-head">
                  <span
                    className="bar-tooltip-dot"
                    style={{
                      background: hoveredBar.type === "IN" ? "#10b981" : "#d97706",
                    }}
                  />
                  <strong>{hoveredBar.day}</strong>
                  <span className="bar-tooltip-tag">
                    {hoveredBar.type === "IN" ? "Stock in" : "Stock out"}
                  </span>
                </div>
                {hoveredBar.type === "IN" ? (
                  <div className="bar-tooltip-body">
                    <div>Received: <strong>+{hoveredBar.qty} units</strong></div>
                    <div>Weekly IN share: <strong>{hoveredBar.sharePct}%</strong></div>
                    <div className="bar-tooltip-muted">Sales that day: -{hoveredBar.otherQty} units</div>
                  </div>
                ) : (
                  <div className="bar-tooltip-body">
                    <div>Dispatched: <strong>-{hoveredBar.qty} units</strong></div>
                    <div>Weekly OUT share: <strong>{hoveredBar.sharePct}%</strong></div>
                    <div className="bar-tooltip-muted">Purchases that day: +{hoveredBar.otherQty} units</div>
                  </div>
                )}
              </div>
            )}

            {weeklyMovement.map((item) => (
              <div className="bar-group" key={item.day}>
                <div className="bars">
                  <button
                    type="button"
                    className="bar in"
                    style={{ height: `${Math.max(item.inPct, item.inQty > 0 ? 6 : 2)}%` }}
                    onMouseEnter={(e) => handleBarHover(e, item, "IN")}
                    onMouseMove={(e) => handleBarHover(e, item, "IN")}
                    onFocus={(e) => handleBarHover(e, item, "IN")}
                    onBlur={() => setHoveredBar(null)}
                  />
                  <button
                    type="button"
                    className="bar out"
                    style={{ height: `${Math.max(item.outPct, item.outQty > 0 ? 6 : 2)}%` }}
                    onMouseEnter={(e) => handleBarHover(e, item, "OUT")}
                    onMouseMove={(e) => handleBarHover(e, item, "OUT")}
                    onFocus={(e) => handleBarHover(e, item, "OUT")}
                    onBlur={() => setHoveredBar(null)}
                  />
                </div>
                <span className="bar-day">{item.day}</span>
              </div>
            ))}
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot" style={{ background: "#10b981" }} /> Stock in
            </span>
            <span>
              <i className="legend-dot" style={{ background: "#d97706" }} /> Stock out
            </span>
          </div>
        </div>

        <div className="panel-card">
          <div className="panel-header">
            <div>
              <h3>Partner stock</h3>
              <p>Units currently held by each partner</p>
            </div>
          </div>

          {partnerBreakdown.length === 0 ? (
            <p className="kpi-sub" style={{ marginBottom: "16px" }}>
              {loading ? "Loading partner stock..." : "No partner stock recorded yet."}
            </p>
          ) : (
            partnerBreakdown.map((partner) => (
              <div className="partner-row" key={partner.id}>
                <div className="partner-meta">
                  <strong>{partner.name}</strong>
                  <span>
                    <strong>{partner.units}</strong> units · {partner.pct}%
                  </span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${partner.pct}%` }} />
                </div>
              </div>
            ))
          )}

          <Link to="/products" className="link-action">
            View all products →
          </Link>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>Recent transactions</h3>
            <p>Latest stock activity across your partnership</p>
          </div>
          <Link to="/transactions" className="link-action">
            View history
          </Link>
        </div>

        <div className="table-scroll">
          <table className="tx-table">
            <thead>
              <tr>
                <th>Movement</th>
                <th>Product</th>
                <th>Partner</th>
                <th>Contact</th>
                <th>Quantity</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading transactions...</td>
                </tr>
              ) : recentTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6">No transactions yet.</td>
                </tr>
              ) : (
                recentTransactions.map((tx) => {
                  const isIn = tx.type === "IN";
                  const dateLabel = tx.createdAt
                    ? new Date(tx.createdAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                      })
                    : "—";
                  return (
                    <tr key={tx.id}>
                      <td>
                        <span className={isIn ? "badge-in" : "badge-out"}>
                          {isIn ? "↓ Stock in" : "↑ Stock out"}
                        </span>
                      </td>
                      <td><strong>{tx.productName}</strong></td>
                      <td>{tx.partnerName}</td>
                      <td>{tx.counterparty || "—"}</td>
                      <td className={tx.quantity > 0 ? "qty-in" : "qty-out"}>
                        {tx.quantity > 0 ? `+${tx.quantity}` : `${tx.quantity}`} units
                      </td>
                      <td>{dateLabel}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;