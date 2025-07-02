import { useLocation } from "wouter";
import AmountOffOrderForm from "@/components/discounts/AmountOffOrderForm";

export default function AmountOffOrderPage() {
  const [, setLocation] = useLocation();

  return (
    <AmountOffOrderForm 
      mode="create" 
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}