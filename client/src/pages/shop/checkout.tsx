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
import { ArrowLeft, CreditCard, Truck, MapPin } from "lucide-react";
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
  
  const [formData, setFormData] = useState<CheckoutFormData>({
    firstName: "",
    lastName: "",
    address: "",
    apartment: "",
    city: "",
    state: "",
    country: "HK",
    zipCode: "",
    phone: "",
    email: customer?.email || "",
    saveAsDefault: false,
    paymentMethod: "card",
    emailNewsOffers: false,
    shippingMethod: "free" // Default to free shipping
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

  // Get products for cart items
  const { data: products = [] } = useQuery<any[]>({
    queryKey: ["/api/shop/products"],
    enabled: cartItems.length > 0,
  });

  // Use markets-based shipping instead of zones
  const { data: markets = [] } = useQuery({
    queryKey: ["/api/markets"],
  });

  const { data: marketMethods = [] } = useQuery({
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
        firstName: customerDetails.name?.split(' ')[0] || '',
        lastName: customerDetails.name?.split(' ').slice(1).join(' ') || '',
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

  // Use the new order summary API - authenticated vs guest mode
  const { 
    data: orderSummary, 
    isLoading: isLoadingOrderSummary,
    refetch: refetchOrderSummary 
  } = useOrderSummary({
    customerId: customer?.id || "guest",
    country: formData.country,
    shippingMethod: formData.shippingMethod,
    promoCodes: promoCodesForAPI,
    cartItems: !customer ? cartItems : undefined, // Only pass cart items for guest users
    enabled: cartItems.length > 0
  });

  // Auto-adjust shipping method when order doesn't qualify for free shipping
  useEffect(() => {
    if (orderSummary && orderSummary.shipping?.availableMethods) {
      const currentMethodId = formData.shippingMethod;
      const currentMethod = orderSummary.shipping.availableMethods.find((m: any) => m.id.toString() === currentMethodId);
      
      // If current method is free shipping but order doesn't qualify, switch to first non-free method
      if (currentMethod && currentMethod.type === 'free_shipping' && !orderSummary.shipping.qualifiesForFreeShipping) {
        const firstNonFreeMethod = orderSummary.shipping.availableMethods.find((m: any) => m.type !== 'free_shipping');
        if (firstNonFreeMethod) {
          setFormData(prev => ({
            ...prev,
            shippingMethod: firstNonFreeMethod.id.toString()
          }));
        }
      }
    }
  }, [orderSummary, formData.shippingMethod]);

  // Legacy functions for backward compatibility
  const calculateTotalItems = () => {
    return cartItems.reduce((total: number, item: any) => total + item.quantity, 0);
  };

  const validateForm = () => {
    const newErrors: {[key: string]: string} = {};
    
    console.log("Validating form with data:", formData);
    
    if (!formData.email?.trim()) newErrors.email = "Email is required";
    if (!formData.firstName?.trim()) newErrors.firstName = "First name is required";
    if (!formData.lastName?.trim()) newErrors.lastName = "Last name is required";
    if (!formData.address?.trim()) newErrors.address = "Address is required";
    if (!formData.phone?.trim()) newErrors.phone = "Phone number is required";
    if (!formData.country?.trim()) newErrors.country = "Country is required";
    
    // Country-specific validation
    if (formData.country === "HK") {
      // For Hong Kong, validate state (region) instead of city
      if (!formData.state?.trim()) {
        newErrors.state = "Region is required";
      }
    } else {
      // For other countries, validate city
      if (!formData.city?.trim()) {
        newErrors.city = "City is required";
      }
    }
    
    // Postal code is now optional for all countries
    
    console.log("Validation errors found:", newErrors);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (field: keyof CheckoutFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Refresh order summary when shipping/country changes
    if (field === 'country' || field === 'shippingMethod') {
      refetchOrderSummary();
    }
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ""
      }));
    }
  };

  // Place order mutation
  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!customer) {
        // Guest user - use the dedicated guest order API
        const guestCartItems = cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        }));

        const guestOrderData = {
          cartItems: guestCartItems,
          shippingAddress: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            address: formData.address,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            country: formData.country,
            zipCode: formData.zipCode,
            phone: formData.phone,
            email: formData.email
          },
          billingAddress: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            address: formData.address,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            country: formData.country,
            zipCode: formData.zipCode,
            phone: formData.phone,
            email: formData.email
          },
          paymentMethod: formData.paymentMethod,
          country: formData.country,
          shippingMethod: formData.shippingMethod,
          promoCodes: appliedPromos || [],
          customerInfo: {
            marketingConsent: formData.emailNewsOffers,
            emailNotifications: formData.emailNewsOffers
          }
        };

        const response = await apiRequest("/api/shop/orders/guest", "POST", guestOrderData);
        return response.order;
      } else {
        // Authenticated user - use existing order creation flow
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        const orderData = {
          customerId: customer.id,
          orderNumber,
          status: "paid",
          fulfillmentStatus: "unfulfilled",
          subtotalAmount: orderSummary?.breakdown.subtotal || 0,
          discountAmount: orderSummary?.breakdown.totalDiscount || 0,
          shippingAmount: orderSummary?.breakdown.shippingCost || 0,
          taxAmount: orderSummary?.breakdown.taxAmount || 0,
          totalAmount: orderSummary?.breakdown.finalTotal || 0,
          shippingMethodId: 1,
          paymentMethodId: 1,
          shippingAddress: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            address: formData.address,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            country: formData.country,
            zipCode: formData.zipCode,
            phone: formData.phone,
            email: formData.email
          },
          billingAddress: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            address: formData.address,
            apartment: formData.apartment,
            city: formData.city,
            state: formData.state,
            country: formData.country,
            zipCode: formData.zipCode,
            phone: formData.phone,
            email: formData.email
          }
        };

        const response = await apiRequest("/api/orders", "POST", orderData);

        // Create order items
        const order = response;
        const itemsToCreate = orderSummary?.items || cartItems;
        for (const item of itemsToCreate) {
          await apiRequest(`/api/orders/${order.id}/items`, "POST", {
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: item.product?.price || 0,
            totalPrice: (item.product?.price || 0) * item.quantity,
            fulfillmentStatus: "pending"
          });
        }

        return order;
      }
    },
    onSuccess: (order) => {
      // Clear cart and redirect to success page
      if (customer) {
        queryClient.invalidateQueries({ queryKey: [`/api/shop/cart/${customer.id}`] });
      } else {
        localStorage.removeItem("guestCart");
      }
      localStorage.removeItem("appliedPromos");
      
      toast({
        title: "Order Placed Successfully!",
        description: `Your order #${order.id} has been confirmed.`,
      });
      
      setLocation(`/shop/orders/${order.id}`);
    },
    onError: (error: any) => {
      toast({
        title: "Order Failed",
        description: error.message || "There was an error placing your order. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    console.log("Form submission started with data:", formData);
    
    if (!validateForm()) {
      setShowErrors(true);
      const missingFields = Object.keys(errors).map(field => {
        const fieldNames: {[key: string]: string} = {
          'email': 'Email',
          'firstName': 'First name',
          'lastName': 'Last name',
          'address': 'Address',
          'city': 'City',
          'phone': 'Phone',
          'country': 'Country',
          'state': 'Region'
        };
        return fieldNames[field] || field;
      });
      
      toast({
        title: "Missing information",
        description: `Please fill in: ${missingFields.join(', ')}`,
        variant: "destructive",
      });
      return;
    }

    if (cartItems.length === 0) {
      toast({
        title: "Empty Cart",
        description: "Your cart is empty. Please add items before checkout.",
        variant: "destructive",
      });
      return;
    }

    placeOrderMutation.mutate();
  };

  if (cartLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Your cart is empty</h1>
            <p className="text-gray-600 dark:text-gray-300 mb-8">Add some items to your cart before checkout.</p>
            <Button onClick={() => setLocation("/shop")}>
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center mb-8">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/shop/cart")}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Cart
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Checkout</h1>
        </div>

        <form onSubmit={handleSubmit}>

          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Checkout Form */}
            <div className="lg:col-span-2 space-y-8">
              {/* Contact Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold tracking-wide">CONTACT</h2>
                  {!customer && (
                    <button
                      type="button"
                      onClick={() => setLocation("/shop/login")}
                      className="text-sm text-gray-600 hover:text-gray-900 underline"
                    >
                      Log in
                    </button>
                  )}
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <Input
                      placeholder="Email"
                      value={formData.email}
                      onChange={(e) => handleInputChange("email", e.target.value)}
                      required
                      className={`h-12 ${errors.email && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                    />
                    {errors.email && showErrors && (
                      <div className="text-red-500 text-sm mt-1">Enter an email</div>
                    )}
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="emailNewsOffers"
                      checked={formData.emailNewsOffers}
                      onCheckedChange={(checked) => handleInputChange("emailNewsOffers", checked)}
                    />
                    <Label htmlFor="emailNewsOffers" className="text-sm">
                      Email me with news and offers
                    </Label>
                  </div>
                </div>
              </div>

              {/* Delivery Section */}
              <div className="space-y-4">
                <h2 className="text-xl font-semibold tracking-wide">DELIVERY</h2>
                
                <div className="space-y-4">
                  {/* Country/Region Selection */}
                  <div>
                    <Select value={formData.country} onValueChange={(value) => handleInputChange("country", value)}>
                      <SelectTrigger className={`h-12 ${errors.country && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}>
                        <div className="flex flex-col items-start">
                          <span className="text-xs text-gray-500">Country/Region</span>
                          <SelectValue placeholder="Netherlands" />
                        </div>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="HK">Hong Kong</SelectItem>
                        <SelectItem value="GB">United Kingdom</SelectItem>
                        <SelectItem value="US">United States</SelectItem>
                        <SelectItem value="AU">Australia</SelectItem>
                        <SelectItem value="NL">Netherlands</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Name Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        First name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        placeholder="First name"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange("firstName", e.target.value)}
                        required
                        className={`h-12 ${errors.firstName && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                      />
                      {errors.firstName && showErrors && (
                        <div className="text-red-500 text-sm mt-1">Enter a first name</div>
                      )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Last name <span className="text-red-500">*</span>
                      </label>
                      <Input
                        placeholder="Last name"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange("lastName", e.target.value)}
                        required
                        className={`h-12 ${errors.lastName && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                      />
                      {errors.lastName && showErrors && (
                        <div className="text-red-500 text-sm mt-1">Enter a last name</div>
                      )}
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Input
                        placeholder="Address"
                        value={formData.address}
                        onChange={(e) => handleInputChange("address", e.target.value)}
                        required
                        className={`h-12 pr-10 ${errors.address && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                      </button>
                    </div>
                    {errors.address && showErrors && (
                      <div className="text-red-500 text-sm mt-1">Enter an address</div>
                    )}
                  </div>

                  {/* Address Line 2 */}
                  <Input
                    placeholder="Address line 2 (optional)"
                    value={formData.apartment}
                    onChange={(e) => handleInputChange("apartment", e.target.value)}
                    className="h-12 border-gray-300"
                  />

                  {/* Postal Code and City - Dynamic labels based on country */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input
                      placeholder={formData.country === "HK" ? "City (optional)" : "Postal code (optional)"}
                      value={formData.zipCode}
                      onChange={(e) => handleInputChange("zipCode", e.target.value)}
                      className="h-12 border-gray-300"
                    />
                    <div>
                      {formData.country === "HK" ? (
                        <Select value={formData.state} onValueChange={(value) => handleInputChange("state", value)}>
                          <SelectTrigger className={`h-12 ${errors.state && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}>
                            <SelectValue placeholder="Region" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Hong Kong Island">Hong Kong Island</SelectItem>
                            <SelectItem value="Kowloon">Kowloon</SelectItem>
                            <SelectItem value="New Territories">New Territories</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <Input
                          placeholder="City"
                          value={formData.city}
                          onChange={(e) => handleInputChange("city", e.target.value)}
                          required
                          className={`h-12 ${errors.city && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                        />
                      )}
                      {((formData.country === 'HK' && errors.state) || (formData.country !== 'HK' && errors.city)) && showErrors && (
                        <div className="text-red-500 text-sm mt-1">
                          {formData.country === 'HK' ? 'Select a region' : 'Enter a city'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Input
                        placeholder="Phone"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        required
                        className={`h-12 pr-10 ${errors.phone && showErrors ? 'border-red-500 focus:border-red-500' : 'border-gray-300'}`}
                      />
                      <button
                        type="button"
                        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="12" r="10"/>
                          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                          <path d="M12 17h.01"/>
                        </svg>
                      </button>
                    </div>
                    {errors.phone && showErrors && (
                      <div className="text-red-500 text-sm mt-1">Enter a phone number</div>
                    )}
                  </div>

                  {/* Save Information Checkbox */}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="saveAsDefault"
                      checked={formData.saveAsDefault}
                      onCheckedChange={(checked) => handleInputChange("saveAsDefault", checked)}
                    />
                    <Label htmlFor="saveAsDefault" className="text-sm">
                      Save this information for next time
                    </Label>
                  </div>
                </div>
              </div>

              {/* Shipping Method Section */}
              <div className="space-y-4">
                <h2 className="text-xl font-semibold tracking-wide">SHIPPING METHOD</h2>
                <p className="text-sm text-gray-600">
                  Enter your shipping address to view available shipping methods.
                </p>
                
                {/* Shipping methods will be dynamically populated based on address */}
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-100">
                  <div className="text-sm text-gray-700">
                    {(() => {
                      // For Hong Kong: show shipping methods only after region is selected
                      if (formData.country === "HK") {
                        if (formData.state) {
                          // Use actual shipping methods from admin configuration
                          const availableMethods = orderSummary?.shipping?.availableMethods || [];
                          
                          // Debug logging for shipping methods
                          console.log("=== CHECKOUT SHIPPING DEBUG ===");
                          console.log("Available methods:", availableMethods);
                          console.log("Qualifies for free shipping:", orderSummary?.shipping?.qualifiesForFreeShipping);
                          console.log("Free shipping threshold:", orderSummary?.shipping?.freeShippingThreshold);
                          console.log("Order total:", orderSummary?.breakdown?.finalTotal);
                          console.log("===============================");
                          
                          if (availableMethods.length === 0) {
                            return "No shipping methods configured for this region.";
                          }
                          
                          return (
                            <div className="space-y-2">
                              {availableMethods
                                .map((method) => {
                                const methodId = method.id.toString();
                                const isSelected = formData.shippingMethod === methodId;
                                const isFreeShipping = method.type === 'free_shipping';
                                const qualifiesForFreeShipping = orderSummary?.shipping?.qualifiesForFreeShipping;
                                const isDisabled = isFreeShipping && !qualifiesForFreeShipping;
                                
                                let displayPrice = method.price === 0 ? "Free" : `HK$${method.price.toFixed(2)}`;
                                let subtitle = method.estimatedDays;
                                
                                // Add qualification message for free shipping
                                if (isFreeShipping && !qualifiesForFreeShipping) {
                                  const amountNeeded = orderSummary?.shipping?.amountForFreeShipping;
                                  subtitle = `Qualify with ${amountNeeded} more`;
                                }
                                
                                return (
                                  <label 
                                    key={methodId}
                                    className={`flex justify-between items-center p-3 border-2 rounded transition-colors ${
                                      isDisabled
                                        ? "border-gray-200 bg-gray-50 cursor-not-allowed opacity-60"
                                        : isSelected 
                                        ? "border-black bg-gray-50 cursor-pointer" 
                                        : "border-gray-200 bg-white hover:border-gray-300 cursor-pointer"
                                    }`}
                                  >
                                    <div className="flex items-center space-x-3">
                                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                        isDisabled
                                          ? "border-gray-300"
                                          : isSelected 
                                          ? "border-black bg-black" 
                                          : "border-gray-300"
                                      }`}>
                                        {isSelected && !isDisabled && (
                                          <div className="w-2 h-2 rounded-full bg-white"></div>
                                        )}
                                      </div>
                                      <div>
                                        <p className={`font-medium ${isDisabled ? 'text-gray-500' : ''}`}>
                                          {method.name}
                                        </p>
                                        <p className="text-xs text-gray-500">{subtitle}</p>
                                      </div>
                                    </div>
                                    <p className={`font-medium ${isDisabled ? 'text-gray-500' : ''}`}>
                                      {displayPrice}
                                    </p>
                                    <input
                                      type="radio"
                                      name="shippingMethod"
                                      value={methodId}
                                      checked={isSelected}
                                      disabled={isDisabled}
                                      onChange={(e) => handleInputChange("shippingMethod", e.target.value)}
                                      className="sr-only"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          );
                        } else {
                          return "Please select your region to see available shipping methods.";
                        }
                      }
                      
                      // For other countries: show shipping methods after country is selected
                      if (formData.country && formData.country !== "HK") {
                        return (
                          <div className="space-y-2">
                            <div className="flex justify-between items-center p-3 border border-gray-200 rounded bg-white">
                              <div>
                                <p className="font-medium">Standard Shipping</p>
                                <p className="text-xs text-gray-500">5-7 business days</p>
                              </div>
                              <p className="font-medium">{orderSummary?.display.shippingCost || 'HK$0.00'}</p>
                            </div>
                          </div>
                        );
                      }
                      
                      // Default message when no country is selected
                      return "Please select your country/region to see available shipping methods.";
                    })()}
                  </div>
                </div>
              </div>

              {/* Payment Section */}
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold tracking-wide mb-2">PAYMENT</h2>
                  <p className="text-sm text-gray-600 mb-6">
                    All transactions are secure and encrypted. Please note once payment is made we are unable to make changes or additions to your order.
                  </p>
                </div>

                <div className="border border-gray-300 rounded-lg">
                  {/* Credit Card Option */}
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 rounded-full bg-black flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full bg-white"></div>
                        </div>
                        <span className="font-medium">Credit card</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <img src="https://js.stripe.com/v3/fingerprinted/img/visa-365725566f9578a9589553aa9296ea55.svg" alt="Visa" className="h-6" />
                        <img src="https://js.stripe.com/v3/fingerprinted/img/mastercard-4d8844094130711885b5e41b28c9848f.svg" alt="Mastercard" className="h-6" />
                        <img src="https://js.stripe.com/v3/fingerprinted/img/amex-a49b82f46c5cd6a96a6e418a6ca1717c.svg" alt="Amex" className="h-6" />
                        <span className="text-gray-500 text-sm">+4</span>
                      </div>
                    </div>
                  </div>

                  {/* Credit Card Form */}
                  <div className="p-4 space-y-4 bg-gray-50">
                    {/* Card Number */}
                    <div className="relative">
                      <Input
                        placeholder="Card number"
                        className="h-12 border-gray-300 pr-10"
                      />
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                        </svg>
                      </div>
                    </div>

                    {/* Expiry and Security Code */}
                    <div className="grid grid-cols-2 gap-4">
                      <Input
                        placeholder="Expiration date (MM / YY)"
                        className="h-12 border-gray-300"
                      />
                      <div className="relative">
                        <Input
                          placeholder="Security code"
                          className="h-12 border-gray-300 pr-10"
                        />
                        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <circle cx="12" cy="12" r="10"/>
                            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                            <path d="M12 17h.01"/>
                          </svg>
                        </div>
                      </div>
                    </div>

                    {/* Name on Card */}
                    <Input
                      placeholder="Name on card"
                      className="h-12 border-gray-300"
                    />

                    {/* Use Shipping Address Checkbox */}
                    <div className="flex items-center space-x-2">
                      <div className="w-4 h-4 bg-black rounded-sm flex items-center justify-center">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <polyline points="20,6 9,17 4,12"/>
                        </svg>
                      </div>
                      <span className="text-sm">Use shipping address as billing address</span>
                    </div>
                  </div>

                  {/* PayPal Option */}
                  <div className="p-4 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 rounded-full border border-gray-300"></div>
                        <span className="font-medium">PayPal</span>
                      </div>
                      <img src="https://www.paypalobjects.com/webstatic/mktg/Logo/pp-logo-100px.png" alt="PayPal" className="h-6" />
                    </div>
                  </div>

                  {/* Klarna Option */}
                  <div className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 rounded-full border border-gray-300"></div>
                        <span className="font-medium">Klarna - Flexible payments</span>
                      </div>
                      <div className="bg-pink-200 text-pink-800 px-2 py-1 rounded text-sm font-medium">
                        Klarna
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Order Summary */}
            <div className="lg:col-span-1">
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
                  ) : orderSummary ? (
                    <>
                      {/* Cart Items */}
                      <div className="space-y-3">
                        {orderSummary.items.map((item, index) => (
                          <div key={index} className="flex justify-between items-start">
                            <div className="flex space-x-3">
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <span className="text-xs font-medium">{item.quantity}</span>
                              </div>
                              <div className="flex-1">
                                <h3 className="text-sm font-medium text-gray-900 dark:text-white">
                                  {item.product?.name || 'Product'}
                                </h3>
                              </div>
                            </div>
                            <span className="text-sm font-medium">
                              {orderSummary.currency}{item.subtotal.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <Separator />

                      {/* Order Totals */}
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Total Items Value</span>
                          <span>{orderSummary.display.totalItemsValue}</span>
                        </div>
                        
                        {orderSummary.breakdown.totalDiscount > 0 && (
                          <div className="flex justify-between text-green-600 dark:text-green-400">
                            <span>Total Discount</span>
                            <span>{orderSummary.display.totalDiscount}</span>
                          </div>
                        )}
                        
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
                        
                        <div className="flex justify-between font-medium">
                          <span>Subtotal</span>
                          <span>{orderSummary.display.subtotal}</span>
                        </div>
                        
                        <div className="flex justify-between">
                          <span>Shipping</span>
                          <span>{orderSummary.display.shippingCost}</span>
                        </div>
                        
                        <Separator />
                        
                        <div className="flex justify-between text-lg font-semibold">
                          <span>Total</span>
                          <span>{orderSummary.display.finalTotal}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Subtotal (0 items)</span>
                        <span>HK$0.00</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Shipping</span>
                        <span>Free</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-lg font-semibold">
                        <span>Total</span>
                        <span>HK$0.00</span>
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={placeOrderMutation.isPending}
                  >
                    {placeOrderMutation.isPending ? "Processing..." : "Place Order"}
                  </Button>

                  <p className="text-xs text-gray-500 text-center">
                    By placing this order, you agree to our terms and conditions
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}