import { useLocation } from "wouter";
import BuyXGetYForm from "@/components/discounts/BuyXGetYForm";

export default function BuyXGetYPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <BuyXGetYForm 
        mode="create" 
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}