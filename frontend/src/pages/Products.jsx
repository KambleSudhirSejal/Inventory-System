import React, { useEffect, useMemo, useState } from "react";
import {
  createProduct,
  fetchAllPartnersStock,
  fetchProducts,
} from "../services/api";
import "../styling/Dashboard.css";
import "../styling/Pages.css";

const TAG = "[Stockwise:Products]";

const Products = () => {
  const [products, setProducts] = useState([]);
  const [partnerStocks, setPartnerStocks] = useState([]);
  const [partnerFilter, setPartnerFilter] = useState("ALL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [newProduct, setNewProduct] = useState({
    sku: "",
    name: "",
    category: "",
    defaultCostPrice: "",
    defaultSellingPrice: "",
    lowStockThreshold: "5",
  });

  const loadData = async () => {
    setLoading(true);
    setError("");
    console.log(TAG, "loadData() started", {
      hasToken: Boolean(localStorage.getItem("token")),
    });
    try {
      const [prodRes, stockRes] = await Promise.all([
        fetchProducts(),
        fetchAllPartnersStock(),
      ]);
      const prodList = prodRes.data || [];
      const stockList = stockRes.data || [];
      console.log(TAG, "loadData() success", {
        productsCount: prodList.length,
        partnerStocksCount: stockList.length,
        products: prodList,
        partnerStocks: stockList,
      });
      setProducts(prodList);
      setPartnerStocks(stockList);
    } catch (err) {
      console.error(TAG, "loadData() failed", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      setError(err.response?.data?.error || "Failed to load products.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const partners = useMemo(() => {
    const map = new Map();
    partnerStocks.forEach((row) => {
      if (row.partnerId != null) {
        map.set(row.partnerId, row.partnerName || `Partner #${row.partnerId}`);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [partnerStocks]);

  const rows = useMemo(() => {
    return products.map((p) => {
      const entries = partnerStocks.filter((s) => s.productId === p.id);
      const totalStock = entries.reduce((sum, s) => sum + (s.quantity || 0), 0);
      const filteredStock =
        partnerFilter === "ALL"
          ? totalStock
          : entries
              .filter((s) => String(s.partnerId) === partnerFilter)
              .reduce((sum, s) => sum + (s.quantity || 0), 0);

      const threshold = p.lowStockThreshold ?? 5;
      const status = totalStock <= threshold ? "Low stock" : "In stock";

      return {
        ...p,
        entries,
        totalStock,
        displayStock: filteredStock,
        status,
      };
    });
  }, [products, partnerStocks, partnerFilter]);

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const payload = {
      sku: newProduct.sku.trim(),
      name: newProduct.name.trim(),
      category: newProduct.category.trim() || "General",
      defaultCostPrice: Number(newProduct.defaultCostPrice || 0),
      defaultSellingPrice: Number(newProduct.defaultSellingPrice || 0),
      lowStockThreshold: Number(newProduct.lowStockThreshold || 5),
    };
    console.log(TAG, "createProduct() payload", payload);
    try {
      const res = await createProduct(payload);
      console.log(TAG, "createProduct() success", res.data);
      setNewProduct({
        sku: "",
        name: "",
        category: "",
        defaultCostPrice: "",
        defaultSellingPrice: "",
        lowStockThreshold: "5",
      });
      setShowAddForm(false);
      await loadData();
    } catch (err) {
      console.error(TAG, "createProduct() failed", {
        status: err.response?.status,
        data: err.response?.data,
        message: err.message,
      });
      setError(
        typeof err.response?.data === "string"
          ? err.response.data
          : err.response?.data?.error || "Could not create product."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="dashboard-content">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">Catalog</div>
          <h1>Products</h1>
          <p>Manage your catalog, unit pricing, and see how many units each partner holds.</p>
        </div>
        <button
          type="button"
          className="btn-green"
          onClick={() => {
            console.log(TAG, "toggle add form", !showAddForm);
            setShowAddForm((prev) => !prev);
          }}
        >
          {showAddForm ? "Close form" : "+ Add product"}
        </button>
      </div>

      {error && <div className="alert error">{error}</div>}

      {showAddForm && (
        <form className="panel-card" onSubmit={handleCreateProduct}>
          <h3 style={{ marginBottom: "14px" }}>Add new product</h3>
          <div className="form-grid-2">
            <div className="field-group">
              <label>SKU</label>
              <input
                type="text"
                required
                placeholder="e.g. MUG-001"
                value={newProduct.sku}
                onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>Product Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Ceramic Mug"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>Category</label>
              <input
                type="text"
                placeholder="e.g. Drinkware"
                value={newProduct.category}
                onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
              />
            </div>
            <div className="field-group">
              <label>Low Stock Threshold</label>
              <input
                type="number"
                min="0"
                value={newProduct.lowStockThreshold}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, lowStockThreshold: e.target.value })
                }
              />
            </div>
            <div className="field-group">
              <label>Default Cost Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={newProduct.defaultCostPrice}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, defaultCostPrice: e.target.value })
                }
              />
            </div>
            <div className="field-group">
              <label>Default Selling Price (₹)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={newProduct.defaultSellingPrice}
                onChange={(e) =>
                  setNewProduct({ ...newProduct, defaultSellingPrice: e.target.value })
                }
              />
            </div>
          </div>
          <div className="btn-row">
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving..." : "Save product"}
            </button>
          </div>
        </form>
      )}

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>All products ({rows.length})</h3>
            <p>Choose a partner or compare combined partnership stock.</p>
          </div>
          <div className="filter-bar">
            <label htmlFor="partner-filter" className="tx-filter-label">
              Show stock for
            </label>
            <select
              id="partner-filter"
              className="filter-select"
              value={partnerFilter}
              onChange={(e) => {
                console.log(TAG, "partnerFilter changed", e.target.value);
                setPartnerFilter(e.target.value);
              }}
            >
              <option value="ALL">All partners</option>
              {partners.map((pt) => (
                <option key={pt.id} value={String(pt.id)}>
                  {pt.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tx-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Stock</th>
                <th>Cost / Sell Price</th>
                <th>Partner Breakdown</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6">Loading products...</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan="6">No products found.</td>
                </tr>
              ) : (
                rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <div className="tx-unit-sub">{p.sku}</div>
                    </td>
                    <td>{p.category || "—"}</td>
                    <td>
                      <strong>{p.displayStock}</strong> units
                    </td>
                    <td>
                      ₹{p.defaultCostPrice ?? 0} / <strong>₹{p.defaultSellingPrice ?? 0}</strong>
                    </td>
                    <td style={{ fontSize: "13px" }}>
                      {p.entries.length === 0 ? (
                        <span className="tx-muted-dash">No partner stock yet</span>
                      ) : (
                        p.entries.map((e) => (
                          <span key={e.stockId} style={{ marginRight: "12px" }}>
                            {e.partnerName}: <strong>{e.quantity}</strong>
                          </span>
                        ))
                      )}
                    </td>
                    <td>
                      <span className={p.status === "Low stock" ? "badge-warn" : "badge-in"}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Products;