import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { supabasePromise } from "@/lib/supabase";
import { Eye, EyeOff, Lock, Mail, User, Loader2 } from "lucide-react";

interface SupabaseLoginProps {
  onSuccess?: () => void;
}

export default function SupabaseLogin({ onSuccess }: SupabaseLoginProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    email: "",
    password: ""
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let subscription: any = null;
    
    const setupAuthListener = async () => {
      try {
        const supabase = await supabasePromise;
        const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
          async (event: any, session: any) => {
            console.log('Auth state change in login component:', event, session?.user?.id);
            
            if (event === 'SIGNED_IN' && session?.user) {
              console.log('User signed in successfully, stopping loading');
              setIsLoading(false);
              if (onSuccess) {
                console.log('Calling onSuccess callback');
                onSuccess();
              } else {
                console.log('No onSuccess callback provided');
              }
            } else if (event === 'SIGNED_OUT') {
              setIsLoading(false);
            }
          }
        );
        subscription = authSubscription;
      } catch (error) {
        console.log('Login component: Supabase client not available');
      }
    };

    setupAuthListener();

    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [onSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      console.log('Attempting sign in with:', formData.email);
      
      // Sign in only
      const supabase = await supabasePromise;
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      console.log('Sign in response:', { data, error });

      if (error) {
        console.error('Sign in error:', error);
        setError(error.message);
        setIsLoading(false);
      } else if (data.user) {
        console.log('Sign in successful:', data.user);
        
        // Check if user has admin role from metadata
        const userRole = data.user.user_metadata?.role;
        const isAdmin = userRole === 'admin' || userRole === 'system_admin';
        
        console.log('User role from metadata:', userRole, 'isAdmin:', isAdmin);
        
        if (!isAdmin) {
          console.log('Non-admin user attempting admin login, blocking access');
          setError("Access denied. Only administrators can access this area.");
          // Sign out the non-admin user
          await supabase.auth.signOut();
          setIsLoading(false);
          return;
        }
        
        toast({
          title: "Welcome back",
          description: "You have successfully signed in.",
        });
        // Don't set loading to false here - let the auth state change handle it
        // Don't call onSuccess here either - let the auth state change handle it
      } else {
        console.warn('No user returned from sign in');
        setError("Sign in failed - no user returned");
        setIsLoading(false);
      }
    } catch (error: any) {
      console.error('Sign in exception:', error);
      setError(error.message || "An error occurred");
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
            <User className="h-6 w-6 text-blue-600 dark:text-blue-400" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900 dark:text-white">
            Administrator Login
          </h2>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Admin access only - Administrators only
          </p>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Access the admin dashboard
          </p>
        </div>

        <Card className="mt-8">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              Admin Sign In
            </CardTitle>
            <CardDescription className="text-center">
              Enter your credentials to continue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">

              <div>
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="admin@example.com"
                    value={formData.email}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    required
                    className="pl-10"
                  />
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                </div>
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleInputChange}
                    disabled={isLoading}
                    required
                    className="pl-10 pr-10"
                  />
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>



              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <div className="text-center text-sm text-gray-600 dark:text-gray-400">
              Admin access only
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}