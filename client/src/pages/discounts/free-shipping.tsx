import { useLocation } from "wouter";
import FreeShippingForm from "@/components/discounts/FreeShippingForm";

export default function FreeShippingPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <FreeShippingForm 
        mode="create" 
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}