import { useLocation, useParams } from "wouter";
import FreeShippingForm from "@/components/discounts/FreeShippingForm";

export default function EditFreeShippingPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();

  return (
    <FreeShippingForm 
      mode="edit" 
      discountId={id}
      onCancel={() => setLocation("/admin/discounts")} 
    />
  );
}