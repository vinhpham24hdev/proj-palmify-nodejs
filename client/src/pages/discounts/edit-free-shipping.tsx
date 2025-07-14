import { useLocation, useParams } from "wouter";
import FreeShippingForm from "@/components/discounts/FreeShippingForm";

export default function EditFreeShippingPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto px-6 py-6">
      <FreeShippingForm 
        mode="edit" 
        discountId={id}
        onCancel={() => setLocation("/admin/discounts")} 
      />
    </div>
  );
}