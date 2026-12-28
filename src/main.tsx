import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { ExperienceShell } from "./ExperienceShell";
import "./styles.css";
import "./ultra-premium.css";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element was not found.");
}

function AppEntry() {
  useEffect(() => {
    const splash = document.getElementById("livora-splash");
    if (!splash) return;

    // Keep the opening artwork visible briefly while the app's first screen mounts.
    const fadeTimer = window.setTimeout(() => {
      splash.classList.add("livora-splash--leaving");
      window.setTimeout(() => splash.remove(), 500);
    }, 1900);

    return () => window.clearTimeout(fadeTimer);
  }, []);

  return (
    <ExperienceShell>
      <App />
    </ExperienceShell>
  );
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <AppEntry />
  </React.StrictMode>
);
