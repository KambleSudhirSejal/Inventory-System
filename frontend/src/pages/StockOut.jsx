import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { fetchMyStock, fetchProducts, postStockOut } from "../services/api";
import "../styling/Dashboard.css";
import "../styling/Pages.css";

const TAG = "[Stockwise:StockOut]";

const StockOut = () => {
  const navigate = useNavigate();
  const savedUser = JSON.parse(localStorage.getItem("user") || "null");
  const partnerLabel = savedUser
    ? `${savedUser.firstName || ""} ${savedUser.lastName || ""}`.trim() || savedUser.email
    : "Logged-in partner";

  const [products, setProducts] = useState([]);
  const [myStocks, setMyStocks] = useState([]);
  const [form, setForm] = useState({
    productId: "",
    quantity: "",
    customer: "",
    sellingPrice: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    console.log(TAG, "mount load started", {
      hasToken: Boolean(localStorage.getItem("token")),
      partnerLabel,
    });
    Promise.all([fetchProducts(), fetchMyStock()])
      .then(([prodRes, stockRes]) => {
        const list = prodRes.data || [];
        const stocks = stockRes.data || [];
        console.log(TAG, "mount load success", {
          productsCount: list.length,
          myStocksCount: stocks.length,
          myStocks: stocks,
        });
        setProducts(list);
        setMyStocks(stocks);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            productId: String(list[0].id),
            sellingPrice: String(list[0].defaultSellingPrice ?? ""),
          }));
        }
      })
      .catch((err) => {
        console.error(TAG, "mount load failed", {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message,
        });
        setError("Failed to load inventory stock.");
      });
  }, [partnerLabel]);

  const selectedProduct = useMemo(
    () => products.find((p) => String(p.id) === String(form.productId)),
    [products, form.productId]
  );

  const availableQty = useMemo(() => {
    const match = myStocks.find((s) => String(s.productId) === String(form.productId));
    return match?.quantity ?? 0;
  }, [myStocks, form.productId]);

  const qty = Number(form.quantity || 0);
  const sellPrice = Number(form.sellingPrice || 0);
  const costPrice = Number(selectedProduct?.defaultCostPrice || 0);
  const totalSale = qty * sellPrice;
  const estimatedProfit = qty * (sellPrice - costPrice);

  const handleChange = (e) => {
    const { name, value } = e.target;
    console.log(TAG, "field changed", { name, value });
    if (name === "productId") {
      const p = products.find((item) => String(item.id) === value);
      setForm((prev) => ({
        ...prev,
        productId: value,
        sellingPrice: p?.defaultSellingPrice != null ? String(p.defaultSellingPrice) : prev.sellingPrice,
      }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    console.log(TAG, "submit check", {
      productId: form.productId,
      qty,
      availableQty,
      sellPrice,
      customer: form.customer,
    });

    if (qty > availableQty) {
      console.warn(TAG, "blocked: insufficient stock", { qty, availableQty });
      setError(`Insufficient stock! Only ${availableQty} units available in your stock.`);
      return;
    }

    const payload = {
      productId: Number(form.productId),
      quantity: qty,
      unitPrice: sellPrice,
      customer: form.customer.trim(),
    };
    console.log(TAG, "postStockOut() payload", payload);

    setSubmitting(true);
    try {
      const res = await postStockOut(payload);
      console.log(TAG, "postStockOut() success", res.data);
      navigate("/transactions");
    } catch (err) {
      console.error(TAG, "postStockOut() failed", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.error || "Failed to record sale."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">Stock out</div>
          <h1>Record a sale</h1>
          <p>Sales deduct from your partner stock and cannot exceed available units.</p>
        </div>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="form-split-grid">
        <form className="panel-card" onSubmit={handleSubmit}>
          <div className="card-icon-header">
            <div className="icon-square">↑</div>
            <div>
              <h3>Sale details</h3>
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
              <label>Deduct stock from</label>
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
              <label>Customer</label>
              <input
                type="text"
                name="customer"
                required
                placeholder="Customer name"
                value={form.customer}
                onChange={handleChange}
              />
            </div>

            <div className="field-group">
              <label>Selling Price / Unit (₹)</label>
              <input
                type="number"
                name="sellingPrice"
                min="0"
                step="0.01"
                required
                value={form.sellingPrice}
                onChange={handleChange}
              />
            </div>

            <div className="field-group">
              <label>Total Sale Amount (₹)</label>
              <input
                type="text"
                readOnly
                value={`₹${totalSale.toLocaleString("en-IN")}`}
              />
            </div>
          </div>

          <div className="info-strip">
            <strong>{selectedProduct?.name || "Item"}:</strong> {availableQty} units currently
            held by {partnerLabel}. Estimated profit:{" "}
            <strong className={estimatedProfit >= 0 ? "profit-positive" : "profit-negative"}>
              ₹{estimatedProfit.toLocaleString("en-IN")}
            </strong>
          </div>

          <div className="btn-row">
            <button type="submit" className="btn-green" disabled={submitting}>
              {submitting ? "Saving..." : "↑ Save sale"}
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
              Every movement is linked to your JWT user, product, and customer record.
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

export default StockOut;