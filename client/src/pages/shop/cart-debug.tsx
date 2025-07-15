import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Minimal cart component to debug the infinite loop
export default function ShopCartDebug() {
  console.log("ShopCartDebug render started");
  
  // Test each state variable one by one
  const [testState1, setTestState1] = useState("test");
  console.log("testState1 initialized");
  
  const [testState2, setTestState2] = useState(() => {
    console.log("testState2 initializer called");
    return "test2";
  });
  console.log("testState2 initialized");
  
  const [testState3, setTestState3] = useState(() => {
    console.log("testState3 initializer with localStorage called");
    try {
      return localStorage.getItem("test") || "default";
    } catch {
      return "default";
    }
  });
  console.log("testState3 initialized");
  
  const [appliedPromos, setAppliedPromos] = useState<Array<{id: string, name: string, discount: number, type: string}>>(() => {
    console.log("appliedPromos initializer called");
    try {
      return JSON.parse(localStorage.getItem("appliedPromos") || "[]");
    } catch {
      return [];
    }
  });
  console.log("appliedPromos initialized");

  console.log("ShopCartDebug render completed");

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <Card>
        <CardHeader>
          <CardTitle>Debug Cart</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Testing infinite loop...</p>
          <p>Applied promos count: {appliedPromos.length}</p>
        </CardContent>
      </Card>
    </div>
  );
}