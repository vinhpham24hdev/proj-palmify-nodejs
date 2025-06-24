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
    paymentMethod: "card"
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

  // Get shipping zones with their regions and methods for shipping calculation
  const { data: shippingZones = [] } = useQuery<any[]>({
    queryKey: ["/api/shipping-zones"],
  });

  const { data: shippingData = [] } = useQuery({
    queryKey: ["/api/shipping-zones", "with-details"],
    queryFn: async () => {
      const zones = await fetch("/api/shipping-zones").then(r => r.json());
      const zonesWithDetails = await Promise.all(
        zones.map(async (zone: any) => {
          const [regions, methods] = await Promise.all([
            fetch(`/api/shipping-zones/${zone.id}/regions`).then(r => r.json()),
            fetch(`/api/shipping-zones/${zone.id}/methods`).then(r => r.json())
          ]);
          return { ...zone, regions, methods };
        })
      );
      return zonesWithDetails;
    },
    enabled: shippingZones.length > 0,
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

  // Calculate order summary
  const getCartItemsWithProducts = () => {
    if (!customer) {
      // Guest cart
      const guestCart = cartItems;
      return guestCart.map((cartItem: any) => {
        const productList = Array.isArray(products) ? products : [];
        const product = productList.find((p: any) => p.id === cartItem.productId);
        return {
          ...cartItem,
          product,
          subtotal: product ? (product.comparePrice && product.comparePrice > product.price ? product.price : product.price) * cartItem.quantity : 0
        };
      });
    } else {
      // Authenticated user cart
      return cartItems.map((cartItem: any) => {
        const productList = Array.isArray(products) ? products : [];
        const product = productList.find((p: any) => p.id === cartItem.productId);
        return {
          ...cartItem,
          product,
          subtotal: product ? (product.comparePrice && product.comparePrice > product.price ? product.price : product.price) * cartItem.quantity : 0
        };
      });
    }
  };

  const cartItemsWithProducts = getCartItemsWithProducts();
  const subtotal = cartItemsWithProducts.reduce((sum, item) => sum + item.subtotal, 0);
  const shipping = 0; // Free shipping
  
  // Calculate totals and discounts (matching cart page)
  const calculateTotal = () => {
    return cartItemsWithProducts.reduce((total, item) => {
      if (item.product) {
        const effectivePrice = item.product.comparePrice && item.product.comparePrice > item.product.price 
          ? item.product.price 
          : item.product.price;
        return total + (effectivePrice * item.quantity);
      }
      return total;
    }, 0);
  };

  const calculateTotalItems = () => {
    return cartItemsWithProducts.reduce((total, item) => total + item.quantity, 0);
  };

  const calculatePromoDiscount = () => {
    return appliedPromos.reduce((total, promo) => {
      if (promo.type === 'percentage') {
        return total + (calculateTotal() * promo.discount / 100);
      } else {
        return total + promo.discount;
      }
    }, 0);
  };

  // Calculate final order total including shipping
  const calculateFinalTotal = () => {
    const subtotal = calculateTotalItemsValue() - calculateTotalDiscount();
    const finalTotal = subtotal + shippingCost;
    return finalTotal;
  };

  // Calculate shipping cost based on selected country and configured shipping zones
  const calculateShippingCost = (): number => {
    if (!formData.country || !shippingData || shippingData.length === 0) {
      return 0; // Default to free shipping if no country selected or zones not loaded
    }

    // Convert country code to full country name for matching
    const countryMap: { [key: string]: string } = {
      'AF': 'Afghanistan',
      'HK': 'Hong Kong',
      'US': 'United States', 
      'CA': 'Canada',
      'GB': 'United Kingdom',
      'AU': 'Australia',
      'JP': 'Japan',
      'CN': 'China',
      'SG': 'Singapore',
      'MY': 'Malaysia',
      'TH': 'Thailand',
      'KR': 'Korea (South)',
      'TW': 'Taiwan',
      'PH': 'Philippines',
      'VN': 'Vietnam',
      'ID': 'Indonesia',
      'IN': 'India',
    };
    
    const selectedCountry = countryMap[formData.country] || formData.country;

    // Find shipping zone that covers the selected country
    for (const zone of shippingData) {
      if (zone.regions && zone.regions.some((region: any) => 
        region.countries && region.countries.includes(selectedCountry)
      )) {
        // Get active shipping methods for this zone
        const activeMethods = zone.methods?.filter((method: any) => method.isActive) || [];
        
        if (activeMethods.length > 0) {
          // For Hong Kong, prioritize paid shipping methods over free shipping for better revenue
          // unless customer explicitly qualifies for free shipping
          if (selectedCountry === 'Hong Kong') {
            const paidMethods = activeMethods.filter((method: any) => (method.price || 0) > 0);
            if (paidMethods.length > 0) {
              // Return the cheapest paid shipping method
              const cheapestPaidMethod = paidMethods.reduce((prev: any, curr: any) => 
                (curr.price || 0) < (prev.price || 0) ? curr : prev
              );
              return cheapestPaidMethod.price || 0;
            }
          }
          
          // For other countries or if no paid methods available, use cheapest method
          const cheapestMethod = activeMethods.reduce((prev: any, curr: any) => 
            (curr.price || 0) < (prev.price || 0) ? curr : prev
          );
          return cheapestMethod.price || 0;
        }
      }
    }

    // Default shipping cost if no zone found for the country
    return 15; // Default shipping cost
  };

  const shippingCost = calculateShippingCost();
  


  const calculateProductDiscount = () => {
    return cartItemsWithProducts.reduce((total, item) => {
      if (item.product && item.product.comparePrice && item.product.comparePrice > item.product.price) {
        const discountPerItem = item.product.comparePrice - item.product.price;
        return total + (discountPerItem * item.quantity);
      }
      return total;
    }, 0);
  };

  const calculateTotalDiscount = () => {
    return calculatePromoDiscount() + calculateProductDiscount();
  };

  const calculateTotalItemsValue = () => {
    return cartItemsWithProducts.reduce((total, item) => {
      if (item.product) {
        // Use comparePrice if available (original price), otherwise use current price
        const originalPrice = item.product.comparePrice || item.product.price;
        return total + (originalPrice * item.quantity);
      }
      return total;
    }, 0);
  };
  
  const promoDiscount = calculatePromoDiscount();
  const total = calculateTotal() - promoDiscount;

  const handleInputChange = (field: keyof CheckoutFormData, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      if (!customer && cartItems.length === 0) {
        throw new Error("Cart is empty");
      }

      // For authenticated users, create order through API
      if (customer) {
        const orderNumber = `ORD-${Date.now()}`;
        const shippingAddress = {
          firstName: formData.firstName,
          lastName: formData.lastName,
          address: formData.address,
          apartment: formData.apartment,
          city: formData.city,
          state: formData.state,
          zipCode: formData.zipCode,
          phone: formData.phone,
          email: formData.email
        };

        // Create the order first
        const order = await apiRequest("POST", "/api/orders", {
          customerId: customer.id,
          orderNumber: orderNumber,
          status: "pending",
          totalAmount: total,
          shippingMethodId: 1, // Default shipping method
          paymentMethodId: 1, // Default payment method
          shippingAddress: shippingAddress,
          billingAddress: shippingAddress // Use same address for billing
        });

        // Create order items for each cart item
        for (const cartItem of cartItemsWithProducts) {
          if (cartItem.product) {
            const unitPrice = cartItem.product.price;
            const totalPrice = unitPrice * cartItem.quantity;
            await apiRequest("POST", `/api/orders/${order.id}/items`, {
              productId: cartItem.product.id,
              quantity: cartItem.quantity,
              unitPrice: unitPrice,
              totalPrice: totalPrice
            });
          }
        }

        // Save address as default if checkbox is checked
        if (formData.saveAsDefault) {
          await apiRequest("PATCH", `/api/customers/${customer.id}`, {
            address: formData.address,
            city: formData.city,
            state: formData.state,
            zipCode: formData.zipCode,
            phone: formData.phone
          });
        }

        // Clear the cart after successful order creation
        await apiRequest("DELETE", `/api/shop/cart/clear/${customer.id}`);

        return order;
      } else {
        // For guest users, simulate order creation
        const orderNumber = `ORD-${Date.now()}`;
        
        // Clear guest cart
        localStorage.removeItem("guestCart");
        
        return {
          orderNumber,
          total,
          status: "confirmed"
        };
      }
    },
    onSuccess: (data: any) => {
      const orderNumber = data?.orderNumber || data?.id || 'N/A';
      toast({
        title: "Order Placed Successfully!",
        description: `Your order has been confirmed. Order number: ${orderNumber}`,
      });
      
      if (customer) {
        queryClient.invalidateQueries({ queryKey: [`/api/shop/cart/${customer.id}`] });
      }
      
      // Redirect to success page or shop
      setTimeout(() => {
        setLocation("/shop");
      }, 2000);
    },
    onError: (error: Error) => {
      toast({
        title: "Order Failed",
        description: error.message || "Something went wrong. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.firstName || !formData.lastName || !formData.address || 
        !formData.city || !formData.state || !formData.zipCode || 
        !formData.phone || !formData.email) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (cartItemsWithProducts.length === 0) {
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

  if (cartItemsWithProducts.length === 0) {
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
            <div className="lg:col-span-2 space-y-6">
              {/* Shipping Address */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <MapPin className="h-5 w-5 mr-2" />
                    Shipping Address
                  </CardTitle>
                  <CardDescription>
                    Please provide your shipping information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName">First Name *</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => handleInputChange("firstName", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="lastName">Last Name *</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => handleInputChange("lastName", e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="address">Address *</Label>
                    <Input
                      id="address"
                      value={formData.address}
                      onChange={(e) => handleInputChange("address", e.target.value)}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="apartment">Apt/Suite/Other (optional)</Label>
                    <Input
                      id="apartment"
                      value={formData.apartment}
                      onChange={(e) => handleInputChange("apartment", e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="city">City *</Label>
                      <Input
                        id="city"
                        value={formData.city}
                        onChange={(e) => handleInputChange("city", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="state">State/Province *</Label>
                      <Input
                        id="state"
                        value={formData.state}
                        onChange={(e) => handleInputChange("state", e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="country">Country/Region *</Label>
                      <Select 
                        value={formData.country}
                        onValueChange={(value) => handleInputChange("country", value)}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select country" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="AF">Afghanistan</SelectItem>
                          <SelectItem value="AL">Albania</SelectItem>
                          <SelectItem value="DZ">Algeria</SelectItem>
                          <SelectItem value="AS">American Samoa</SelectItem>
                          <SelectItem value="AD">Andorra</SelectItem>
                          <SelectItem value="AO">Angola</SelectItem>
                          <SelectItem value="AI">Anguilla</SelectItem>
                          <SelectItem value="AQ">Antarctica</SelectItem>
                          <SelectItem value="AG">Antigua and Barbuda</SelectItem>
                          <SelectItem value="AR">Argentina</SelectItem>
                          <SelectItem value="AM">Armenia</SelectItem>
                          <SelectItem value="AW">Aruba</SelectItem>
                          <SelectItem value="AU">Australia</SelectItem>
                          <SelectItem value="AT">Austria</SelectItem>
                          <SelectItem value="AZ">Azerbaijan</SelectItem>
                          <SelectItem value="BS">Bahamas</SelectItem>
                          <SelectItem value="BH">Bahrain</SelectItem>
                          <SelectItem value="BD">Bangladesh</SelectItem>
                          <SelectItem value="BB">Barbados</SelectItem>
                          <SelectItem value="BY">Belarus</SelectItem>
                          <SelectItem value="BE">Belgium</SelectItem>
                          <SelectItem value="BZ">Belize</SelectItem>
                          <SelectItem value="BJ">Benin</SelectItem>
                          <SelectItem value="BM">Bermuda</SelectItem>
                          <SelectItem value="BT">Bhutan</SelectItem>
                          <SelectItem value="BO">Bolivia</SelectItem>
                          <SelectItem value="BA">Bosnia and Herzegovina</SelectItem>
                          <SelectItem value="BW">Botswana</SelectItem>
                          <SelectItem value="BR">Brazil</SelectItem>
                          <SelectItem value="BN">Brunei</SelectItem>
                          <SelectItem value="BG">Bulgaria</SelectItem>
                          <SelectItem value="BF">Burkina Faso</SelectItem>
                          <SelectItem value="BI">Burundi</SelectItem>
                          <SelectItem value="KH">Cambodia</SelectItem>
                          <SelectItem value="CM">Cameroon</SelectItem>
                          <SelectItem value="CA">Canada</SelectItem>
                          <SelectItem value="CV">Cape Verde</SelectItem>
                          <SelectItem value="KY">Cayman Islands</SelectItem>
                          <SelectItem value="CF">Central African Republic</SelectItem>
                          <SelectItem value="TD">Chad</SelectItem>
                          <SelectItem value="CL">Chile</SelectItem>
                          <SelectItem value="CN">China</SelectItem>
                          <SelectItem value="CO">Colombia</SelectItem>
                          <SelectItem value="KM">Comoros</SelectItem>
                          <SelectItem value="CG">Congo</SelectItem>
                          <SelectItem value="CD">Congo (Democratic Republic)</SelectItem>
                          <SelectItem value="CK">Cook Islands</SelectItem>
                          <SelectItem value="CR">Costa Rica</SelectItem>
                          <SelectItem value="CI">Côte d'Ivoire</SelectItem>
                          <SelectItem value="HR">Croatia</SelectItem>
                          <SelectItem value="CU">Cuba</SelectItem>
                          <SelectItem value="CY">Cyprus</SelectItem>
                          <SelectItem value="CZ">Czech Republic</SelectItem>
                          <SelectItem value="DK">Denmark</SelectItem>
                          <SelectItem value="DJ">Djibouti</SelectItem>
                          <SelectItem value="DM">Dominica</SelectItem>
                          <SelectItem value="DO">Dominican Republic</SelectItem>
                          <SelectItem value="EC">Ecuador</SelectItem>
                          <SelectItem value="EG">Egypt</SelectItem>
                          <SelectItem value="SV">El Salvador</SelectItem>
                          <SelectItem value="GQ">Equatorial Guinea</SelectItem>
                          <SelectItem value="ER">Eritrea</SelectItem>
                          <SelectItem value="EE">Estonia</SelectItem>
                          <SelectItem value="ET">Ethiopia</SelectItem>
                          <SelectItem value="FJ">Fiji</SelectItem>
                          <SelectItem value="FI">Finland</SelectItem>
                          <SelectItem value="FR">France</SelectItem>
                          <SelectItem value="GA">Gabon</SelectItem>
                          <SelectItem value="GM">Gambia</SelectItem>
                          <SelectItem value="GE">Georgia</SelectItem>
                          <SelectItem value="DE">Germany</SelectItem>
                          <SelectItem value="GH">Ghana</SelectItem>
                          <SelectItem value="GR">Greece</SelectItem>
                          <SelectItem value="GD">Grenada</SelectItem>
                          <SelectItem value="GT">Guatemala</SelectItem>
                          <SelectItem value="GN">Guinea</SelectItem>
                          <SelectItem value="GW">Guinea-Bissau</SelectItem>
                          <SelectItem value="GY">Guyana</SelectItem>
                          <SelectItem value="HT">Haiti</SelectItem>
                          <SelectItem value="HN">Honduras</SelectItem>
                          <SelectItem value="HK">Hong Kong</SelectItem>
                          <SelectItem value="HU">Hungary</SelectItem>
                          <SelectItem value="IS">Iceland</SelectItem>
                          <SelectItem value="IN">India</SelectItem>
                          <SelectItem value="ID">Indonesia</SelectItem>
                          <SelectItem value="IR">Iran</SelectItem>
                          <SelectItem value="IQ">Iraq</SelectItem>
                          <SelectItem value="IE">Ireland</SelectItem>
                          <SelectItem value="IL">Israel</SelectItem>
                          <SelectItem value="IT">Italy</SelectItem>
                          <SelectItem value="JM">Jamaica</SelectItem>
                          <SelectItem value="JP">Japan</SelectItem>
                          <SelectItem value="JO">Jordan</SelectItem>
                          <SelectItem value="KZ">Kazakhstan</SelectItem>
                          <SelectItem value="KE">Kenya</SelectItem>
                          <SelectItem value="KI">Kiribati</SelectItem>
                          <SelectItem value="KP">Korea (North)</SelectItem>
                          <SelectItem value="KR">Korea (South)</SelectItem>
                          <SelectItem value="KW">Kuwait</SelectItem>
                          <SelectItem value="KG">Kyrgyzstan</SelectItem>
                          <SelectItem value="LA">Laos</SelectItem>
                          <SelectItem value="LV">Latvia</SelectItem>
                          <SelectItem value="LB">Lebanon</SelectItem>
                          <SelectItem value="LS">Lesotho</SelectItem>
                          <SelectItem value="LR">Liberia</SelectItem>
                          <SelectItem value="LY">Libya</SelectItem>
                          <SelectItem value="LI">Liechtenstein</SelectItem>
                          <SelectItem value="LT">Lithuania</SelectItem>
                          <SelectItem value="LU">Luxembourg</SelectItem>
                          <SelectItem value="MO">Macao</SelectItem>
                          <SelectItem value="MK">Macedonia</SelectItem>
                          <SelectItem value="MG">Madagascar</SelectItem>
                          <SelectItem value="MW">Malawi</SelectItem>
                          <SelectItem value="MY">Malaysia</SelectItem>
                          <SelectItem value="MV">Maldives</SelectItem>
                          <SelectItem value="ML">Mali</SelectItem>
                          <SelectItem value="MT">Malta</SelectItem>
                          <SelectItem value="MH">Marshall Islands</SelectItem>
                          <SelectItem value="MR">Mauritania</SelectItem>
                          <SelectItem value="MU">Mauritius</SelectItem>
                          <SelectItem value="MX">Mexico</SelectItem>
                          <SelectItem value="FM">Micronesia</SelectItem>
                          <SelectItem value="MD">Moldova</SelectItem>
                          <SelectItem value="MC">Monaco</SelectItem>
                          <SelectItem value="MN">Mongolia</SelectItem>
                          <SelectItem value="ME">Montenegro</SelectItem>
                          <SelectItem value="MA">Morocco</SelectItem>
                          <SelectItem value="MZ">Mozambique</SelectItem>
                          <SelectItem value="MM">Myanmar</SelectItem>
                          <SelectItem value="NA">Namibia</SelectItem>
                          <SelectItem value="NR">Nauru</SelectItem>
                          <SelectItem value="NP">Nepal</SelectItem>
                          <SelectItem value="NL">Netherlands</SelectItem>
                          <SelectItem value="NZ">New Zealand</SelectItem>
                          <SelectItem value="NI">Nicaragua</SelectItem>
                          <SelectItem value="NE">Niger</SelectItem>
                          <SelectItem value="NG">Nigeria</SelectItem>
                          <SelectItem value="NO">Norway</SelectItem>
                          <SelectItem value="OM">Oman</SelectItem>
                          <SelectItem value="PK">Pakistan</SelectItem>
                          <SelectItem value="PW">Palau</SelectItem>
                          <SelectItem value="PA">Panama</SelectItem>
                          <SelectItem value="PG">Papua New Guinea</SelectItem>
                          <SelectItem value="PY">Paraguay</SelectItem>
                          <SelectItem value="PE">Peru</SelectItem>
                          <SelectItem value="PH">Philippines</SelectItem>
                          <SelectItem value="PL">Poland</SelectItem>
                          <SelectItem value="PT">Portugal</SelectItem>
                          <SelectItem value="QA">Qatar</SelectItem>
                          <SelectItem value="RO">Romania</SelectItem>
                          <SelectItem value="RU">Russia</SelectItem>
                          <SelectItem value="RW">Rwanda</SelectItem>
                          <SelectItem value="KN">Saint Kitts and Nevis</SelectItem>
                          <SelectItem value="LC">Saint Lucia</SelectItem>
                          <SelectItem value="VC">Saint Vincent and the Grenadines</SelectItem>
                          <SelectItem value="WS">Samoa</SelectItem>
                          <SelectItem value="SM">San Marino</SelectItem>
                          <SelectItem value="SA">Saudi Arabia</SelectItem>
                          <SelectItem value="SN">Senegal</SelectItem>
                          <SelectItem value="RS">Serbia</SelectItem>
                          <SelectItem value="SC">Seychelles</SelectItem>
                          <SelectItem value="SL">Sierra Leone</SelectItem>
                          <SelectItem value="SG">Singapore</SelectItem>
                          <SelectItem value="SK">Slovakia</SelectItem>
                          <SelectItem value="SI">Slovenia</SelectItem>
                          <SelectItem value="SB">Solomon Islands</SelectItem>
                          <SelectItem value="SO">Somalia</SelectItem>
                          <SelectItem value="ZA">South Africa</SelectItem>
                          <SelectItem value="ES">Spain</SelectItem>
                          <SelectItem value="LK">Sri Lanka</SelectItem>
                          <SelectItem value="SD">Sudan</SelectItem>
                          <SelectItem value="SR">Suriname</SelectItem>
                          <SelectItem value="SZ">Swaziland</SelectItem>
                          <SelectItem value="SE">Sweden</SelectItem>
                          <SelectItem value="CH">Switzerland</SelectItem>
                          <SelectItem value="SY">Syria</SelectItem>
                          <SelectItem value="TW">Taiwan</SelectItem>
                          <SelectItem value="TJ">Tajikistan</SelectItem>
                          <SelectItem value="TZ">Tanzania</SelectItem>
                          <SelectItem value="TH">Thailand</SelectItem>
                          <SelectItem value="TG">Togo</SelectItem>
                          <SelectItem value="TO">Tonga</SelectItem>
                          <SelectItem value="TT">Trinidad and Tobago</SelectItem>
                          <SelectItem value="TN">Tunisia</SelectItem>
                          <SelectItem value="TR">Turkey</SelectItem>
                          <SelectItem value="TM">Turkmenistan</SelectItem>
                          <SelectItem value="TV">Tuvalu</SelectItem>
                          <SelectItem value="UG">Uganda</SelectItem>
                          <SelectItem value="UA">Ukraine</SelectItem>
                          <SelectItem value="AE">United Arab Emirates</SelectItem>
                          <SelectItem value="GB">United Kingdom</SelectItem>
                          <SelectItem value="US">United States</SelectItem>
                          <SelectItem value="UY">Uruguay</SelectItem>
                          <SelectItem value="UZ">Uzbekistan</SelectItem>
                          <SelectItem value="VU">Vanuatu</SelectItem>
                          <SelectItem value="VE">Venezuela</SelectItem>
                          <SelectItem value="VN">Vietnam</SelectItem>
                          <SelectItem value="YE">Yemen</SelectItem>
                          <SelectItem value="ZM">Zambia</SelectItem>
                          <SelectItem value="ZW">Zimbabwe</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="zipCode">Zip/Postal Code *</Label>
                      <Input
                        id="zipCode"
                        value={formData.zipCode}
                        onChange={(e) => handleInputChange("zipCode", e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="saveAsDefault"
                      checked={formData.saveAsDefault}
                      onCheckedChange={(checked) => handleInputChange("saveAsDefault", checked as boolean)}
                    />
                    <Label htmlFor="saveAsDefault">Make this my default address</Label>
                  </div>
                </CardContent>
              </Card>

              {/* Contact Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Contact Information</CardTitle>
                  <CardDescription>
                    Please enter the correct contact information for order and delivery status
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="phone">Mobile Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleInputChange("phone", e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleInputChange("email", e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Method */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={formData.paymentMethod}
                    onValueChange={(value) => handleInputChange("paymentMethod", value)}
                  >
                    <div className="flex items-center space-x-2 p-4 border rounded-lg">
                      <RadioGroupItem value="card" id="card" />
                      <Label htmlFor="card" className="flex-1">Credit/Debit Card</Label>
                      <div className="flex space-x-2">
                        <div className="w-8 h-5 bg-blue-600 rounded text-white text-xs flex items-center justify-center">V</div>
                        <div className="w-8 h-5 bg-red-600 rounded text-white text-xs flex items-center justify-center">M</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 p-4 border rounded-lg">
                      <RadioGroupItem value="paypal" id="paypal" />
                      <Label htmlFor="paypal" className="flex-1">PayPal</Label>
                      <div className="text-blue-600 font-bold text-sm">PayPal</div>
                    </div>
                    <div className="flex items-center space-x-2 p-4 border rounded-lg">
                      <RadioGroupItem value="cod" id="cod" />
                      <Label htmlFor="cod">Cash on Delivery</Label>
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Order Summary */}
            <div className="lg:col-span-1">
              <Card className="sticky top-8">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {cartItemsWithProducts.map((item) => (
                      <div key={item.id || item.productId} className="flex items-center gap-3">
                        {/* Product Image */}
                        <div className="flex-shrink-0">
                          {item.product?.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="w-12 h-12 object-cover rounded-md"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-md flex items-center justify-center">
                              <span className="text-xs text-gray-500">No Image</span>
                            </div>
                          )}
                        </div>
                        
                        {/* Product Details */}
                        <div className="flex-1">
                          <p className="font-medium text-sm">{item.product?.name || "Unknown Product"}</p>
                          <p className="text-sm text-gray-500">Qty: {item.quantity}</p>
                        </div>
                        
                        {/* Price */}
                        <div className="text-right">
                          {item.product && item.product.comparePrice && item.product.comparePrice > item.product.price ? (
                            <>
                              <div className="font-medium">
                                HK${(item.product.price * item.quantity).toFixed(2)}
                              </div>
                              <div className="text-xs text-gray-500 line-through">
                                HK${(item.product.comparePrice * item.quantity).toFixed(2)}
                              </div>
                            </>
                          ) : (
                            <div className="font-medium">
                              HK${item.subtotal.toFixed(2)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Order Totals - Matching Cart Page */}
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal ({calculateTotalItems()} items)</span>
                      <span>HK${(calculateTotalItemsValue() - calculateTotalDiscount()).toFixed(2)}</span>
                    </div>
                    
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>{shippingCost === 0 ? 'Free' : `HK$${shippingCost.toFixed(2)}`}</span>
                    </div>
                    
                    {/* Total Items Value */}
                    <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                      <span>Total Items Value</span>
                      <span>HK${calculateTotalItemsValue().toFixed(2)}</span>
                    </div>
                    
                    {/* Total Discount Section */}
                    {(calculateTotalDiscount() > 0) && (
                      <>
                        <div className="space-y-1">
                          <div className="flex justify-between text-sm font-medium text-gray-700 dark:text-gray-300">
                            <span>Total Discount</span>
                            <span>-HK${calculateTotalDiscount().toFixed(2)}</span>
                          </div>
                          
                          {appliedPromos.length > 0 && (
                            <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                              <span>• Coupon Discount</span>
                              <span>-HK${calculatePromoDiscount().toFixed(2)}</span>
                            </div>
                          )}
                          
                          {calculateProductDiscount() > 0 && (
                            <div className="flex justify-between text-xs text-green-600 dark:text-green-400 ml-4">
                              <span>• Sale</span>
                              <span>-HK${calculateProductDiscount().toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                    
                    <Separator />
                    
                    <div className="flex justify-between text-lg font-semibold">
                      <span>Total</span>
                      <span>HK${calculateFinalTotal().toFixed(2)}</span>
                    </div>
                  </div>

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