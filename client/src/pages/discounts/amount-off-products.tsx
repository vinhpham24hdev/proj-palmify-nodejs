import { useLocation } from "wouter";
import AmountOffProductsForm from "@/components/discounts/AmountOffProductsForm";

export default function AmountOffProductsPage() {
  const [, setLocation] = useLocation();

  return (
    <AmountOffProductsForm 
      mode="create" 
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}