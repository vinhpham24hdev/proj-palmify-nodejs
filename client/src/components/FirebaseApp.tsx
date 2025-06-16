import { useEffect, useState } from "react";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { seedInitialData } from "@/lib/seedData";
import { Button } from "@/components/ui/button";

interface FirebaseAppProps {
  children: React.ReactNode;
}

export default function FirebaseApp({ children }: FirebaseAppProps) {
  const [isSeeded, setIsSeeded] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const { isLoading } = useFirebaseAuth();

  useEffect(() => {
    const initializeData = async () => {
      if (!isSeeded && !isSeeding) {
        setIsSeeding(true);
        try {
          await seedInitialData();
          setIsSeeded(true);
        } catch (error) {
          console.error("Failed to seed data:", error);
        } finally {
          setIsSeeding(false);
        }
      }
    };

    if (!isLoading) {
      initializeData();
    }
  }, [isLoading, isSeeded, isSeeding]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>Loading Firebase services...</p>
        </div>
      </div>
    );
  }

  if (isSeeding) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p>Setting up your store data...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}