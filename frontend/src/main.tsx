import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { i18nReady } from "./i18n/config";
import "./styles.css";

const root = ReactDOM.createRoot(document.getElementById("root")!);
// Render once the active language is loaded, so the first paint is already translated.
void i18nReady.finally(() => {
  root.render(
    <React.StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  );
});
