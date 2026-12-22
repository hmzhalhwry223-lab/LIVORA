import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ExperienceShell } from "./ExperienceShell";
import "./styles.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element was not found.");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <ExperienceShell>
      <App />
    </ExperienceShell>
  </React.StrictMode>
);
