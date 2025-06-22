import { useLocation } from "wouter";
import SupabaseLogin from "@/components/SupabaseLogin";

export default function LoginPage() {
  const [, setLocation] = useLocation();

  const handleLoginSuccess = () => {
    // Redirect to admin dashboard after successful login
    setLocation("/");
  };

  return <SupabaseLogin onSuccess={handleLoginSuccess} />;
}