import { useTheme } from "@/lib/theme-provider";
import { Button } from "@/components/ui/button";

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      </div>
      
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <div className="mb-6">
          <h2 className="text-xl font-medium mb-2">Theme</h2>
          <div className="flex space-x-2">
            <Button 
              variant={theme === "light" ? "default" : "outline"} 
              onClick={() => setTheme("light")}
            >
              Light
            </Button>
            <Button 
              variant={theme === "dark" ? "default" : "outline"} 
              onClick={() => setTheme("dark")}
            >
              Dark
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}