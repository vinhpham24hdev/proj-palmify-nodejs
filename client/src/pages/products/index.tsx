import { useParams } from "wouter";
import { ProductForm } from "@/components/ProductForm";

export default function Products() {
  const params = useParams();
  const productId = params.id;

  return (
    <ProductForm 
      mode="edit" 
      productId={productId}
    />
  );
}