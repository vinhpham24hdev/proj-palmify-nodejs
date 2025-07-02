import { useLocation, useParams } from "wouter";
import AmountOffOrderForm from "@/components/discounts/AmountOffOrderForm";

export default function EditAmountOffOrderPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <AmountOffOrderForm 
      mode="edit" 
      discountId={id}
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}