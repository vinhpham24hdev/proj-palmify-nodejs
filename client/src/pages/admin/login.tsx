import { useLocation } from "wouter";
import SupabaseLogin from "@/components/SupabaseLogin";

export default function AdminLogin() {
  const [, setLocation] = useLocation();

  const handleLoginSuccess = () => {
    // Redirect to admin dashboard after successful login
    setLocation("/admin");
  };

  return <SupabaseLogin onSuccess={handleLoginSuccess} />;
}