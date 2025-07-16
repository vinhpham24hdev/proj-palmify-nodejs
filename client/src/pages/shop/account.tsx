import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { 
  User, 
  Package, 
  Heart, 
  CreditCard,
  Calendar,
  ChevronRight,
  Share,
  Copy
} from "lucide-react";
import { useLocation } from "wouter";

interface Customer {
  id: string;
  name: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  totalSpent?: number;
  isActive?: boolean;
  createdAt?: string;
  ageGroup?: string;
  membershipLevel?: string;
}

interface Order {
  id: number;
  customerId: string;
  total: number;
  status: string;
  createdAt: string;
  items?: any[];
}

export default function ShopAccount() {
  const [, setLocation] = useLocation();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Fetch reward points balance
  const { data: rewardPointsBalance, isLoading: pointsLoading } = useQuery({
    queryKey: ['/api/reward-points/balance'],
    enabled: !!customer,
  });

  // Fetch reward points settings for display
  const { data: rewardSettings } = useQuery({
    queryKey: ['/api/reward-points/settings'],
  });

  useEffect(() => {
    const customerData = localStorage.getItem("customer");
    if (!customerData) {
      setLocation("/shop/login");
      return;
    }

    try {
      const parsedCustomer = JSON.parse(customerData);
      setCustomer(parsedCustomer);
      fetchOrders();
    } catch (error) {
      console.error("Error parsing customer data:", error);
      setLocation("/shop/login");
    }
  }, [setLocation]);

  const fetchOrders = async () => {
    try {
      // Get auth data from localStorage (contains access_token from login)
      const authData = localStorage.getItem("auth");
      
      if (!authData) {
        console.error("No auth data found");
        setLocation("/shop/login");
        return;
      }

      const auth = JSON.parse(authData);
      if (!auth.access_token) {
        console.error("No access token found");
        setLocation("/shop/login");
        return;
      }

      const response = await fetch(`/api/shop/orders`, {
        headers: {
          'Authorization': `Bearer ${auth.access_token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (response.ok) {
        const orderData = await response.json();
        // Transform the data if needed since /api/shop/orders returns a different format
        const transformedOrders = orderData.map((order: any) => ({
          id: order.order.id,
          customerId: order.order.customerId,
          total: order.order.totalAmount,
          status: order.order.status,
          createdAt: order.order.createdAt,
          items: order.items || []
        }));
        setOrders(transformedOrders);
      } else if (response.status === 401) {
        console.error("Unauthorized - redirecting to login");
        setLocation("/shop/login");
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Use the enhanced membership summary API with server-side calculations
  const { data: membershipSummary, isLoading: membershipLoading } = useQuery<any>({
    queryKey: ['/api/shop/membership/summary'],
    enabled: !!customer,
  });

  // Fetch customer's referral code
  const { data: referralCode, isLoading: referralLoading } = useQuery<any>({
    queryKey: ['/api/shop/referral-code'],
    enabled: !!customer,
  });

  if (!customer) {
    return <div>Loading...</div>;
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-HK', {
      style: 'currency',
      currency: 'HKD'
    }).format(amount);
  };

  // Calculate order statistics
  const awaitingShipment = orders.filter(order => order.status === 'pending' || order.status === 'processing').length;
  const shipped = orders.filter(order => order.status === 'shipped').length;
  const readyForPickup = orders.filter(order => order.status === 'ready_for_pickup').length;

  // Generate member ID (simplified)
  const memberId = `HKM${customer.id.replace(/-/g, '').substring(0, 10).toUpperCase()}`;
  
  // Use server-side calculated membership data
  const membershipTier = membershipSummary?.currentTier?.name || "Bronze";
  const tierInfo = membershipTier ? `${membershipTier} Member` : "Tiers Info";
  const tierStatus = "Permanent";
  
  // Get calculated values from backend API
  const nextTierTarget = membershipSummary?.calculations?.nextTierTarget || 0;
  const remainingToSpend = membershipSummary?.calculations?.remainingToSpend || 0;
  const nextTierName = membershipSummary?.nextTier?.name || "";
  const currentSpent = membershipSummary?.calculations?.currentSpent || 0;
  
  // Get actual reward points balance from API
  const points = rewardPointsBalance?.balance || 0;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header Navigation */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-8">
              <Button
                variant="ghost"
                onClick={() => setLocation("/shop")}
                className="flex items-center font-semibold"
              >
                THE BODY SHOP
              </Button>
              
              <nav className="hidden md:flex items-center space-x-6">
                <Button variant="ghost" className="text-sm" onClick={() => setLocation("/shop")}>
                  Shop
                </Button>
                <Button variant="ghost" className="text-sm">
                  Our Values
                </Button>
                <Button variant="ghost" className="text-sm">
                  Discover
                </Button>
                <Button variant="ghost" className="text-sm">
                  Community
                </Button>
              </nav>
            </div>
            
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Welcome, {customer.name}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  localStorage.removeItem("customer");
                  setLocation("/shop");
                }}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Breadcrumb */}
        <div className="flex items-center space-x-2 text-sm text-gray-600 mb-6">
          <Button variant="link" className="p-0 h-auto" onClick={() => setLocation("/shop")}>
            Home
          </Button>
          <ChevronRight className="h-4 w-4" />
          <span>My Account</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <div className="lg:col-span-1">
            <div className="space-y-1">
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                My Reward Points
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Redeem With Points
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Upload Receipt for Rewards
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Personal Information
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Membership Policy
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Membership Tiers Info
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Notification related settings
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Change Password
              </Button>
              <Button variant="ghost" className="w-full justify-start text-left font-normal text-gray-700">
                Membership Terms and Conditions
              </Button>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3 space-y-6">
            {/* User Profile Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h2 className="text-2xl font-bold mb-2">{customer.name}</h2>
                        <div className="flex items-center space-x-4">
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                            {membershipTier}
                          </Badge>
                          <span className="text-sm text-gray-600">{tierInfo}</span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">{tierStatus}</p>
                      </div>
                    </div>

                    <div className="border rounded-lg p-4 bg-gray-50">
                      <h3 className="font-semibold mb-2">{membershipTier} Accumulated purchases</h3>
                      <div className="flex items-center">
                        <p className="text-2xl font-bold">{formatCurrency(currentSpent)}</p>
                        <ChevronRight className="h-5 w-5 ml-2 text-gray-400" />
                      </div>
                      {remainingToSpend > 0 && (
                        <p className="text-sm text-gray-600 mt-2">
                          Spend HK${remainingToSpend.toFixed(2)} more by 2026/06/01 to upgrade to {nextTierName}
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="lg:col-span-1">
                <Card className="h-full">
                  <CardContent className="p-6 flex items-center justify-center">
                    <div className="w-48 h-32 bg-gradient-to-r from-teal-600 to-teal-800 rounded-lg text-white p-4 relative overflow-hidden">
                      <div className="absolute top-2 right-2 text-xs opacity-75">THE BODY SHOP</div>
                      <div className="absolute bottom-2 left-4">
                        <div className="flex items-center space-x-2 mb-1">
                          <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center">
                            <span className="text-teal-600 text-xs font-bold">B</span>
                          </div>
                          <span className="text-xs">{customer.id.substring(0, 3).toUpperCase()}</span>
                        </div>
                      </div>
                      <div className="absolute top-8 right-4">
                        <div className="w-8 h-8 border-2 border-white rounded-full"></div>
                      </div>
                      <div className="absolute bottom-8 right-4">
                        <div className="w-4 h-6 bg-white opacity-75"></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Order Status */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
              <div className="lg:col-span-3">
                <Card>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <div className="text-3xl font-bold">{awaitingShipment}</div>
                        <div className="text-sm text-gray-600">Awaiting shipment</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold">{shipped}</div>
                        <div className="text-sm text-gray-600">Shipped</div>
                      </div>
                      <div>
                        <div className="text-3xl font-bold">{readyForPickup}</div>
                        <div className="text-sm text-gray-600">Ready for pickup</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="lg:col-span-1">
                <Button 
                  className="w-full h-full bg-teal-700 hover:bg-teal-800 text-white"
                  onClick={() => setLocation("/shop/orders")}
                >
                  View Orders
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <Calendar className="h-8 w-8 mx-auto mb-3 text-gray-600" />
                  <h3 className="font-semibold">Personal Information</h3>
                </CardContent>
              </Card>
              
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <CreditCard className="h-8 w-8 mx-auto mb-3 text-gray-600" />
                  <h3 className="font-semibold">My Coupon</h3>
                </CardContent>
              </Card>
              
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center relative">
                  <Heart className="h-8 w-8 mx-auto mb-3 text-gray-600" />
                  <h3 className="font-semibold">My Wishlist</h3>
                  <div className="absolute top-4 right-4 w-3 h-3 bg-red-500 rounded-full"></div>
                </CardContent>
              </Card>
            </div>

            {/* Points Section */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-2">My Reward Points</h3>
                    <div className="flex items-center space-x-2 mb-3">
                      <span className="text-3xl font-bold text-red-500">
                        {pointsLoading ? "..." : points.toLocaleString()}
                      </span>
                      <span className="text-sm text-gray-500">points</span>
                    </div>
                    {rewardSettings && (
                      <div className="text-sm text-gray-600 space-y-1">
                        <p>• Earn {rewardSettings.earnRatePoints} point per HK${rewardSettings.earnRateAmount} spent</p>
                        <p>• Redeem {rewardSettings.redeemRatePoints} points = HK${rewardSettings.redeemRateAmount} discount</p>
                        {rewardSettings.minimumRedemption && (
                          <p>• Minimum redemption: {rewardSettings.minimumRedemption} points</p>
                        )}
                      </div>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400" />
                </div>
              </CardContent>
            </Card>

            {/* Referral Code Section */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Share className="h-6 w-6 text-teal-600" />
                    <div>
                      <h3 className="font-semibold text-lg">My Referral Code</h3>
                      {referralCode ? (
                        <div className="flex items-center space-x-2">
                          <span className="text-xl font-bold text-teal-600">{referralCode.code}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              navigator.clipboard.writeText(referralCode.code);
                              toast({
                                title: "Copied!",
                                description: "Referral code copied to clipboard",
                              });
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">Loading...</span>
                      )}
                    </div>
                  </div>
                  {referralCode && (
                    <div className="text-center">
                      <div className="text-sm text-gray-600">Total uses</div>
                      <div className="text-2xl font-bold text-teal-600">{referralCode.usageCount || 0}</div>
                    </div>
                  )}
                </div>
                {referralCode && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-sm text-gray-600">
                      Share your referral code with friends and earn rewards when they make their first purchase!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Member ID */}
            <div className="text-center">
              <p className="text-sm text-gray-600">Brand Member ID: {memberId}</p>
            </div>

            {/* Logout Button */}
            <div className="text-center pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  localStorage.removeItem("customer");
                  setLocation("/shop");
                }}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}