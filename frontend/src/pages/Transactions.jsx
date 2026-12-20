import React, { useEffect, useMemo, useState } from "react";
import {
  fetchAllPartnersMovements,
  fetchMyMovements,
  fetchProducts,
} from "../services/api";
import "../styling/Dashboard.css";
import "../styling/Pages.css";

const Transactions = () => {
  const [scope, setScope] = useState("ALL_PARTNERS"); // "ALL_PARTNERS" | "MINE"
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [period, setPeriod] = useState("month"); // "day" | "week" | "month" | "year"
  const [selectedDate, setSelectedDate] = useState("2026-12-18");

  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const [movRes, prodRes] = await Promise.all([
          scope === "MINE" ? fetchMyMovements() : fetchAllPartnersMovements(),
          fetchProducts(),
        ]);
        if (!active) return;
        setMovements(movRes.data || []);
        setProducts(prodRes.data || []);
      } catch (err) {
        if (!active) return;
        setError(
          typeof err.response?.data === "string"
            ? err.response.data
            : err.response?.data?.error || "Failed to load transactions."
        );
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => {
      active = false;
    };
  }, [scope]);

  const costByProductId = useMemo(() => {
    const map = new Map();
    products.forEach((p) => map.set(p.id, Number(p.defaultCostPrice || 0)));
    return map;
  }, [products]);

  const filteredByPeriod = useMemo(() => {
    const ref = new Date(`${selectedDate}T23:59:59`);
    return movements.filter((tx) => {
      const txDate = tx.createdAt ? new Date(tx.createdAt) : null;
      if (!txDate || Number.isNaN(txDate.getTime())) return true;

      const txIso = txDate.toISOString().slice(0, 10);
      if (period === "day") return txIso === selectedDate;
      if (period === "week") {
        const diffDays = (ref - txDate) / (1000 * 60 * 60 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }
      if (period === "month") {
        return (
          txDate.getFullYear() === ref.getFullYear() &&
          txDate.getMonth() === ref.getMonth()
        );
      }
      return txDate.getFullYear() === ref.getFullYear();
    });
  }, [movements, period, selectedDate]);

  const summary = useMemo(() => {
    let totalPurchase = 0;
    let totalSales = 0;
    let totalProfit = 0;

    filteredByPeriod.forEach((tx) => {
      const absQty = Math.abs(tx.quantity || 0);
      const unitPrice = Number(tx.unitPrice || 0);
      const totalAmt = Number(tx.totalAmount ?? absQty * unitPrice);

      if (tx.type === "IN") {
        totalPurchase += totalAmt;
      } else {
        totalSales += totalAmt;
        const costPrice = costByProductId.get(tx.productId) ?? 0;
        totalProfit += absQty * (unitPrice - costPrice);
      }
    });

    return { totalPurchase, totalSales, totalProfit };
  }, [filteredByPeriod, costByProductId]);

  const visibleRows = filteredByPeriod.filter((tx) =>
    typeFilter === "ALL" ? true : tx.type === typeFilter
  );

  return (
    <div className="dashboard-content">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">Audit trail & P&L</div>
          <h1>Transaction history</h1>
          <p>Review every purchase, sale, price, and profit/loss by day, week, month, or year.</p>
        </div>

        <div className="filter-bar">
          <div className="tab-group">
            <button
              type="button"
              className={scope === "ALL_PARTNERS" ? "tab-btn active" : "tab-btn"}
              onClick={() => setScope("ALL_PARTNERS")}
            >
              All partners
            </button>
            <button
              type="button"
              className={scope === "MINE" ? "tab-btn active" : "tab-btn"}
              onClick={() => setScope("MINE")}
            >
              My movements
            </button>
          </div>

          <div className="tab-group">
            {[
              { id: "day", label: "Date" },
              { id: "week", label: "Weekly" },
              { id: "month", label: "Monthly" },
              { id: "year", label: "Yearly" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={period === tab.id ? "tab-btn active" : "tab-btn"}
                onClick={() => setPeriod(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="date"
            className="filter-select"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      {/* Profit & Loss Summary Cards */}
      <div className="kpi-grid tx-kpi-grid">
        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Sales ({period})</div>
            <div className="kpi-value">₹{summary.totalSales.toLocaleString("en-IN")}</div>
            <div className="kpi-sub">Revenue from outgoing stock</div>
          </div>
          <div className="kpi-icon">↑</div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Total Purchases ({period})</div>
            <div className="kpi-value">₹{summary.totalPurchase.toLocaleString("en-IN")}</div>
            <div className="kpi-sub">Cost of incoming stock</div>
          </div>
          <div className="kpi-icon">↓</div>
        </div>

        <div className="kpi-card">
          <div>
            <div className="kpi-label">Net Profit / Loss ({period})</div>
            <div
              className={`kpi-value ${
                summary.totalProfit >= 0 ? "profit-positive" : "profit-negative"
              }`}
            >
              {summary.totalProfit >= 0 ? "+" : "-"}₹
              {Math.abs(summary.totalProfit).toLocaleString("en-IN")}
            </div>
            <div className="kpi-sub">Selling price minus default cost</div>
          </div>
          <div className="kpi-icon">₹</div>
        </div>
      </div>

      {/* Movements Table */}
      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>All movements ({visibleRows.length})</h3>
            <p>A clear record of stock in, stock out, unit price, and profit.</p>
          </div>
          <div className="filter-bar">
            <label htmlFor="tx-type-filter" className="tx-filter-label">
              Type
            </label>
            <select
              id="tx-type-filter"
              className="filter-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="ALL">All movements</option>
              <option value="IN">Stock in (Purchase)</option>
              <option value="OUT">Stock out (Sale)</option>
            </select>
          </div>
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
                <th>Total Price</th>
                <th>Profit / Loss</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">Loading transactions...</td>
                </tr>
              ) : visibleRows.length === 0 ? (
                <tr>
                  <td colSpan="8">No transactions for this filter.</td>
                </tr>
              ) : (
                visibleRows.map((tx) => {
                  const absQty = Math.abs(tx.quantity || 0);
                  const unitPrice = Number(tx.unitPrice || 0);
                  const totalPrice = Number(tx.totalAmount ?? absQty * unitPrice);
                  const costPrice = costByProductId.get(tx.productId) ?? 0;
                  const profit =
                    tx.type === "OUT" ? absQty * (unitPrice - costPrice) : null;
                  const dateLabel = tx.createdAt
                    ? new Date(tx.createdAt).toISOString().slice(0, 10)
                    : "—";

                  return (
                    <tr key={tx.id}>
                      <td>
                        <span className={tx.type === "IN" ? "badge-in" : "badge-out"}>
                          {tx.type === "IN" ? "↓ Stock in" : "↑ Stock out"}
                        </span>
                      </td>
                      <td><strong>{tx.productName}</strong></td>
                      <td>{tx.partnerName}</td>
                      <td>{tx.counterparty || "—"}</td>
                      <td className={tx.quantity > 0 ? "qty-in" : "qty-out"}>
                        {tx.quantity > 0 ? `+${tx.quantity}` : `${tx.quantity}`} units
                      </td>
                      <td>
                        <strong>₹{totalPrice.toLocaleString("en-IN")}</strong>
                        <div className="tx-unit-sub">₹{unitPrice}/unit</div>
                      </td>
                      <td>
                        {profit === null ? (
                          <span className="tx-muted-dash">—</span>
                        ) : (
                          <span className={profit >= 0 ? "profit-positive" : "profit-negative"}>
                            {profit >= 0 ? `+₹${profit}` : `-₹${Math.abs(profit)}`}
                          </span>
                        )}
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

export default Transactions;                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     