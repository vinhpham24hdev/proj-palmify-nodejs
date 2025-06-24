import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/components/AuthProvider";

export function CustomerRouteProtection({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { user } = useAuth();

  useEffect(() => {
    // Check if user is logged in as a customer (has customer data in localStorage)
    const customerData = localStorage.getItem("customer");
    
    if (customerData) {
      try {
        const customer = JSON.parse(customerData);
        
        // Only redirect if it's a customer (not an admin) and trying to access non-shop routes
        if (customer && !location.startsWith("/shop")) {
          // Check if this is an admin user by checking if they have admin auth
          const isAdminUser = user && user.email && (
            user.email === "admin@example.com" || 
            localStorage.getItem("authUser") // Admin users have authUser in localStorage
          );
          
          if (!isAdminUser) {
            console.log("Customer account detected, redirecting to shop from:", location);
            setLocation("/shop");
            return;
          }
        }
      } catch (error) {
        // Invalid customer data, remove it
        localStorage.removeItem("customer");
        localStorage.removeItem("auth");
      }
    }
  }, [location, setLocation, user]);

  return <>{children}</>;
}