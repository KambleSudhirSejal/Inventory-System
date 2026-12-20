import React, { useEffect } from "react";
import "../styling/Dashboard.css";
import "../styling/Pages.css";

const TAG = "[Stockwise:Customers]";

const customersData = [
  { id: 1, initials: "OP", name: "Olivia Park", business: "Common Ground Studio", phone: "—", unitsBought: 12, totalSpent: 3840, status: "Returning" },
  { id: 2, initials: "EB", name: "Ethan Brooks", business: "Northline Market", phone: "—", unitsBought: 8, totalSpent: 2392, status: "Returning" },
  { id: 3, initials: "AW", name: "Amara Wells", business: "Field & Form", phone: "—", unitsBought: 4, totalSpent: 1800, status: "New" },
  { id: 4, initials: "NR", name: "Noah Rivera", business: "Everyday Goods", phone: "—", unitsBought: 3, totalSpent: 540, status: "New" },
  { id: 5, initials: "SK", name: "Sejal Kamble", business: "Stockwise Retail", phone: "9876543210", unitsBought: 5, totalSpent: 1600, status: "New" },
];

const Customers = () => {
  useEffect(() => {
    console.log(TAG, "mounted", { count: customersData.length });
  }, []);

  return (
    <div className="dashboard-content">
      <div className="page-header-row">
        <div>
          <div className="page-eyebrow">Directory</div>
          <h1>Customers</h1>
          <p>Track repeat buyers, order volumes, and revenue across your partnership.</p>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3>All customers ({customersData.length})</h3>
            <p>Customer activity from recorded sales.</p>
          </div>
        </div>

        <div className="table-scroll">
          <table className="tx-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Business</th>
                <th>Phone</th>
                <th>Units Bought</th>
                <th>Total Spent</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {customersData.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center" }}>
                      <span className="cust-avatar">{c.initials}</span>
                      <strong>{c.name}</strong>
                    </div>
                  </td>
                  <td>{c.business}</td>
                  <td>{c.phone}</td>
                  <td><strong>{c.unitsBought}</strong> units</td>
                  <td><strong>₹{c.totalSpent.toLocaleString("en-IN")}</strong></td>
                  <td>
                    <span className={c.status === "Returning" ? "badge-in" : "badge-out"}>
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Customers;