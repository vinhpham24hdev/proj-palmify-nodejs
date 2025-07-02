import { useLocation, useParams } from "wouter";
import AmountOffProductsForm from "@/components/discounts/AmountOffProductsForm";

export default function EditAmountOffProductsPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <AmountOffProductsForm 
      mode="edit" 
      discountId={id}
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}