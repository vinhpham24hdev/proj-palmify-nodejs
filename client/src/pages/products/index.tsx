import { useParams } from "wouter";
import { ProductForm } from "@/components/ProductForm";

export default function EditProduct() {
  const { id } = useParams<{ id: string }>();
  
  return <ProductForm mode="edit" productId={id} />;
}