import { useParams } from "wouter";
import { Header } from "@/components/layout/header";

export default function EditUserSimple() {
  const { id } = useParams();
  
  return (
    <>
      <Header title="Edit User" />
      <main className="p-6">
        <div className="space-y-6">
          <h1 className="text-2xl font-semibold">Edit User Simple Test</h1>
          <p>User ID from params: {id}</p>
          <p>Full URL: {window.location.pathname}</p>
        </div>
      </main>
    </>
  );
}