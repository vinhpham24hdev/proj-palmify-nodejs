import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, CreditCard, Truck, MapPin, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";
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

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const customer = JSON.parse(localStorage.getItem("customer") || "null");
  
  // Load applied promos from localStorage (synced from cart)
  const [appliedPromos, setAppliedPromos] = useState<Array<{id: string, name: string, discount: number, type: string}>>(() => {
    return JSON.parse(localStorage.getItem("appliedPromos") || "[]");
  });

  const [errors, setErrors] = useState<{[key: string]: string}>({});
  const [showErrors, setShowErrors] = useState(false);
  const [availableShippingMethods, setAvailableShippingMethods] = useState<ShippingMethod[]>([]);
  const [shippingCalculated, setShippingCalculated] = useState(false);
  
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
    email: customer?.email || "",
    saveAsDefault: false,
    paymentMethod: "card",
    emailNewsOffers: false,
    shippingMethod: "",
    selectedRegion: ""
  });

  // Get cart items
  const getGuestCart = () => {
    return JSON.parse(localStorage.getItem("guestCart") || "[]");
  };

  const { data: cartItems = [], isLoading: cartLoading } = useQuery<any[]>({
    queryKey: customer ? [`/api/shop/cart/${customer.id}`] : ["guest-cart"],
    queryFn: () => {
      if (customer) {
        return fetch(`/api/shop/cart/${customer.id}`).then(res => res.json());
      } else {
        return Promise.resolve(getGuestCart());
      }
    },
  });

  // Load markets (countries/regions) from admin configuration
  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
  });

  // Load market shipping methods
  const { data: marketMethods = [] } = useQuery<any[]>({
    queryKey: ["/api/market-shipping-methods"],
  });

  // Get customer details for pre-filling form
  const { data: customerDetails } = useQuery({
    queryKey: [`/api/customers/${customer?.id}`],
    enabled: !!customer?.id,
  });

  // Pre-populate form with customer data
  useEffect(() => {
    if (customerDetails) {
      setFormData(prev => ({
        ...prev,
        firstName: customerDetails.firstName || customerDetails.name?.split(' ')[0] || '',
        lastName: customerDetails.lastName || customerDetails.name?.split(' ').slice(1).join(' ') || '',
        address: customerDetails.address || '',
        city: customerDetails.city || '',
        state: customerDetails.state || '',
        zipCode: customerDetails.zipCode || '',
        phone: customerDetails.phone || '',
        email: customerDetails.email || prev.email,
      }));
    }
  }, [customerDetails]);

  // Convert applied promos to API format
  const promoCodesForAPI = appliedPromos.map(promo => ({
    code: promo.id,
    type: promo.type,
    discount: promo.discount
  }));

  // Use the order summary API with shipping calculation
  const { 
    data: orderSummary, 
    isLoading: isLoadingOrderSummary,
    refetch: refetchOrderSummary 
  } = useOrderSummary({
    customerId: customer?.id || "guest",
    country: getCountryCodeFromRegion(formData.selectedRegion),
    regionCode: formData.selectedRegion,
    shippingMethod: formData.shippingMethod,
    promoCodes: promoCodesForAPI,
    cartItems: !customer ? cartItems : undefined,
    enabled: cartItems.length > 0 && !!formData.selectedRegion
  });

  // Helper function to get country code from region name
  function getCountryCodeFromRegion(regionName: string): string {
    const regionToCountryMap: { [key: string]: string } = {
      'Hong Kong': 'HK',
      'Macau': 'MO',
      'United Kingdom': 'GB',
      'United States': 'US',
      'Australia': 'AU',
      'Canada': 'CA'
    };
    return regionToCountryMap[regionName] || 'HK';
  }

  // Load shipping methods when region is selected
  useEffect(() => {
    if (formData.selectedRegion && marketMethods.length > 0 && markets.length > 0) {
      const selectedMarket = markets.find(market => 
        market.name.toLowerCase() === formData.selectedRegion.toLowerCase()
      );
      
      if (selectedMarket) {
        const availableMethods = marketMethods.filter(method => 
          method.marketId === selectedMarket.id && method.isActive
        ).map(method => ({
          id: method.id.toString(),
          name: method.name,
          price: parseFloat(method.price?.toString() || '0'),
          estimatedDays: method.estimatedDeliveryDays ? `${method.estimatedDeliveryDays} business days` : 'Standard delivery',
          type: method.type || 'flat_rate',
          isActive: method.isActive,
          minAmount: method.minAmount
        }));

        setAvailableShippingMethods(availableMethods);
        setShippingCalculated(true);

        // Only auto-select if no shipping method is currently selected
        if (availableMethods.length > 0 && !formData.shippingMethod) {
          setFormData(prev => ({
            ...prev,
            shippingMethod: availableMethods[0].id
          }));
        }
      } else {
        setAvailableShippingMethods([]);
        setShippingCalculated(false);
        setFormData(prev => ({ ...prev, shippingMethod: "" }));
      }
    } else if (!formData.selectedRegion) {
      setAvailableShippingMethods([]);
      setShippingCalculated(false);
      setFormData(prev => ({ ...prev, shippingMethod: "" }));
    }
  }, [formData.selectedRegion, marketMethods.length, markets.length]);

  // Separate effect for auto-selecting free shipping when qualified
  useEffect(() => {
    if (orderSummary && availableShippingMethods.length > 0 && shippingCalculated) {
      const freeShippingMethod = availableShippingMethods.find(method => 
        method.type === 'free_shipping' && 
        orderSummary.breakdown && orderSummary.breakdown.subtotal >= (method.minAmount || 0)
      );
      
      // Only auto-select free shipping if currently no method selected or not free shipping
      if (freeShippingMethod && (!formData.shippingMethod || formData.shippingMethod !== freeShippingMethod.id)) {
        const currentMethod = availableShippingMethods.find(m => m.id === formData.shippingMethod);
        if (!currentMethod || currentMethod.type !== 'free_shipping') {
          setFormData(prev => ({
            ...prev,
            shippingMethod: freeShippingMethod.id
          }));
        }
      }
    }
  }, [orderSummary?.breakdown?.subtotal, availableShippingMethods, shippingCalculated]);

  const updateFormData = (field: keyof CheckoutFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: {[key: string]: string} = {};
    
    if (!formData.firstName.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName.trim()) newErrors.lastName = "Last name is required";
    if (!formData.email.trim()) newErrors.email = "Email is required";
    if (!formData.address.trim()) newErrors.address = "Address is required";
    if (!formData.city.trim()) newErrors.city = "City is required";
    if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
    if (!formData.selectedRegion) newErrors.selectedRegion = "Please select a region";
    if (!formData.shippingMethod) newErrors.shippingMethod = "Please select a shipping method";
    
    setErrors(newErrors);
    setShowErrors(Object.keys(newErrors).length > 0);
    
    return Object.keys(newErrors).length === 0;
  };

  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      const endpoint = customer ? "/api/orders" : "/api/shop/orders/guest";
      return apiRequest(endpoint, "POST", orderData);
    },
    onSuccess: (data) => {
      if (data?.orderId) {
        // Clear cart and promos
        if (customer) {
          queryClient.invalidateQueries({ queryKey: [`/api/shop/cart/${customer.id}`] });
        } else {
          localStorage.removeItem("guestCart");
        }
        localStorage.removeItem("appliedPromos");
        
        toast({
          title: "Order placed successfully!",
          description: `Order ${data.orderId} has been confirmed.`,
        });
        setLocation(`/shop/order-confirmation/${data.orderId}`);
      }
    },
    onError: (error: any) => {
      console.error("Order creation error:", error);
      toast({
        title: "Order failed",
        description: error.message || "Failed to place order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    if (!shippingCalculated || !formData.shippingMethod) {
      toast({
        title: "Shipping method required",
        description: "Please select a shipping method before placing your order.",
        variant: "destructive",
      });
      return;
    }

    const orderData = {
      customerInfo: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
      },
      shippingAddress: {
        address: formData.address,
        apartment: formData.apartment,
        city: formData.city,
        state: formData.state,
        country: getCountryCodeFromRegion(formData.selectedRegion),
        zipCode: formData.zipCode,
        region: formData.selectedRegion,
      },
      paymentMethod: formData.paymentMethod,
      shippingMethod: formData.shippingMethod,
      promoCodes: promoCodesForAPI,
      cartItems: !customer ? cartItems : undefined,
    };

    createOrderMutation.mutate(orderData);
  };

  if (cartLoading || !cartItems.length) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => setLocation("/shop/cart")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Button>
        </div>
        {cartLoading ? (
          <p>Loading...</p>
        ) : (
          <p>Your cart is empty. <a href="/shop" className="text-blue-600 hover:underline">Continue shopping</a></p>
        )}
      </div>
    );
  }

  const canPlaceOrder = validateForm() && shippingCalculated && formData.shippingMethod && !createOrderMutation.isPending;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" onClick={() => setLocation("/shop/cart")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Cart
        </Button>
        <h1 className="text-2xl font-bold">Checkout</h1>
      </div>

      {showErrors && Object.keys(errors).length > 0 && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg">
          <div className="flex items-center gap-2 text-red-800 dark:text-red-200 font-medium mb-2">
            <AlertCircle className="w-4 h-4" />
            Please fix the following errors:
          </div>
          <ul className="list-disc list-inside text-sm text-red-700 dark:text-red-300 space-y-1">
            {Object.entries(errors).map(([field, error]) => (
              <li key={field}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Checkout Form */}
        <div className="space-y-6">
          {/* Contact Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4">CONTACT</h2>
            <div className="space-y-4">
              <Input
                placeholder="Email"
                value={formData.email}
                onChange={(e) => updateFormData("email", e.target.value)}
                className={errors.email ? "border-red-500" : ""}
              />
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emailNewsOffers"
                  checked={formData.emailNewsOffers}
                  onCheckedChange={(checked) => updateFormData("emailNewsOffers", checked)}
                />
                <Label htmlFor="emailNewsOffers" className="text-sm">
                  Email me with news and offers
                </Label>
              </div>
            </div>
          </div>

          {/* Delivery Information */}
          <div>
            <h2 className="text-lg font-semibold mb-4">DELIVERY</h2>
            <div className="space-y-4">
              {/* Region Selection */}
              <div>
                <Label htmlFor="region">Country/Region *</Label>
                <Select
                  value={formData.selectedRegion}
                  onValueChange={(value) => updateFormData("selectedRegion", value)}
                >
                  <SelectTrigger className={errors.selectedRegion ? "border-red-500" : ""}>
                    <SelectValue placeholder="Select country/region" />
                  </SelectTrigger>
                  <SelectContent>
                    {markets.map((market) => (
                      <SelectItem key={market.id} value={market.name}>
                        {market.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="First name *"
                  value={formData.firstName}
                  onChange={(e) => updateFormData("firstName", e.target.value)}
                  className={errors.firstName ? "border-red-500" : ""}
                />
                <Input
                  placeholder="Last name *"
                  value={formData.lastName}
                  onChange={(e) => updateFormData("lastName", e.target.value)}
                  className={errors.lastName ? "border-red-500" : ""}
                />
              </div>

              <Input
                placeholder="Address *"
                value={formData.address}
                onChange={(e) => updateFormData("address", e.target.value)}
                className={errors.address ? "border-red-500" : ""}
              />
              <Input
                placeholder="Apartment, suite, etc. (optional)"
                value={formData.apartment}
                onChange={(e) => updateFormData("apartment", e.target.value)}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="City *"
                  value={formData.city}
                  onChange={(e) => updateFormData("city", e.target.value)}
                  className={errors.city ? "border-red-500" : ""}
                />
                <Input
                  placeholder={formData.selectedRegion === "Hong Kong" ? "Region" : "State/Province"}
                  value={formData.state}
                  onChange={(e) => updateFormData("state", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder={formData.selectedRegion === "Hong Kong" ? "District (optional)" : "Postal code"}
                  value={formData.zipCode}
                  onChange={(e) => updateFormData("zipCode", e.target.value)}
                />
                <Input
                  placeholder="Phone *"
                  value={formData.phone}
                  onChange={(e) => updateFormData("phone", e.target.value)}
                  className={errors.phone ? "border-red-500" : ""}
                />
              </div>
            </div>
          </div>

          {/* Shipping Methods */}
          {formData.selectedRegion && (
            <div>
              <h2 className="text-lg font-semibold mb-4">SHIPPING METHOD</h2>
              {shippingCalculated && availableShippingMethods.length > 0 ? (
                <RadioGroup
                  value={formData.shippingMethod}
                  onValueChange={(value) => updateFormData("shippingMethod", value)}
                  className="space-y-2"
                >
                  {availableShippingMethods.map((method) => {
                    const isQualified = method.type !== 'free_shipping' || 
                      (orderSummary && orderSummary.breakdown.subtotal >= (method.minAmount || 0));
                    
                    return (
                      <div
                        key={method.id}
                        className={`flex items-center space-x-3 p-3 border rounded-lg ${
                          !isQualified ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800'
                        } ${formData.shippingMethod === method.id ? 'border-blue-500 bg-blue-50 dark:bg-blue-950' : 'border-gray-200 dark:border-gray-700'}`}
                      >
                        <RadioGroupItem 
                          value={method.id} 
                          id={method.id}
                          disabled={!isQualified}
                        />
                        <div className="flex-1">
                          <div className="flex justify-between items-center">
                            <Label 
                              htmlFor={method.id} 
                              className={`font-medium ${!isQualified ? 'text-gray-400' : ''}`}
                            >
                              {method.name}
                            </Label>
                            <span className={`font-semibold ${!isQualified ? 'text-gray-400' : ''}`}>
                              {method.price === 0 ? 'Free' : `HK$${method.price.toFixed(2)}`}
                            </span>
                          </div>
                          <p className={`text-sm ${!isQualified ? 'text-gray-400' : 'text-gray-600 dark:text-gray-400'}`}>
                            {method.estimatedDays}
                            {method.type === 'free_shipping' && method.minAmount && !isQualified && (
                              <span className="text-red-500 ml-2">
                                (Minimum order: HK${method.minAmount})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </RadioGroup>
              ) : formData.selectedRegion ? (
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <Truck className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-gray-600 dark:text-gray-400">Loading shipping methods...</p>
                </div>
              ) : (
                <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-center">
                  <MapPin className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-gray-600 dark:text-gray-400">Please select a region to see shipping options</p>
                </div>
              )}
            </div>
          )}

          {/* Payment Method */}
          <div>
            <h2 className="text-lg font-semibold mb-4">PAYMENT</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <Button
                  type="button"
                  variant={formData.paymentMethod === "card" ? "default" : "outline"}
                  onClick={() => updateFormData("paymentMethod", "card")}
                  className="flex items-center justify-center gap-2 p-3"
                >
                  <CreditCard className="w-4 h-4" />
                  Credit Card
                </Button>
                <Button
                  type="button"
                  variant={formData.paymentMethod === "paypal" ? "default" : "outline"}
                  onClick={() => updateFormData("paymentMethod", "paypal")}
                  className="p-3"
                >
                  PayPal
                </Button>
                <Button
                  type="button"
                  variant={formData.paymentMethod === "klarna" ? "default" : "outline"}
                  onClick={() => updateFormData("paymentMethod", "klarna")}
                  className="p-3"
                >
                  Klarna
                </Button>
              </div>

              {formData.paymentMethod === "card" && (
                <div className="space-y-3 p-4 border rounded-lg">
                  <Input placeholder="Card number" />
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="MM / YY" />
                    <Input placeholder="Security code" />
                  </div>
                  <Input placeholder="Name on card" />
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>🔒 Secure SSL encrypted</span>
                    <div className="flex gap-1">
                      <span>💳</span>
                      <span>🏦</span>
                      <span>💳</span>
                    </div>
                  </div>
                </div>
              )}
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
                <p>Loading order summary...</p>
              ) : orderSummary && !orderSummary.isEmpty ? (
                <>
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {orderSummary.items?.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center">
                        <div className="flex-1">
                          <p className="font-medium">{item.product?.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Qty: {item.quantity}</p>
                        </div>
                        <p className="font-medium">{orderSummary.currency}{item.subtotal?.toFixed(2)}</p>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Price Breakdown */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Total Items Value</span>
                      <span>{orderSummary.display.totalItemsValue}</span>
                    </div>

                    {orderSummary.breakdown.totalDiscount > 0 && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-green-600 dark:text-green-400">
                          <span>Total Discount</span>
                          <span>-{orderSummary.display.totalDiscount}</span>
                        </div>
                        
                        {orderSummary.breakdown.promoDiscount > 0 && (
                          <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                            <span>• Coupon Discount</span>
                            <span>-{orderSummary.display.promoDiscount}</span>
                          </div>
                        )}
                        
                        {orderSummary.breakdown.salesDiscount > 0 && (
                          <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                            <span>• Sale</span>
                            <span>-{orderSummary.display.salesDiscount}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>{orderSummary.display.subtotal}</span>
                    </div>

                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>
                        {!shippingCalculated || !formData.shippingMethod ? (
                          <span className="text-gray-500 dark:text-gray-400">Calculated at next step</span>
                        ) : (
                          orderSummary.display.shippingCost
                        )}
                      </span>
                    </div>

                    {orderSummary.breakdown.taxAmount > 0 && (
                      <div className="flex justify-between">
                        <span>Tax</span>
                        <span>{orderSummary.display.taxAmount}</span>
                      </div>
                    )}
                  </div>

                  <Separator />

                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>
                      {!shippingCalculated || !formData.shippingMethod ? (
                        <span className="text-gray-500 dark:text-gray-400">-</span>
                      ) : (
                        orderSummary.display.finalTotal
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
                ) : !shippingCalculated || !formData.shippingMethod ? (
                  "Select Shipping Method"
                ) : (
                  `Place Order${orderSummary && !orderSummary.isEmpty && shippingCalculated ? ` • ${orderSummary.display.finalTotal}` : ''}`
                )}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}