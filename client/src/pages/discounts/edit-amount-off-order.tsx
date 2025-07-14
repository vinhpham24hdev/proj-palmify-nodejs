import { useLocation, useParams } from "wouter";
import AmountOffOrderForm from "@/components/discounts/AmountOffOrderForm";

export default function EditAmountOffOrderPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <AmountOffOrderForm 
        mode="edit" 
        discountId={id}
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}