import axios from "axios";

const API_ORIGIN = import.meta.env.VITE_API_URL;
console.log("[API] Using API Origin:", API_ORIGIN);

const apiClient = axios.create({
  baseURL: API_ORIGIN,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log("[API Request]", {
      method: config.method?.toUpperCase(),
      url: `${config.baseURL || ""}${config.url || ""}`,
      params: config.params,
      hasAuthToken: Boolean(token),
      data: config.data,
    });
    return config;
  },
  (error) => {
    console.error("[API Request Error]", error);
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => {
    console.log("[API Response]", {
      status: response.status,
      method: response.config?.method?.toUpperCase(),
      url: response.config?.url,
      data: response.data,
    });
    return response;
  },
  (error) => {
    console.error("[API Response Error]", {
      message: error.message,
      status: error.response?.status,
      method: error.config?.method?.toUpperCase(),
      url: error.config?.url,
      data: error.response?.data,
    });

    if (error.response?.status === 401) {
      console.warn("[API] 401 Unauthorized — clearing auth storage", {
        pathname: window.location.pathname,
      });
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      if (!window.location.pathname.startsWith("/login")) {
        window.location.replace("/login");
      }
    }
    return Promise.reject(error);
  }
);

// Auth / Users
export const registerUser = (userData) =>
  apiClient.post("/api/users", userData);

export const loginUser = (credentials) =>
  apiClient.post("/api/users/login", credentials);

export const fetchUsers = () => apiClient.get("/api/users");

// Inventory: Products
export const fetchProducts = () => apiClient.get("/api/inventory/products");

export const createProduct = (productData) =>
  apiClient.post("/api/inventory/products", productData);

// Inventory: Stock In / Stock Out
export const postStockIn = (payload) =>
  apiClient.post("/api/inventory/stock-in", payload);

export const postStockOut = (payload) =>
  apiClient.post("/api/inventory/stock-out", payload);

// Inventory: Stock & Movements
export const fetchMyStock = () => apiClient.get("/api/inventory/my-stock");

export const fetchAllPartnersStock = () =>
  apiClient.get("/api/inventory/partners/stock");

export const fetchMyMovements = (type) =>
  apiClient.get("/api/inventory/my-movements", {
    params: type && type !== "ALL" ? { type } : {},
  });

export const fetchAllPartnersMovements = () =>
  apiClient.get("/api/inventory/partners/movements");

export default apiClient;