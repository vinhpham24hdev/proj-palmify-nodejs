import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function AddUser() {
  const [, setLocation] = useLocation();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/settings/users")}
          className="h-9 w-9 p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-semibold">User Management</h1>
          <p className="text-gray-600 dark:text-gray-400">Users are managed through Supabase Authentication</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Authentication System
          </CardTitle>
          <CardDescription>
            This system uses Supabase Auth for secure user management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              User accounts are managed through Supabase Authentication. New users must be invited through the Supabase dashboard or created via the authentication API. Once users sign up, their profiles will appear in the user management interface.
            </AlertDescription>
          </Alert>
          
          <div className="space-y-3">
            <h4 className="font-medium">Current Authentication Features:</h4>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>• Secure email-based authentication</li>
              <li>• Profile management with roles and permissions</li>
              <li>• Session-based access control</li>
              <li>• Admin-only system access</li>
            </ul>
          </div>

          <div className="pt-4">
            <Button 
              onClick={() => setLocation("/settings/users")}
              className="w-full"
            >
              Back to User Management
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}