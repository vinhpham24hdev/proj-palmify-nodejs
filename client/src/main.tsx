import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { ThemeProvider } from "./lib/theme-provider";
import ErrorBoundary from "./error-boundary";

// Suppress Vite overlay errors
if (typeof window !== 'undefined') {
  window.addEventListener('error', (event) => {
    if (event.error?.message?.includes('frame') || event.error?.message?.includes('ErrorOverlay')) {
      console.warn('Vite overlay error suppressed:', event.error.message);
      event.preventDefault();
      return false;
    }
  });
  
  window.addEventListener('unhandledrejection', (event) => {
    if (event.reason?.message?.includes('frame') || event.reason?.message?.includes('ErrorOverlay')) {
      console.warn('Vite overlay promise rejection suppressed:', event.reason.message);
      event.preventDefault();
      return false;
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <ThemeProvider defaultTheme="light" storageKey="ecommerce-theme">
      <App />
    </ThemeProvider>
  </ErrorBoundary>
);
