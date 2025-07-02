import { useLocation } from "wouter";
import BuyXGetYForm from "@/components/discounts/BuyXGetYForm";

export default function BuyXGetYPage() {
  const [, setLocation] = useLocation();

  return (
    <BuyXGetYForm 
      mode="create" 
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}