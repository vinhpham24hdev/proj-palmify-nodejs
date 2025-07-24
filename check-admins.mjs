
import { db } from "./server/db.ts";
import { profiles } from "./shared/schema.ts";
import { eq } from "drizzle-orm";

async function checkAdmins() {
  const admins = await db.select().from(profiles).where(eq(profiles.role, "admin"));
  console.log("Current admin accounts:");
  admins.forEach(admin => {
    console.log(`  - ${admin.email} (${admin.firstName} ${admin.lastName})`);
  });
  
  // Test with the working admin credentials we know
  console.log("\nTesting login with known working admin...");
  const loginData = {
    email: "admin@palmify.io",
    password: "admin123"
  };
  
  const response = await fetch("http://localhost:5000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(loginData)
  });
  
  const result = await response.text();
  console.log("Login response status:", response.status);
  console.log("Login response:", result.substring(0, 200));
}

checkAdmins().catch(console.error);

