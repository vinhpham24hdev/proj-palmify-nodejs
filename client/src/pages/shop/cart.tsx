import { useState, useEffect, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { ArrowLeft, Minus, Plus, Trash2, ShoppingBag, Tag, ChevronRight, X, Truck, Heart, MapPin } from "lucide-react";
import { Product } from "@shared/schema";
import { useOrderSummary } from "@/hooks/useOrderSummary";
// Removed problematic imports that cause infinite loops

interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  product?: Product;
}

interface CartItemWithProduct extends CartItem {
  product: Product;
}

export default function ShopCart() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Safe state management - initialize without localStorage reads in render
  const [customer, setCustomer] = useState<any>(null);
  const [guestCartItems, setGuestCartItems] = useState<CartItemWithProduct[]>([]);
  const [isLoadingGuest, setIsLoadingGuest] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromos, setAppliedPromos] = useState<Array<{id: string, name: string, discount: number, type: string}>>([]);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState("HKD");
  const [showCurrencySelector, setShowCurrencySelector] = useState(false);

  const currencies = [
    { code: "HKD", name: "Hong Kong", symbol: "HK$", flag: "🇭🇰" },
    { code: "USD", name: "United States", symbol: "$", flag: "🇺🇸" },
    { code: "GBP", name: "United Kingdom", symbol: "£", flag: "🇬🇧" },
    { code: "EUR", name: "European Union", symbol: "€", flag: "🇪🇺" },
    { code: "AUD", name: "Australia", symbol: "A$", flag: "🇦🇺" },
    { code: "CAD", name: "Canada", symbol: "C$", flag: "🇨🇦" },
    { code: "SGD", name: "Singapore", symbol: "S$", flag: "🇸🇬" },
    { code: "JPY", name: "Japan", symbol: "¥", flag: "🇯🇵" }
  ];

  const currentCurrency = currencies.find(c => c.code === selectedCurrency) || currencies[0];

  // Currency conversion function
  const convertPrice = (hkdPrice: number): number => {
    if (selectedCurrency === 'HKD') return hkdPrice;
    
    const exchangeRates: Record<string, number> = {
      'USD': 0.128, 'GBP': 0.101, 'EUR': 0.118, 'AUD': 0.192,
      'CAD': 0.172, 'SGD': 0.172, 'JPY': 16.4
    };
    
    return hkdPrice * (exchangeRates[selectedCurrency] || 1);
  };

  // Initialize all localStorage-based state once on mount
  useEffect(() => {
    try {
      // Initialize customer
      const storedCustomer = localStorage.getItem("customer");
      if (storedCustomer && storedCustomer !== "null") {
        setCustomer(JSON.parse(storedCustomer));
      }

      // Initialize other state
      const storedPromos = localStorage.getItem("appliedPromos");
      if (storedPromos) {
        setAppliedPromos(JSON.parse(storedPromos));
      }

      const storedRegion = localStorage.getItem("selectedRegion");
      if (storedRegion) {
        setSelectedRegion(storedRegion);
      }

      const storedCurrency = localStorage.getItem("selectedCurrency");
      if (storedCurrency) {
        setSelectedCurrency(storedCurrency);
      }
    } catch (error) {
      console.error("Error initializing state from localStorage:", error);
    }
  }, []);

  // Simplified regions - avoiding complex state updates that cause infinite loops
  const regions = [
    { code: "1", name: "Hong Kong", flag: "🇭🇰", currency: "HKD" },
    { code: "2", name: "Macau", flag: "🇲🇴", currency: "HKD" },
    { code: "3", name: "Singapore", flag: "🇸🇬", currency: "SGD" },
    { code: "4", name: "Taiwan", flag: "🇹🇼", currency: "TWD" }
  ];

  const currentRegion = regions.find(r => r.code === selectedRegion) || regions[0];

  // Guest cart functions - memoized to prevent recreation
  const getGuestCart = useCallback(() => {
    try {
      return JSON.parse(localStorage.getItem("guestCart") || "[]");
    } catch {
      return [];
    }
  }, []);

  const setGuestCart = useCallback((cart: any[]) => {
    localStorage.setItem("guestCart", JSON.stringify(cart));
  }, []);

  // Fetch products for guest cart
  const { data: productsResponse, isLoading: productsLoading } = useQuery<{products: Product[]}>({
    queryKey: ["/api/shop/products"],
    enabled: true,
  });

  const allProducts = productsResponse?.products || [];

  // Load guest cart items with product details
  useEffect(() => {
    if (!customer && !productsLoading && allProducts.length > 0) {
      setIsLoadingGuest(true);
      const guestCart = getGuestCart();
      const cartWithProducts = guestCart
        .map((item: any) => {
          const product = allProducts.find(p => p.id === item.productId);
          return product ? { ...item, product } : null;
        })
        .filter(Boolean);
      
      setGuestCartItems(cartWithProducts);
      setIsLoadingGuest(false);
    } else if (!customer && !productsLoading && allProducts.length === 0) {
      setGuestCartItems([]);
      setIsLoadingGuest(false);
    }
  }, [customer, allProducts, productsLoading, getGuestCart]);

  // Authenticated user cart query
  const { data: authCartItems = [], isLoading: isLoadingAuth, refetch: refetchCart } = useQuery<CartItemWithProduct[]>({
    queryKey: ["/api/shop/cart"],
    enabled: !!customer?.id,
    refetchOnWindowFocus: false,
  });

  // Determine which cart items to use
  const cartItems = customer ? 
    [...authCartItems].sort((a, b) => a.id - b.id) : 
    [...guestCartItems].sort((a, b) => a.id - b.id);
  const isLoadingItems = customer ? isLoadingAuth : isLoadingGuest;

  // Order summary hook with applied promo codes
  const promoCodes = appliedPromos.map(promo => promo.id);
  const { data: orderSummary, isLoading: isLoadingOrderSummary, refetch: refetchOrderSummary } = useOrderSummary({
    customerId: customer?.id,
    shippingRegion: selectedRegion,
    promoCodes
  });

  // Currency handler
  const handleCurrencyChange = (currencyCode: string) => {
    setSelectedCurrency(currencyCode);
    localStorage.setItem("selectedCurrency", currencyCode);
    setShowCurrencySelector(false);
    toast({
      title: "Currency Updated",
      description: `Currency changed to ${currencies.find(c => c.code === currencyCode)?.name}`,
    });
  };

  // Update quantity mutation
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      if (customer) {
        return await apiRequest(`/api/shop/cart/${itemId}`, "PATCH", { quantity });
      } else {
        const guestCart = getGuestCart();
        const itemIndex = guestCart.findIndex((item: any) => item.id === itemId);
        if (itemIndex !== -1) {
          guestCart[itemIndex].quantity = quantity;
          setGuestCart(guestCart);
          
          // Update local state
          const updatedItems = guestCartItems.map(item => 
            item.id === itemId ? { ...item, quantity } : item
          );
          setGuestCartItems(updatedItems);
        }
        return { success: true };
      }
    },
    onSuccess: () => {
      if (customer) {
        refetchCart();
      }
      refetchOrderSummary();
      toast({
        title: "Cart Updated",
        description: "Item quantity has been updated",
      });
    },
  });

  // Remove item mutation
  const removeItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      if (customer) {
        return await apiRequest(`/api/shop/cart/${itemId}`, "DELETE");
      } else {
        const guestCart = getGuestCart();
        const updatedCart = guestCart.filter((item: any) => item.id !== itemId);
        setGuestCart(updatedCart);
        
        // Update local state
        const updatedItems = guestCartItems.filter(item => item.id !== itemId);
        setGuestCartItems(updatedItems);
        return { success: true };
      }
    },
    onSuccess: () => {
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      }
      refetchOrderSummary();
      toast({
        title: "Item Removed",
        description: "Item has been removed from your cart",
      });
    },
  });

  // Clear cart mutation
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      if (customer) {
        return await apiRequest("/api/shop/cart", "DELETE");
      } else {
        localStorage.removeItem("guestCart");
        setGuestCartItems([]);
        return { success: true };
      }
    },
    onSuccess: () => {
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      }
      setAppliedPromos([]);
      localStorage.setItem("appliedPromos", JSON.stringify([]));
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from your cart",
      });
    },
  });

  // Region change handler
  const handleRegionChange = (regionCode: string) => {
    setSelectedRegion(regionCode);
    localStorage.setItem("selectedRegion", regionCode);
    setShowRegionSelector(false);
    refetchOrderSummary();
    
    toast({
      title: "Region Updated",
      description: `Shipping region changed to ${regions.find(r => r.code === regionCode)?.name}`,
    });
  };

  // Promo code validation
  const validatePromoMutation = useMutation({
    mutationFn: async (code: string) => {
      const context = {
        cartItems: orderSummary?.items || [],
        cartTotal: orderSummary?.breakdown?.subtotal || 0,
        customerId: customer?.id,
        shippingCountry: currentRegion.code
      };
      
      return await apiRequest("/api/shop/validate-discount", "POST", { 
        code, 
        ...context 
      });
    },
    onSuccess: (data) => {
      if (data.valid) {
        const newPromo = {
          id: data.discount.code,
          name: data.discount.title,
          discount: data.calculatedDiscount || 0,
          type: data.discount.type
        };
        
        const updatedPromos = [...appliedPromos, newPromo];
        setAppliedPromos(updatedPromos);
        localStorage.setItem("appliedPromos", JSON.stringify(updatedPromos));
        setPromoCode("");
        refetchOrderSummary();
        
        toast({
          title: "Promo Code Applied",
          description: `${data.discount.title} has been applied to your order`,
        });
      } else {
        toast({
          title: "Invalid Promo Code",
          description: data.message || "This promo code is not valid",
          variant: "destructive",
        });
      }
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Unable to validate promo code. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handlePromoSubmit = () => {
    if (!promoCode.trim()) return;
    setIsValidatingPromo(true);
    validatePromoMutation.mutate(promoCode.trim());
    setIsValidatingPromo(false);
  };

  const removePromo = (promoId: string) => {
    const updatedPromos = appliedPromos.filter(promo => promo.id !== promoId);
    setAppliedPromos(updatedPromos);
    localStorage.setItem("appliedPromos", JSON.stringify(updatedPromos));
    refetchOrderSummary();
    
    toast({
      title: "Promo Code Removed",
      description: "Promo code has been removed from your order",
    });
  };

  if (isLoadingItems) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex gap-4">
                    <div className="w-20 h-20 bg-gray-200 rounded"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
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
              <Link href="/shop">
                <Button variant="ghost">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Continue Shopping
                </Button>
              </Link>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Shopping Cart</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Currency Selector */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCurrencySelector(!showCurrencySelector)}
                  className="flex items-center space-x-2"
                >
                  <span className="text-lg">{currentCurrency.flag}</span>
                  <span className="text-sm font-medium">
                    Eng ({currentCurrency.symbol})
                  </span>
                </Button>
                
                {showCurrencySelector && (
                  <div className="absolute top-full right-0 z-50 mt-2 w-64 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border">
                    <div className="space-y-1">
                      {currencies.map((currency) => (
                        <Button
                          key={currency.code}
                          variant={selectedCurrency === currency.code ? "default" : "ghost"}
                          className="w-full justify-start h-auto p-3"
                          onClick={() => handleCurrencyChange(currency.code)}
                        >
                          <div className="flex items-center space-x-3">
                            <span className="text-lg">{currency.flag}</span>
                            <div className="text-left">
                              <div className="font-medium">{currency.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {currency.symbol} {currency.code}
                              </div>
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-4 space-y-6">
        {cartItems.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <ShoppingBag className="h-16 w-16 text-gray-400 mb-4" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Your cart is empty</h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">Looks like you haven't added anything to your cart yet</p>
              <Link href="/shop">
                <Button size="lg">
                  Start Shopping
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Cart Items ({cartItems.length})</CardTitle>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => clearCartMutation.mutate()}
                    disabled={clearCartMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Clear Cart
                  </Button>
                </CardHeader>
                <CardContent className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-4 p-4 border rounded-lg">
                      <div className="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center">
                        {item.product?.imageUrl ? (
                          <img 
                            src={item.product.imageUrl} 
                            alt={item.product.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <ShoppingBag className="h-8 w-8 text-gray-400" />
                        )}
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {item.product?.name || `Product ${item.productId}`}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {item.product?.description}
                        </p>
                        
                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantityMutation.mutate({ 
                                itemId: item.id, 
                                quantity: Math.max(1, item.quantity - 1) 
                              })}
                              disabled={item.quantity <= 1 || updateQuantityMutation.isPending}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-8 text-center font-medium">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateQuantityMutation.mutate({ 
                                itemId: item.id, 
                                quantity: item.quantity + 1 
                              })}
                              disabled={updateQuantityMutation.isPending}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          
                          <div className="text-right">
                            <div className="font-semibold">
                              {currentCurrency.symbol}{convertPrice(item.product?.price * item.quantity || 0).toFixed(2)}
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItemMutation.mutate(item.id)}
                              disabled={removeItemMutation.isPending}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4 mr-1" />
                              Remove
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {isLoadingOrderSummary ? (
                    <div className="animate-pulse space-y-2">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  ) : orderSummary ? (
                    <>
                      <div className="flex justify-between">
                        <span>Subtotal</span>
                        <span>{currentCurrency.symbol}{convertPrice(orderSummary.breakdown.subtotal).toFixed(2)}</span>
                      </div>
                      {orderSummary.breakdown.productDiscount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Product Discount</span>
                          <span>-{currentCurrency.symbol}{convertPrice(orderSummary.breakdown.productDiscount).toFixed(2)}</span>
                        </div>
                      )}
                      {orderSummary.breakdown.promoDiscount > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Promo Discount</span>
                          <span>-{currentCurrency.symbol}{convertPrice(orderSummary.breakdown.promoDiscount).toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Shipping</span>
                        <span>{currentCurrency.symbol}{convertPrice(orderSummary.breakdown.shippingCost).toFixed(2)}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between font-semibold text-lg">
                        <span>Total</span>
                        <span>{currentCurrency.symbol}{convertPrice(orderSummary.breakdown.finalTotal).toFixed(2)}</span>
                      </div>
                    </>
                  ) : null}
                </CardContent>
              </Card>

              {/* Promo Code */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Promo Code
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter promo code"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.key === 'Enter' && handlePromoSubmit()}
                    />
                    <Button 
                      onClick={handlePromoSubmit}
                      disabled={!promoCode.trim() || isValidatingPromo || validatePromoMutation.isPending}
                      size="sm"
                    >
                      Apply
                    </Button>
                  </div>
                  
                  {appliedPromos.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Applied Codes:</p>
                      {appliedPromos.map((promo) => (
                        <div key={promo.id} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded">
                          <div>
                            <p className="font-medium text-green-700 dark:text-green-400">{promo.name}</p>
                            <p className="text-sm text-green-600 dark:text-green-500">
                              -{currentCurrency.symbol}{convertPrice(promo.discount).toFixed(2)}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removePromo(promo.id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Simplified Available Discounts */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Tag className="h-4 w-4" />
                    Available Discounts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    Check back for special offers and promotions
                  </p>
                </CardContent>
              </Card>

              {/* Shipping Region */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    Shipping Region
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    <Button
                      variant="outline"
                      className="w-full justify-between"
                      onClick={() => setShowRegionSelector(!showRegionSelector)}
                    >
                      <span className="flex items-center gap-2">
                        <span>{currentRegion.flag}</span>
                        <span>{currentRegion.name}</span>
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                    
                    {showRegionSelector && (
                      <div className="absolute top-full left-0 right-0 z-50 mt-2 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border max-h-60 overflow-y-auto">
                        {regions.map((region) => (
                          <Button
                            key={region.code}
                            variant={selectedRegion === region.code ? "default" : "ghost"}
                            className="w-full justify-start mb-1"
                            onClick={() => handleRegionChange(region.code)}
                          >
                            <span className="mr-2">{region.flag}</span>
                            <span>{region.name}</span>
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Checkout Button */}
              <Link href="/shop/checkout">
                <Button className="w-full" size="lg" disabled={cartItems.length === 0}>
                  <Truck className="h-4 w-4 mr-2" />
                  Proceed to Checkout
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}