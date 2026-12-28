import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";

// The Rocky images in public/rocky/ are not in the repository yet. Until they
// are, show a simple drawing instead of a broken image.
document.addEventListener(
  "error",
  (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.getAttribute("src")?.startsWith("/rocky/")) img.src = "/rocky-fallback.svg";
  },
  true,
);

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
<App />
  </React.StrictMode>,
);
