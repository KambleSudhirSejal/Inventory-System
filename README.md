# Stockwise Inventory System

A full-stack inventory management web application built with React (Vite) on the frontend and Spring Boot (Dockerized) on the backend, featuring user authentication, dynamic workspace identity, stock-in/stock-out workflows, customer/partner tracking, and transaction history.

## Live Deployment

- **Frontend (Netlify):** [https://stockwise-inventory-system.netlify.app/dashboard](https://stockwise-inventory-system.netlify.app/dashboard)
- **Backend API (Render):** `https://inventory-deployment-latest-muz5.onrender.com`
- **Repository:** `https://github.com/KambleSudhirSejal/Inventory-System`

## Features

- **Authentication & UX:** Registration and login flows with client-side validation, reusable password visibility toggles (`PasswordInput`), and light/dark theme support.
- **Dynamic Workspace Layout:** `AppLayout` displays the signed-in user's name, initials, and workspace context instead of static placeholder branding.
- **Inventory Operations:** Dedicated views for Dashboard, Products, Stock In, Stock Out, Customers, and Transactions.
- **Stateless Security & CORS:** Spring Security configured with JWT authentication and origin-restricted CORS for the deployed Netlify frontend.

## Tech Stack

- **Frontend:** React, Vite, React Router, Axios/Fetch, CSS (`Auth.css`, `Dashboard.css`)
- **Backend:** Java, Spring Boot, Spring Security, JWT, Maven, Docker (`eclipse-temurin:25-jre`)
- **Database:** PostgreSQL (Render)
- **Hosting:** Netlify (Frontend), Render (Backend Docker image)

## Project Structure

```text
Inventory-System/
├── frontend/
│   ├── public/
│   │   └── _redirects          # SPA fallback rule: /* /index.html 200
│   ├── src/
│   │   ├── components/         # PasswordInput, AuthThemeToggle, etc.
│   │   ├── layout/             # AppLayout
│   │   ├── pages/              # Login, Register, Dashboard, Products, etc.
│   │   ├── services/           # API client
│   │   └── styling/            # Auth.css, Dashboard.css
│   └── package.json
└── demo/                       # Spring Boot backend & Dockerfile
    └── src/main/java/com/inventory/demo/config/SecurityConfig.java
