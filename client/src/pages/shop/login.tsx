import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";

export default function ShopLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [saveId, setSaveId] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await apiRequest("/api/shop/login", "POST", {
        email,
        password,
      });
      
      if (data.customer && data.auth) {
        // Store customer data
        localStorage.setItem("customer", JSON.stringify(data.customer));
        localStorage.setItem("auth", JSON.stringify(data.auth));
        
        // Set Supabase session to enable authenticated API calls
        await supabase.auth.setSession({
          access_token: data.auth.access_token,
          refresh_token: data.auth.refresh_token
        });
        
        toast({
          title: "Login Successful",
          description: `Welcome back, ${data.customer.name}!`,
        });
        window.location.href = "/shop/cart";
      }
    } catch (error) {
      console.error("Login error:", error);
      toast({
        title: "Login Failed",
        description: "Invalid email or password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/shop/cart">
                <Button variant="ghost">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Cart
                </Button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">E-Shop</h1>
            </div>
          </div>
        </div>
      </header>

      <div className="flex items-center justify-center p-4 min-h-[calc(100vh-64px)]">
        <div className="w-full max-w-md">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-8">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Sign In</h1>
              <p className="text-gray-600 dark:text-gray-400">
                Enjoy exclusive services and perks
              </p>
              <p className="text-gray-600 dark:text-gray-400">
                from <span className="font-semibold">E-SHOP</span>
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4 mb-6">
              <div>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-12 bg-blue-50 dark:bg-gray-700 border-blue-200 dark:border-gray-600"
                  required
                />
              </div>
              
              <div>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 bg-blue-50 dark:bg-gray-700 border-blue-200 dark:border-gray-600"
                  required
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="save-id" 
                      checked={saveId}
                      onCheckedChange={(checked) => setSaveId(checked as boolean)}
                    />
                    <label htmlFor="save-id" className="text-sm text-gray-600 dark:text-gray-400">Save ID</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="keep-signed-in" 
                      checked={keepSignedIn}
                      onCheckedChange={(checked) => setKeepSignedIn(checked as boolean)}
                    />
                    <label htmlFor="keep-signed-in" className="text-sm text-gray-600 dark:text-gray-400">Keep me signed in</label>
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-12 bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200"
                disabled={isLoading}
              >
                {isLoading ? "Signing in..." : "Sign In"}
              </Button>

              <div className="text-center">
                <Button variant="link" className="text-gray-500 hover:text-gray-700">
                  Forgot your password?
                </Button>
              </div>
            </form>

            <div className="text-center mb-6">
              <span className="text-gray-500">or</span>
            </div>

            <div className="space-y-3 mb-6">
              <Button 
                variant="outline" 
                className="w-full h-12 border-gray-300 dark:border-gray-600"
                onClick={() => toast({ title: "Coming Soon", description: "Google sign-in will be available soon" })}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign in with Google
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full h-12 border-gray-300 dark:border-gray-600"
                onClick={() => toast({ title: "Coming Soon", description: "Apple sign-in will be available soon" })}
              >
                <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/>
                </svg>
                Sign in with Apple
              </Button>
            </div>

            <div className="text-center mb-4">
              <Link href="/shop/register">
                <Button variant="outline" className="w-full h-12">
                  Join Now
                </Button>
              </Link>
            </div>

            <div className="text-center">
              <Link href="/shop/cart">
                <Button variant="link" className="text-gray-500 hover:text-gray-700 underline">
                  Guest Checkout
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}