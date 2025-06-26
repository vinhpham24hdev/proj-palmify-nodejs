import React, { useState, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, CreditCard, Shield, Lock, Search, ShoppingCart, LogOut } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useShopAuth } from "@/hooks/useShopAuth";
import { useOrderSummary } from "@/hooks/useOrderSummary";

interface CheckoutFormData {
  firstName: string;
  lastName: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  phone: string;
  email: string;
  saveAsDefault: boolean;
  paymentMethod: string;
  emailNewsOffers: boolean;
  shippingMethod: string;
  selectedRegion: string;
}

interface ShippingMethod {
  id: string;
  name: string;
  price: number;
  estimatedDays: string;
  type: string;
  isActive: boolean;
  minAmount?: number;
}

interface Market {
  id: number;
  name: string;
  countries: string[];
}

// Helper function to get country name from code
const getCountryName = (countryCode: string) => {
  const countryNames: { [key: string]: string } = {
    'HK': 'Hong Kong',
    'MO': 'Macau',
    'US': 'United States',
    'GB': 'United Kingdom',
    'CN': 'China',
    'JP': 'Japan',
    'TW': 'Taiwan',
  };
  return countryNames[countryCode] || countryCode;
};

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { customer, isAuthenticated, logout } = useShopAuth();
  const [guestCartItems, setGuestCartItems] = useState<any[]>([]);
  const [isLoadingGuest, setIsLoadingGuest] = useState(false);

  const [formData, setFormData] = useState<CheckoutFormData>({
    firstName: "",
    lastName: "",
    address: "",
    apartment: "",
    city: "",
    state: "",
    country: "",
    zipCode: "",
    phone: "",
    email: "",
    saveAsDefault: false,
    paymentMethod: "credit_card",
    emailNewsOffers: false,
    shippingMethod: "",
    selectedRegion: ""
  });

  // Auto-populate email for authenticated users
  useEffect(() => {
    if (isAuthenticated && customer?.email && !formData.email) {
      setFormData(prev => ({
        ...prev,
        email: customer.email
      }));
    }
  }, [isAuthenticated, customer?.email, formData.email]);

  // Fetch authenticated user cart items
  const { data: authCartItems = [], isLoading: authCartLoading } = useQuery({
    queryKey: ["/api/shop/cart", customer?.id],
    queryFn: () => fetch(`/api/shop/cart/${customer?.id}`).then(res => res.json()),
    enabled: !!customer?.id,
  });

  // Load guest cart from localStorage
  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoadingGuest(true);
      const loadGuestCart = async () => {
        try {
          const guestCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
          
          if (guestCart.length > 0) {
            // Fetch product details for guest cart items
            const productPromises = guestCart.map(async (item: any) => {
              const response = await fetch(`/api/shop/products/${item.productId}`);
              const product = await response.json();
              return {
                ...item,
                product
              };
            });
            
            const cartItemsWithProducts = await Promise.all(productPromises);
            setGuestCartItems(cartItemsWithProducts);
          }
        } catch (error) {
          console.error("Error loading guest cart:", error);
        } finally {
          setIsLoadingGuest(false);
        }
      };
      
      loadGuestCart();
    }
  }, [isAuthenticated]);

  // Determine which cart to use
  const cartItems = isAuthenticated ? authCartItems : guestCartItems;
  const cartLoading = isAuthenticated ? authCartLoading : isLoadingGuest;

  // Get selected region for order summary
  const [selectedRegion, setSelectedRegion] = useState(() => {
    return localStorage.getItem("selectedRegion") || "hong kong";
  });

  // Order summary with server-side calculations
  const { data: orderSummary, isLoading: isLoadingOrderSummary, refetch: refetchOrderSummary } = useOrderSummary({
    customerId: customer?.id || "guest",
    country: "HK",
    regionCode: selectedRegion,
    cartItems: !customer ? guestCartItems.map(item => ({ productId: item.productId, quantity: item.quantity })) : undefined
  });

  // Debug cart data
  useEffect(() => {
    console.log("=== CHECKOUT CART DEBUG ===");
    console.log("isAuthenticated:", isAuthenticated);
    console.log("customer:", customer);
    console.log("authCartItems:", authCartItems);
    console.log("guestCartItems:", guestCartItems);
    console.log("final cartItems:", cartItems);
    console.log("cartLoading:", cartLoading);
    console.log("========================");
  }, [isAuthenticated, customer, authCartItems, guestCartItems, cartItems, cartLoading]);

  // Fetch markets
  const { data: markets = [] } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Fetch market shipping methods
  const { data: marketMethods = [] } = useQuery({
    queryKey: ["/api/market-shipping-methods"],
  });

  // Calculate shipping methods directly
  const getAvailableShippingMethods = () => {
    if (!formData.selectedRegion || !marketMethods.length || !markets.length) {
      return [];
    }

    // Find market by country code (selectedRegion now contains country codes like "HK", "MO")
    const selectedMarket = markets.find((market: Market) => 
      market.countries.includes(formData.selectedRegion)
    );
    
    if (!selectedMarket) return [];

    const filteredMethods = marketMethods.filter((method: any) => 
      method.marketId === selectedMarket.id && method.isActive
    );

    return filteredMethods.map((method: any) => ({
      id: method.id.toString(),
      name: method.name,
      price: parseFloat(method.price?.toString() || '0'),
      estimatedDays: method.estimatedDeliveryDays ? `${method.estimatedDeliveryDays} business days` : 'Standard delivery',
      type: method.type || 'flat_rate',
      isActive: method.isActive,
      minAmount: method.minAmount
    }));
  };

  const calculatedShippingMethods = getAvailableShippingMethods();
  const isShippingCalculated = calculatedShippingMethods.length > 0;

  // Calculate totals directly from cart
  const subtotal = cartItems.reduce((total: number, item: any) => 
    total + (item.product?.price || 0) * item.quantity, 0
  );

  // Calculate shipping cost based on selected method
  const getShippingCost = () => {
    if (!formData.shippingMethod || !calculatedShippingMethods.length) return 0;
    const selectedMethod = calculatedShippingMethods.find(method => method.id === formData.shippingMethod);
    return selectedMethod ? selectedMethod.price : 0;
  };

  const shippingCost = getShippingCost();
  const total = subtotal + shippingCost;

  // Auto-select free shipping when qualified
  useEffect(() => {
    if (calculatedShippingMethods.length > 0 && !formData.shippingMethod) {
      const freeShipping = calculatedShippingMethods.find(method => 
        method.type === 'free_shipping' && subtotal >= (method.minAmount || 0)
      );
      
      if (freeShipping) {
        setFormData(prev => ({ ...prev, shippingMethod: freeShipping.id }));
      }
    }
  }, [calculatedShippingMethods, subtotal, formData.shippingMethod]);

  const updateFormData = useCallback((field: keyof CheckoutFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const endpoint = isAuthenticated ? "/api/shop/orders" : "/api/shop/orders/guest";
      return apiRequest(endpoint, "POST", orderData);
    },
    onSuccess: (data) => {
      // Handle different response formats for authenticated vs guest orders
      const orderId = data.orderId || data.order?.id;
      setLocation(`/shop/order-confirmation/${orderId}`);
    },
  });

  const validateForm = useCallback(() => {
    const requiredFields = ['firstName', 'lastName', 'address', 'city', 'selectedRegion', 'email'];
    return requiredFields.every(field => formData[field as keyof CheckoutFormData]);
  }, [formData]);

  const handleSubmit = useCallback(async () => {
    if (!validateForm() || !formData.shippingMethod) return;

    const shippingAddress = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      address: formData.address,
      apartment: formData.apartment,
      city: formData.city,
      state: formData.state,
      country: formData.selectedRegion, // Use selectedRegion as country code
      zipCode: formData.zipCode,
      phone: formData.phone,
      email: formData.email
    };

    const orderData = {
      cartItems: isAuthenticated ? undefined : cartItems,
      shippingAddress,
      billingAddress: shippingAddress, // Use same as shipping for now
      paymentMethod: formData.paymentMethod,
      shippingMethod: formData.shippingMethod,
      country: formData.selectedRegion,
      customerInfo: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        marketingConsent: formData.emailNewsOffers
      }
    };

    createOrderMutation.mutate(orderData);
  }, [formData, isAuthenticated, cartItems, createOrderMutation]);

  const formValid = validateForm();
  const hasShippingMethod = !!formData.shippingMethod;
  const notPending = !createOrderMutation.isPending;
  
  // Debug logging removed - issue identified
  
  const canPlaceOrder = formValid && isShippingCalculated && hasShippingMethod && notPending;

  if (cartLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p>Loading checkout...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">OLIVE YOUNG</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/shop/cart")}
                className="relative"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Cart
              </Button>
              
              {customer ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Welcome, {customer.name}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation("/shop/account")}
                  >
                    My Account
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={logout}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation("/shop/login")}
                  >
                    Login
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setLocation("/shop/register")}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => setLocation("/shop/cart")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Button>
          <h1 className="text-2xl font-bold">Checkout</h1>
        </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Checkout Form */}
        <div className="space-y-6">
          {/* Contact Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">CONTACT</h2>
            <div className="space-y-4">
              <Input
                placeholder="Email"
                value={formData.email}
                onChange={(e) => updateFormData("email", e.target.value)}
              />
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emailNewsOffers"
                  checked={formData.emailNewsOffers}
                  onCheckedChange={(checked) => updateFormData("emailNewsOffers", !!checked)}
                />
                <Label htmlFor="emailNewsOffers" className="text-sm">
                  Email me with news and offers
                </Label>
              </div>
            </div>
          </div>

          {/* Delivery Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">DELIVERY</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="First name"
                  value={formData.firstName}
                  onChange={(e) => updateFormData("firstName", e.target.value)}
                />
                <Input
                  placeholder="Last name"
                  value={formData.lastName}
                  onChange={(e) => updateFormData("lastName", e.target.value)}
                />
              </div>

              <Select onValueChange={(value) => updateFormData("selectedRegion", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Country/Region" />
                </SelectTrigger>
                <SelectContent>
                  {markets.flatMap((market: Market) => 
                    market.countries.map((country: string) => (
                      <SelectItem key={`${market.id}-${country}`} value={country}>
                        {getCountryName(country)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              <Input
                placeholder="Address"
                value={formData.address}
                onChange={(e) => updateFormData("address", e.target.value)}
              />

              <Input
                placeholder="Apartment, suite, etc. (optional)"
                value={formData.apartment}
                onChange={(e) => updateFormData("apartment", e.target.value)}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="City"
                  value={formData.city}
                  onChange={(e) => updateFormData("city", e.target.value)}
                />
                <Input
                  placeholder="Postal code"
                  value={formData.zipCode}
                  onChange={(e) => updateFormData("zipCode", e.target.value)}
                />
              </div>

              <Input
                placeholder="Phone"
                value={formData.phone}
                onChange={(e) => updateFormData("phone", e.target.value)}
              />
            </div>
          </div>

          {/* Shipping Methods */}
          {formData.selectedRegion && (
            <div>
              <h2 className="text-lg font-semibold mb-4">SHIPPING METHOD</h2>
              {isShippingCalculated && calculatedShippingMethods.length > 0 ? (
                <RadioGroup
                  value={formData.shippingMethod}
                  onValueChange={(value) => updateFormData("shippingMethod", value)}
                  className="space-y-2"
                >
                  {calculatedShippingMethods.map((method) => {
                    const isQualified = method.type !== 'free_shipping' || 
                      subtotal >= (method.minAmount || 0);
                    
                    return (
                      <div
                        key={method.id}
                        className={`flex items-center space-x-3 p-3 border rounded-lg ${
                          !isQualified ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <RadioGroupItem 
                          value={method.id} 
                          id={method.id}
                          disabled={!isQualified}
                        />
                        <Label
                          htmlFor={method.id}
                          className="flex-1 flex justify-between items-center cursor-pointer"
                        >
                          <div>
                            <span className="font-medium">{method.name}</span>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {method.estimatedDays}
                            </p>
                          </div>
                          <span className="font-medium">
                            {method.price === 0 ? 'Free' : `HK$${method.price.toFixed(2)}`}
                          </span>
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              ) : (
                <p className="text-gray-500">No shipping methods available for selected region</p>
              )}
            </div>
          )}

          {/* Payment Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">PAYMENT</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-2">
                  <CreditCard className="w-5 h-5" />
                  <span>Credit Card</span>
                </div>
                <div className="flex items-center space-x-2 text-gray-500">
                  <Shield className="w-4 h-4" />
                  <Lock className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoadingOrderSummary ? (
                <div className="space-y-3">
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                  <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
                </div>
              ) : orderSummary && !orderSummary.isEmpty && orderSummary.display ? (
                <>
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {cartItems.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <div className="flex-1">
                          <p className="font-medium">{item.product?.name || 'Product'}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-medium">{orderSummary.currency}{((item.product?.price || 0) * item.quantity).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Order Summary - Match Cart Format */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal ({orderSummary.itemCount} items)</span>
                      <span>{orderSummary.display.subtotal}</span>
                    </div>
                    
                    {/* Total Items Value */}
                    <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                      <span>Total Items Value</span>
                      <span>{orderSummary.display.totalItemsValue}</span>
                    </div>
                    
                    {/* Total Discount Section */}
                    {orderSummary.breakdown.totalDiscount > 0 && (
                      <>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300">
                            <span>Total Discount</span>
                            <span>{orderSummary.display.totalDiscount}</span>
                          </div>
                          
                          {orderSummary.breakdown.promoDiscount > 0 && (
                            <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                              <span>• Coupon Discount</span>
                              <span>{orderSummary.display.promoDiscount}</span>
                            </div>
                          )}
                          
                          {orderSummary.breakdown.productDiscount > 0 && (
                            <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                              <span>• Sale</span>
                              <span>{orderSummary.display.productDiscount}</span>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {!isShippingCalculated || !formData.shippingMethod ? (
                          <span className="text-gray-500 dark:text-gray-400">Calculated at next step</span>
                        ) : (
                          `${orderSummary.currency}${shippingCost.toFixed(2)}`
                        )}
                      </span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>
                      {!isShippingCalculated || !formData.shippingMethod ? (
                        <span className="text-gray-500 dark:text-gray-400">-</span>
                      ) : (
                        `${orderSummary.currency}${total.toFixed(2)}`
                      )}
                    </span>
                  </div>
                </>
              ) : cartItems && cartItems.length > 0 ? (
                <>
                  {/* Fallback for when order summary fails but cart has items */}
                  <div className="space-y-3">
                    {cartItems.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <div className="flex-1">
                          <p className="font-medium">{item.product?.name || 'Product'}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-medium">HK${((item.product?.price || 0) * item.quantity).toFixed(2)}</p>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>HK${subtotal.toFixed(2)}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {!isShippingCalculated || !formData.shippingMethod ? (
                          <span className="text-gray-500 dark:text-gray-400">Calculated at next step</span>
                        ) : (
                          `HK$${shippingCost.toFixed(2)}`
                        )}
                      </span>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>
                      {!isShippingCalculated || !formData.shippingMethod ? (
                        <span className="text-gray-500 dark:text-gray-400">-</span>
                      ) : (
                        `HK$${total.toFixed(2)}`
                      )}
                    </span>
                  </div>
                </>
              ) : (
                <p>No items in cart</p>
              )}

              <Button
                onClick={handleSubmit}
                disabled={!canPlaceOrder}
                className="w-full"
                size="lg"
              >
                {createOrderMutation.isPending ? (
                  "Placing Order..."
                ) : !isShippingCalculated || !formData.shippingMethod ? (
                  "Select Shipping Method"
                ) : (
                  `Place Order • HK$${total.toFixed(2)}`
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
}