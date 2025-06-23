import { useEffect } from "react";
import { useLocation } from "wouter";

export function CustomerRouteProtection({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();

  useEffect(() => {
    // Check if user is logged in as a customer (has customer data in localStorage)
    const customerData = localStorage.getItem("customer");
    
    if (customerData) {
      try {
        const customer = JSON.parse(customerData);
        
        // If customer is logged in and trying to access non-shop routes, redirect to shop
        if (customer && !location.startsWith("/shop")) {
          console.log("Customer account detected, redirecting to shop from:", location);
          setLocation("/shop");
          return;
        }
      } catch (error) {
        // Invalid customer data, remove it
        localStorage.removeItem("customer");
        localStorage.removeItem("auth");
      }
    }
  }, [location, setLocation]);

  return <>{children}</>;
}