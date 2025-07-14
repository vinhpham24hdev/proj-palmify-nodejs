import { useLocation } from "wouter";
import AmountOffOrderForm from "@/components/discounts/AmountOffOrderForm";

export default function AmountOffOrderPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <AmountOffOrderForm 
        mode="create" 
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}