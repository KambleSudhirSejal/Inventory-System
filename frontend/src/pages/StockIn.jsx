import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchProducts, postStockIn } from "../services/api";
import "../styling/Dashboard.css";
import "../styling/Pages.css";

const StockIn = () => {
  const navigate = useNavigate();
  const savedUser = JSON.parse(localStorage.getItem("user") || "null");
  const partnerLabel = savedUser
    ? `${savedUser.firstName || ""} ${savedUser.lastName || ""}`.trim() || savedUser.email
    : "Logged-in partner";

  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({
    productId: "",
    quantity: "",
    supplier: "",
    costPrice: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProducts()
      .then((res) => {
        const list = res.data || [];
        setProducts(list);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            productId: String(list[0].id),
            costPrice: String(list[0].defaultCostPrice ?? ""),
          }));
        }
      })
      .catch(() => setError("Failed to load products."));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "productId") {
      const selected = products.find((p) => String(p.id) === value);
      setForm((prev) => ({
        ...prev,
        productId: value,
        costPrice: selected?.defaultCostPrice != null ? String(selected.defaultCostPrice) : prev.costPrice,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await postStockIn({
        productId: Number(form.productId),
        quantity: Number(form.quantity),
        unitPrice: Number(form.costPrice),
        supplier: form.supplier.trim(),
      });
      navigate("/transactions");
    } catch (err) {
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.error || "Failed to save purchase."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const totalCost = Number(form.quantity || 0) * Number(form.costPrice || 0);

  return (
    <div className="dashboard-content">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">Stock in</div>
          <h1>Receive a purchase</h1>
          <p>Incoming units are automatically credited to your partner account.</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="form-split-grid">
        <form className="panel-card" onSubmit={handleSubmit}>
          <div className="card-icon-header">
            <div className="icon-square">↓</div>
            <div>
              <h3>Purchase details</h3>
              <span>All fields are required.</span>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field-group">
              <label>Product</label>
              <select
                name="productId"
                value={form.productId}
                onChange={handleChange}
                required
              >
                {products.map((p) => (
                  <option key={p.id} value={String(p.id)}>
                    {p.name} · {p.sku}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label>Received by partner</label>
              <input type="text" readOnly value={partnerLabel} />
            </div>

            <div className="field-group">
              <label>Quantity</label>
              <input
                type="number"
                name="quantity"
                min="1"
                required
                placeholder="Enter units"
                value={form.quantity}
                onChange={handleChange}
              />
            </div>

            <div className="field-group">
              <label>Supplier</label>
              <input
                type="text"
                name="supplier"
                required
                placeholder="Supplier name"
                value={form.supplier}
                onChange={handleChange}
              />
            </div>

            <div className="field-group">
              <label>Purchase Price / Unit (₹)</label>
              <input
                type="number"
                name="costPrice"
                min="0"
                step="0.01"
                required
                placeholder="e.g. 180"
                value={form.costPrice}
                onChange={handleChange}
              />
            </div>

            <div className="field-group">
              <label>Total Cost (₹)</label>
              <input
                type="text"
                readOnly
                value={`₹${totalCost.toLocaleString("en-IN")}`}
              />
            </div>
          </div>

          <div className="btn-row" style={{ marginTop: "8px" }}>
            <button type="submit" className="btn-green" disabled={submitting}>
              {submitting ? "Saving..." : "↓ Save purchase"}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => navigate("/transactions")}
            >
              View transactions
            </button>
          </div>
        </form>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div className="panel-card">
            <h3>Stock stays in sync</h3>
            <p className="tx-unit-sub" style={{ marginTop: "6px" }}>
              Every movement is authenticated via your JWT token and linked to your partner record.
            </p>
            <div className="sync-item">
              <div className="sync-item-icon">↓</div>
              <span>Purchase adds to your partner stock.</span>
            </div>
            <div className="sync-item">
              <div className="sync-item-icon">↑</div>
              <span>Sale subtracts from your partner stock.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StockIn;