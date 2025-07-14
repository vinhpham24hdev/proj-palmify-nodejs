import { useLocation } from "wouter";
import AmountOffProductsForm from "@/components/discounts/AmountOffProductsForm";

export default function AmountOffProductsPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <AmountOffProductsForm 
        mode="create" 
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}