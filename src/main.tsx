import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";
import "@fontsource/squada-one";
import "./index.css";

const FONT_WAIT_MS = 1500;

const start = () =>
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

// The total measures its digits once, so they must be in their final font.
void Promise.race([
  document.fonts.load('1em "Table Digits"', "0"),
  new Promise((resolve) => setTimeout(resolve, FONT_WAIT_MS)),
])
  .catch(() => undefined)
  .then(start);
