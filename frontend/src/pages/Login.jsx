import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { loginUser } from "../services/api";
import AuthThemeToggle from "../components/AuthThemeToggle";
import "../styling/Auth.css";

const TAG = "[Stockwise:Login]";

const EyeIcon = ({ open }) =>
  open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    identifier: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^[0-9]{10}$/;

    if (!formData.identifier.trim()) {
      newErrors.identifier = "Email or Mobile number is required";
    } else if (
      !emailRegex.test(formData.identifier) &&
      !phoneRegex.test(formData.identifier)
    ) {
      newErrors.identifier = "Enter a valid email or 10-digit mobile number";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });
    if (!validate()) {
      console.warn(TAG, "validation failed", errors);
      return;
    }

    console.log(TAG, "loginUser() attempt", { identifier: formData.identifier.trim() });
    try {
      setLoading(true);
      const response = await loginUser(formData);
      const data = response.data;
      console.log(TAG, "loginUser() success", {
        hasToken: Boolean(data?.token),
        user: data?.user || data,
      });

      if (data?.token) localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data?.user || data));

      setMessage({ text: "Login successful! Redirecting...", type: "success" });
      setTimeout(() => navigate("/dashboard", { replace: true }), 600);
    } catch (error) {
      console.error(TAG, "loginUser() failed", {
        status: error.response?.status,
        data: error.response?.data,
        message: error.message,
      });
      const errData = error.response?.data;
      const errText =
        typeof errData === "string"
          ? errData
          : errData?.message || errData?.error || "Invalid credentials. Please try again.";
      setMessage({ text: errText, type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-brand-panel">
        <div className="brand-logo">
          <div className="brand-icon">S</div>
          <div className="brand-text">
            <h3>stockwise</h3>
            <span>Inventory, in sync</span>
          </div>
        </div>

        <div className="brand-hero">
          <h1>Good stock.<br />Clear picture.</h1>
          <p>
            Track products, record incoming purchases and outgoing sales, monitor
            low-stock alerts, and keep your entire inventory in sync.
          </p>
        </div>

        <div className="brand-footer">© 2026 Stockwise Inventory System</div>
      </div>

      <div className="auth-form-panel">
        <AuthThemeToggle />

        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in to your inventory workspace</p>

          {message.text && (
            <div className={`alert ${message.type}`}>{message.text}</div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label>Email or Mobile No</label>
              <input
                type="text"
                name="identifier"
                value={formData.identifier}
                onChange={handleChange}
                placeholder="name@company.com or 10-digit number"
              />
              {errors.identifier && <span className="error">{errors.identifier}</span>}
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {errors.password && <span className="error">{errors.password}</span>}
            </div>

            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="switch-text">
            Don't have an account? <Link to="/register">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;