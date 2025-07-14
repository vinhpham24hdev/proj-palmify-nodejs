import { useLocation, useParams } from "wouter";
import AmountOffProductsForm from "@/components/discounts/AmountOffProductsForm";

export default function EditAmountOffProductsPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <AmountOffProductsForm 
        mode="edit" 
        discountId={id}
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}