import { useLocation } from "wouter";
import SupabaseLogin from "@/components/SupabaseLogin";

export default function AdminLogin() {
  const [, setLocation] = useLocation();

  const handleLoginSuccess = () => {
    console.log('Login success callback triggered, navigating to /admin');
    // Use setTimeout to ensure the auth state has fully updated
    setTimeout(() => {
      setLocation("/admin");
    }, 100);
  };

  return <SupabaseLogin onSuccess={handleLoginSuccess} />;
}