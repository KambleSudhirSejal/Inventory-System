import React, { useEffect, useState } from "react";
import { applyTheme, getSavedTheme } from "../utils/theme";

const AuthThemeToggle = () => {
  const [theme, setTheme] = useState(() => getSavedTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const handleToggle = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return (
    <button
      type="button"
      className="auth-theme-toggle"
      onClick={handleToggle}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
    >
      {theme === "dark" ? "Light mode" : "Dark mode"}
    </button>
  );
};

export default AuthThemeToggle;