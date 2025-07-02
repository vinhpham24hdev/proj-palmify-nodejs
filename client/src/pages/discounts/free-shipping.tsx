import { useLocation } from "wouter";
import FreeShippingForm from "@/components/discounts/FreeShippingForm";

export default function FreeShippingPage() {
  const [, setLocation] = useLocation();

  return (
    <FreeShippingForm 
      mode="create" 
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}