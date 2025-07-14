import { useLocation, useParams } from "wouter";
import BuyXGetYForm from "@/components/discounts/BuyXGetYForm";

export default function EditBuyXGetYPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <BuyXGetYForm 
        mode="edit" 
        discountId={id}
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}