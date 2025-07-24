import { useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Customer, Tag, MembershipLevel } from "@shared/schema";
import { ArrowLeft, Clock, Edit2, Calendar, Mail, Phone, MapPin, Tag as TagIcon, X, Plus, Crown, Gift, Share } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function CustomerDetail() {
  const [location, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const customerId = id; // Customer ID is a UUID string, not integer
  const [activeTab, setActiveTab] = useState("overview");
  const [commentText, setCommentText] = useState("");
  const [tagSearchQuery, setTagSearchQuery] = useState("");
  const [isTagDropdownOpen, setIsTagDropdownOpen] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get customer data
  const { data: customer, isLoading } = useQuery<Customer>({
    queryKey: [`/api/customers/${customerId}`],
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true,
  });

  // Get real customer order data from the API
  const { data: ordersResponse } = useQuery({
    queryKey: ["/api/orders"],
    staleTime: 0, // Always fetch fresh data
    refetchOnMount: true,
  });

  // Extract orders array from response - handle both array and object responses
  const orders = Array.isArray(ordersResponse) ? ordersResponse : (ordersResponse?.orders || []);

  // Get customer tags
  const { data: customerTags = [] } = useQuery<Tag[]>({
    queryKey: [`/api/customers/${customerId}/tags`],
  });

  // Get tag search results
  const { data: searchedTags = [] } = useQuery<Tag[]>({
    queryKey: [`/api/tags/search`, tagSearchQuery],
    enabled: tagSearchQuery.length > 0,
  });

  // Get membership levels
  const { data: membershipLevels = [] } = useQuery<MembershipLevel[]>({
    queryKey: ["/api/membership-levels"],
  });

  // Get customer reward points
  const { data: rewardPoints } = useQuery({
    queryKey: [`/api/customers/${customerId}/reward-points`],
    enabled: !!customerId,
  });

  // Get customer membership information
  const { data: customerMembership } = useQuery({
    queryKey: [`/api/customers/${customerId}/membership`],
    enabled: !!customerId,
  });

  // Get referral code data for this customer
  const { data: referralCodeData } = useQuery({
    queryKey: [`/api/customers/${customerId}/referral-code`],
    enabled: !!customerId,
  });

  // Get referrals made by this customer
  const { data: customerReferrals } = useQuery({
    queryKey: [`/api/customers/${customerId}/referrals`],
    enabled: !!customerId,
  });

  // Add tag mutation
  const addTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      await apiRequest(`/api/customers/${customerId}/tags`, "POST", { tagId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${customerId}/tags`] });
      setTagSearchQuery("");
      setIsTagDropdownOpen(false);
      toast({
        title: "Tag added",
        description: "Tag has been added to the customer.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add tag to customer.",
        variant: "destructive",
      });
    },
  });

  // Remove tag mutation
  const removeTagMutation = useMutation({
    mutationFn: async (tagId: number) => {
      await apiRequest(`/api/customers/${customerId}/tags/${tagId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/customers/${customerId}/tags`] });
      toast({
        title: "Tag removed",
        description: "Tag has been removed from the customer.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove tag from customer.",
        variant: "destructive",
      });
    },
  });

  // Create new tag mutation
  const createTagMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await apiRequest("/api/tags", "POST", { name });
      return response.json();
    },
    onSuccess: (newTag: Tag) => {
      queryClient.invalidateQueries({ queryKey: ["/api/tags"] });
      addTagMutation.mutate(newTag.id);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create new tag.",
        variant: "destructive",
      });
    },
  });

  const getCustomerOrderData = (customerId: string) => {
    // Filter orders for this specific customer
    const customerOrders = orders.filter((order: any) => order.customerId === customerId);
    
    const orderCount = customerOrders.length;
    const totalSpent = customerOrders.reduce((sum: number, order: any) => sum + (order.finalTotal || 0), 0);
    
    // Sort orders by creation date to get the most recent
    const sortedOrders = customerOrders.sort((a: any, b: any) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    const latestOrder = sortedOrders.length > 0 ? sortedOrders[0] : null;
    const earliestOrder = sortedOrders.length > 0 ? sortedOrders[sortedOrders.length - 1] : null;
    
    const firstOrderDate = earliestOrder ? new Date(earliestOrder.createdAt) : null;
    const lastOrderDate = latestOrder ? new Date(latestOrder.createdAt) : null;
    const lastOrderNumber = latestOrder ? latestOrder.orderNumber : null;
    const lastOrderId = latestOrder ? latestOrder.id : null;
    const lastOrderTotal = latestOrder ? latestOrder.finalTotal : 0;
    const lastOrderItem = latestOrder ? (latestOrder.items && latestOrder.items.length > 0 ? latestOrder.items[0].productName : 'Product') : null;
    const lastOrderItemImage = latestOrder ? (latestOrder.items && latestOrder.items.length > 0 ? 
      (latestOrder.items[0].product?.imageUrl || latestOrder.items[0].product?.imageGallery?.[0] || null) : null) : null;
    const lastOrderSource = 'Draft Orders';
    
    // Calculate minutes since customer creation
    const customerCreatedAt = customer?.createdAt ? new Date(customer.createdAt) : new Date();
    const now = new Date();
    const minutesSince = Math.floor((now.getTime() - customerCreatedAt.getTime()) / (1000 * 60));
    
    return {
      orderCount,
      totalSpent,
      lastOrderDate,
      firstOrderDate,
      lastOrderNumber,
      lastOrderId,
      lastOrderTotal,
      lastOrderItem,
      lastOrderItemImage,
      lastOrderItems: latestOrder?.items || [],
      lastOrderSource,
      customerSinceDate: customerCreatedAt,
      minutesSince,
      isSubscribed: false, // Would need marketing consent data
      emailSubscribed: false, // Would need marketing consent data
      smsSubscribed: false // Would need marketing consent data
    };
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => setLocation("/customers")} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500 dark:text-gray-400">Customer not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const orderData = customer ? getCustomerOrderData(customer.id) : {
    orderCount: 0,
    totalSpent: 0,
    lastOrderDate: new Date(),
    firstOrderDate: new Date(),
    customerSinceDate: new Date(),
    minutesSince: 0,
    isSubscribed: false,
    emailSubscribed: false,
    smsSubscribed: false
  };
  // Get initials for avatar
  let initials = "C";
  if (customer?.name) {
    const nameParts = customer.name.split(" ");
    if (nameParts.length > 0 && nameParts[0].length > 0) {
      initials = nameParts[0][0];
      if (nameParts.length > 1 && nameParts[1].length > 0) {
        initials += nameParts[1][0];
      }
    }
    initials = initials.toUpperCase();
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center mb-6">
        <Button variant="ghost" onClick={() => setLocation("/admin/customers")} className="mr-2">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-xl font-semibold">{customer?.name || "Customer"}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="col-span-3">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Amount spent</p>
                  <p className="text-2xl font-bold">HK${orderData.totalSpent.toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Orders</p>
                  <p className="text-2xl font-bold">{orderData.orderCount}</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-1">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Customer since</p>
                  <p className="text-2xl font-bold">
                    {customer?.createdAt 
                      ? new Date(customer.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })
                      : '—'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>

          <Card className="w-full mb-6">
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium">Last order placed</h3>
                  
                  {orderData.orderCount > 0 ? (
                    <div className="space-y-4">
                      {/* Order Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span 
                            className="text-lg font-medium text-blue-600 cursor-pointer hover:text-blue-800 hover:underline"
                            onClick={() => orderData.lastOrderId && setLocation(`/admin/orders/${orderData.lastOrderId}`)}
                          >
                            #{orderData.lastOrderNumber || 'N/A'}
                          </span>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Paid
                          </span>
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            Unfulfilled
                          </span>
                        </div>
                        <span className="text-lg font-semibold">
                          ${orderData.lastOrderTotal || '0.00'}
                        </span>
                      </div>

                      {/* Order Date */}
                      <p className="text-sm text-gray-500">
                        {orderData.lastOrderDate ? 
                          `${orderData.lastOrderDate.toLocaleDateString('en-US', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric' 
                          })} at ${orderData.lastOrderDate.toLocaleTimeString('en-US', {
                            hour: 'numeric',
                            minute: '2-digit',
                            hour12: true
                          })} from ${orderData.lastOrderSource || 'Online Store'}`
                          : 'No date available'
                        }
                      </p>

                      {/* Order Items */}
                      {orderData.lastOrderItems && orderData.lastOrderItems.length > 0 ? (
                        <div className="space-y-2">
                          {orderData.lastOrderItems.map((item: any, index: number) => {
                            const itemImage = item.product?.imageUrl || item.product?.imageGallery?.[0] || null;
                            const itemTotal = (item.unitPrice || 0) * (item.quantity || 1);
                            
                            return (
                              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                                <div className="flex items-center gap-3">
                                  <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded flex items-center justify-center overflow-hidden">
                                    {itemImage ? (
                                      <img 
                                        src={itemImage} 
                                        alt={item.productName || 'Product'}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.style.display = 'none';
                                          const parent = target.parentElement;
                                          if (parent) {
                                            parent.innerHTML = '<span class="text-gray-500 text-xs">IMG</span>';
                                          }
                                        }}
                                      />
                                    ) : (
                                      <span className="text-gray-500 text-xs">IMG</span>
                                    )}
                                  </div>
                                  <span className="font-medium">{item.productName || 'Product'}</span>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm">x {item.quantity || 1}</div>
                                  <div className="font-medium">HK${itemTotal.toFixed(2)}</div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                          <p className="text-sm text-gray-500">
                            Debug: Items length: {orderData.lastOrderItems?.length || 0}
                          </p>
                          <p className="text-sm text-gray-500">
                            {JSON.stringify(orderData.lastOrderItems)}
                          </p>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setLocation('/admin/orders')}
                        >
                          View all orders
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm"
                          className="bg-black text-white hover:bg-gray-800"
                        >
                          Create order
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        This customer hasn't placed any orders yet
                      </p>
                      <Button variant="outline" size="sm">
                        Create order
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

          <Card className="mb-6">
            <CardHeader>
              <h2 className="text-lg font-medium">Timeline</h2>
            </CardHeader>
            <CardContent>
              <div className="flex items-start space-x-4">
                <Avatar className="bg-primary/10 text-primary">
                  <AvatarFallback className="bg-green-100 text-green-800">{initials}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Textarea 
                    placeholder="Leave a comment..." 
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="resize-none mb-4"
                  />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                        <Clock className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                        <Mail className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
                        <Calendar className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button size="sm" disabled={!commentText.trim()}>Post</Button>
                  </div>
                </div>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400 text-center my-4">
                Only you and other staff can see comments
              </p>
              <Separator />
              <div className="mt-6">
                <h3 className="text-sm font-medium mb-4">Today</h3>
                <div className="relative pl-6 pb-6 border-l border-gray-200 dark:border-gray-700">
                  <div className="absolute left-0 top-0 -translate-x-1/2 w-2 h-2 rounded-full bg-gray-300 dark:bg-gray-600"></div>
                  <p className="text-sm">You created this customer.</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                    {customer?.createdAt 
                      ? new Date(customer.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })
                      : 'Unknown date'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-1">
          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Customer
                <Badge variant={customer?.isGuest ? "secondary" : "default"}>
                  {customer?.isGuest ? "Guest" : "Registered"}
                </Badge>
              </CardTitle>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setLocation(`/admin/customers/${customer?.id}/edit`)}
              >
                <Edit2 className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Contact information</h3>
                  {customer?.email ? (
                    <a href={`mailto:${customer.email}`} className="text-primary flex items-center hover:underline">
                      {customer.email}
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 ml-1">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    </a>
                  ) : (
                    <p className="text-sm">No email provided</p>
                  )}
                  {customer?.phone ? (
                    <a href={`tel:${customer.phone}`} className="text-primary hover:underline mt-2 block">
                      {customer.phone}
                    </a>
                  ) : (
                    <p className="text-sm mt-2">No phone number provided</p>
                  )}
                  <p className="text-sm mt-1">Will receive notifications in English</p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Default address</h3>
                  <p className="text-sm">{customer?.name || "Customer"}</p>
                  {customer?.address ? (
                    <p className="text-sm">{customer.address}</p>
                  ) : (
                    <p className="text-sm">No address provided</p>
                  )}
                  {(customer?.city || customer?.state) && (
                    <p className="text-sm">{customer?.city || ""} {customer?.state || ""}</p>
                  )}
                  {customer?.country && (
                    <p className="text-sm">{customer.country}</p>
                  )}
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Personal Information</h3>
                  <div className="space-y-2">
                    {customer?.gender && (
                      <div>
                        <span className="text-sm font-medium">Gender: </span>
                        <span className="text-sm capitalize">{customer.gender}</span>
                      </div>
                    )}
                    {(customer?.birthMonth || customer?.birthDay) && (
                      <div>
                        <span className="text-sm font-medium">Date of Birth: </span>
                        <span className="text-sm">
                          {customer?.birthMonth && customer?.birthDay 
                            ? `${new Date(2000, parseInt(customer.birthMonth) - 1).toLocaleString('default', { month: 'long' })} ${customer.birthDay}`
                            : 'Partially provided'
                          }
                        </span>
                      </div>
                    )}
                    {customer?.referrer && (
                      <div>
                        <span className="text-sm font-medium">Referrer: </span>
                        <span className="text-sm">{customer.referrer}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-sm font-medium">Marketing Communications: </span>
                      <span className={`text-sm font-medium ${customer?.marketingConsent ? 'text-green-600' : 'text-red-600'}`}>
                        {customer?.marketingConsent ? 'Subscribed' : 'Not Subscribed'}
                      </span>
                    </div>
                    {!customer?.gender && !customer?.birthMonth && !customer?.birthDay && !customer?.referrer && (
                      <p className="text-sm">No additional personal information provided</p>
                    )}
                  </div>
                </div>



                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Privacy & Consent</h3>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.termsAccepted ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Terms of Service: {customer?.termsAccepted ? 'Accepted' : 'Not Accepted'}
                      </Label>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.privacyPolicyAccepted ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Privacy Policy: {customer?.privacyPolicyAccepted ? 'Accepted' : 'Not Accepted'}
                      </Label>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.dataCollectionConsent ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Data Collection: {customer?.dataCollectionConsent ? 'Consented' : 'Not Consented'}
                      </Label>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Marketing Communications</h3>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.marketingConsent ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Marketing Consent: {customer?.marketingConsent ? 'Consented' : 'Not Consented'}
                      </Label>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.emailNotifications ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Email Notifications: {customer?.emailNotifications ? 'Enabled' : 'Disabled'}
                      </Label>
                    </div>
                    <div className="flex items-center">
                      <div className={`w-4 h-4 rounded-full mr-2 ${customer?.mobileAppPush ? 'bg-green-500' : 'bg-red-500'}`}></div>
                      <Label className="ml-2 text-sm">
                        Mobile Push Notifications: {customer?.mobileAppPush ? 'Enabled' : 'Disabled'}
                      </Label>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">Tax details</h3>
                  <p className="text-sm">Collect tax</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {!customer?.isGuest && (
            <Card className="mb-6">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Crown className="h-4 w-4" />
                  Membership Level
                </CardTitle>
                <Button variant="ghost" size="icon">
                  <Edit2 className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {customerMembership && customerMembership.membershipLevel ? (
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: customerMembership.membershipLevel.color + '20' }}
                      >
                        <Crown 
                          className="h-5 w-5" 
                          style={{ color: customerMembership.membershipLevel.color }}
                        />
                      </div>
                      <div>
                        <div className="font-medium">{customerMembership.membershipLevel.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {customerMembership.membershipLevel.discountPercentage}% discount on purchases
                        </div>
                      </div>
                    </div>
                    
                    {customerMembership.membershipLevel.description && (
                      <div>
                        <div className="text-sm text-muted-foreground">
                          {customerMembership.membershipLevel.description}
                        </div>
                      </div>
                    )}

                    {customerMembership.membershipLevel.benefits && customerMembership.membershipLevel.benefits.length > 0 && (
                      <div>
                        <div className="text-xs font-medium text-muted-foreground mb-2">Benefits:</div>
                        <ul className="text-sm space-y-1">
                          {customerMembership.membershipLevel.benefits.map((benefit, index) => (
                            <li key={index} className="flex items-center text-muted-foreground">
                              <div className="w-1 h-1 rounded-full bg-current mr-2"></div>
                              {benefit}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {customerMembership.cardImageUrl && (
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Membership Card:</div>
                        <img 
                          src={customerMembership.cardImageUrl} 
                          alt="Membership card" 
                          className="w-32 h-20 object-cover rounded border"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500">
                      <Crown className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-medium text-gray-500 dark:text-gray-400">No membership level</div>
                      <div className="text-sm text-muted-foreground">
                        Customer hasn't reached minimum spending threshold
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-4 w-4" />
                Reward Points
              </CardTitle>
            </CardHeader>
            <CardContent>
              {rewardPoints ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-2xl font-bold text-primary">
                        {rewardPoints.totalPoints || 0} points
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Total earned points
                      </div>
                    </div>
                  </div>

                  {rewardPoints.settings && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                      <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
                        Current Reward Program
                      </div>
                      <div className="space-y-1 text-xs text-blue-700 dark:text-blue-300">
                        <div>Earn Rate: {rewardPoints.settings.earnRate}</div>
                        <div>Redeem Rate: {rewardPoints.settings.redeemRate}</div>
                        <div>Minimum Redemption: {rewardPoints.settings.minimumRedemption} points</div>
                        <div>Points Expiry: {rewardPoints.settings.pointsExpiry}</div>
                      </div>
                    </div>
                  )}
                  
                  {rewardPoints.pointsExpiringSoon > 0 && (
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-800">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-amber-600" />
                        <div className="text-sm font-medium text-amber-800 dark:text-amber-200">
                          {rewardPoints.pointsExpiringSoon} points expiring soon
                        </div>
                      </div>
                      {rewardPoints.nextExpiryDate && (
                        <div className="text-xs text-amber-700 dark:text-amber-300 mt-1">
                          Next expiry: {new Date(rewardPoints.nextExpiryDate).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  )}

                  {rewardPoints.pointsHistory && rewardPoints.pointsHistory.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Recent Activity</div>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {rewardPoints.pointsHistory.slice(0, 5).map((activity: any, index: number) => (
                          <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <div className="flex-1">
                              <div className="text-sm font-medium">
                                +{activity.points} points
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {activity.description || `From order #${activity.earned_from_order_id}`}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(activity.earned_date).toLocaleDateString()}
                              </div>
                            </div>
                            {activity.expiry_date && (
                              <div className="text-xs text-muted-foreground">
                                Expires: {new Date(activity.expiry_date).toLocaleDateString()}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-500 dark:text-gray-400">No reward points</div>
                    <div className="text-sm text-muted-foreground">
                      Customer hasn't earned any points yet
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Share className="h-4 w-4" />
                Referral Code Usage
              </CardTitle>
            </CardHeader>
            <CardContent>
              {referralCodeData ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-lg font-semibold text-primary">
                        {referralCodeData.code}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Customer's referral code
                      </div>
                    </div>
                    <Badge variant={referralCodeData.isActive ? "default" : "secondary"}>
                      {referralCodeData.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <div className="mb-4">
                    <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                      <div className="text-2xl font-bold text-primary">
                        {referralCodeData.usageCount || 0}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Total uses
                      </div>
                    </div>
                  </div>

                  {customerReferrals && customerReferrals.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-sm font-medium">Recent Referrals</div>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {customerReferrals.slice(0, 5).map((referral: any, index: number) => (
                          <div key={index} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
                            <div className="flex-1">
                              <div className="text-sm font-medium">
                                Referral #{referral.id}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Status: {referral.status}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(referral.createdAt).toLocaleDateString()}
                              </div>
                            </div>
                            <Badge variant={referral.status === 'completed' ? 'default' : 'secondary'}>
                              {referral.status}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <div className="p-2 rounded-lg bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500">
                    <Share className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-500 dark:text-gray-400">No referral code</div>
                    <div className="text-sm text-muted-foreground">
                      Customer doesn't have a referral code yet
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Store credit</CardTitle>
              <Button variant="ghost" size="icon">
                <Edit2 className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm">No store credit</p>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <TagIcon className="h-4 w-4" />
                Tags
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Display existing tags */}
              {customerTags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {customerTags.map((tag) => (
                    <Badge 
                      key={tag.id} 
                      variant="secondary" 
                      className="flex items-center gap-1"
                      style={{ backgroundColor: tag.color || "#3B82F6", color: "white" }}
                    >
                      {tag.name}
                      <X 
                        className="h-3 w-3 cursor-pointer hover:text-red-200" 
                        onClick={() => removeTagMutation.mutate(tag.id)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
              
              {/* Tag search and create */}
              <Popover open={isTagDropdownOpen} onOpenChange={setIsTagDropdownOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start">
                    <Plus className="h-4 w-4 mr-2" />
                    Search or create tags
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-0">
                  <Command>
                    <CommandInput 
                      placeholder="Search or create tags..." 
                      value={tagSearchQuery}
                      onValueChange={setTagSearchQuery}
                    />
                    <CommandList>
                      {tagSearchQuery.length > 0 && (
                        <CommandEmpty>
                          <Button 
                            variant="ghost" 
                            className="w-full justify-start"
                            onClick={() => createTagMutation.mutate(tagSearchQuery)}
                            disabled={createTagMutation.isPending}
                          >
                            <Plus className="h-4 w-4 mr-2" />
                            Create "{tagSearchQuery}"
                          </Button>
                        </CommandEmpty>
                      )}
                      <CommandGroup>
                        {searchedTags
                          .filter(tag => !customerTags.some(ct => ct.id === tag.id))
                          .map((tag) => (
                            <CommandItem
                              key={tag.id}
                              onSelect={() => addTagMutation.mutate(tag.id)}
                            >
                              <Badge 
                                variant="outline" 
                                className="mr-2"
                                style={{ borderColor: tag.color || "#3B82F6", color: tag.color || "#3B82F6" }}
                              >
                                {tag.name}
                              </Badge>
                              Add to customer
                            </CommandItem>
                          ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              
              {customerTags.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400">No tags assigned</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Notes</CardTitle>
              <Button variant="ghost" size="icon">
                <Edit2 className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <p className="text-sm">No notes</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}