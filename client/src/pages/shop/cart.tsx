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
import { useRegionMapping } from "@/hooks/useRegionMapping";
import { AvailableDiscounts } from "@/components/shop/AvailableDiscounts";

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
  const [guestCartItems, setGuestCartItems] = useState<CartItemWithProduct[]>([]);
  const [isLoadingGuest, setIsLoadingGuest] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromos, setAppliedPromos] = useState<Array<{id: string, name: string, discount: number, type: string}>>([]);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [selectedRegion, setSelectedRegion] = useState("");
  const [showRegionSelector, setShowRegionSelector] = useState(false);
  
  // Currency state and conversion functionality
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
    
    // Exchange rates relative to HKD (Hong Kong Dollar as base)
    const exchangeRates: Record<string, number> = {
      'USD': 0.128,   // 1 HKD = 0.128 USD
      'GBP': 0.101,   // 1 HKD = 0.101 GBP  
      'EUR': 0.118,   // 1 HKD = 0.118 EUR
      'AUD': 0.192,   // 1 HKD = 0.192 AUD
      'CAD': 0.172,   // 1 HKD = 0.172 CAD
      'SGD': 0.172,   // 1 HKD = 0.172 SGD
      'JPY': 19.1,    // 1 HKD = 19.1 JPY
    };
    
    const rate = exchangeRates[selectedCurrency] || 1;
    return hkdPrice * rate;
  };

  // Format price with currency symbol
  const formatPrice = (hkdPrice: number): string => {
    const convertedPrice = convertPrice(hkdPrice);
    const symbol = currentCurrency.symbol;
    
    if (selectedCurrency === 'JPY') {
      return `${symbol}${Math.round(convertedPrice)}`;
    }
    return `${symbol}${convertedPrice.toFixed(2)}`;
  };

  // Handle currency change
  const handleCurrencyChange = (currencyCode: string) => {
    setSelectedCurrency(currencyCode);
    localStorage.setItem("selectedCurrency", currencyCode);
    setShowCurrencySelector(false);
    toast({
      title: "Currency Updated",
      description: `Currency changed to ${currencies.find(c => c.code === currencyCode)?.name}`,
    });
  };

  // Force refresh order summary on component mount to get latest data
  useEffect(() => {
    // Invalidate order summary cache to force fresh data fetch
    queryClient.invalidateQueries({ queryKey: ['/api/shop/order-summary'] });
    queryClient.invalidateQueries({ queryKey: ['/api/shop/calculate-price'] });
  }, []); // Remove queryClient dependency to prevent infinite loop

  // Helper function to get country flags (defined before use)
  const getCountryFlag = (countryName: string) => {
    const flagMap: { [key: string]: string } = {
      'hong kong': '🇭🇰',
      'united states': '🇺🇸',
      'united kingdom': '🇬🇧',
      'australia': '🇦🇺',
      'canada': '🇨🇦',
      'singapore': '🇸🇬',
      'afghanistan': '🇦🇫',
      'japan': '🇯🇵',
      'germany': '🇩🇪',
      'france': '🇫🇷'
    };
    return flagMap[countryName.toLowerCase()] || '🌍';
  };
  
  // Fetch markets from admin system
  const { data: markets = [] } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Fetch market shipping methods for free shipping logic
  const { data: marketMethods = [] } = useQuery({
    queryKey: ["/api/market-shipping-methods"],
  });

  // Use region mapping to get regionId for enhanced API calls
  const { getBestRegionId } = useRegionMapping();

  // Helper function to get free shipping threshold for a market
  const getMarketFreeShippingThreshold = (marketName: string) => {
    // Find the market to get its ID (case-insensitive)
    const market = markets.find((m: any) => 
      m.name.toLowerCase() === marketName.toLowerCase()
    );
    if (!market) return null;
    
    const freeShippingMethods = marketMethods.filter((method: any) => 
      method.marketId === market.id && 
      method.type === "free_shipping" &&
      method.minAmount && 
      method.minAmount > 0 &&
      method.isActive
    );
    
    if (freeShippingMethods.length > 0) {
      // Return the lowest free shipping threshold
      return Math.min(...freeShippingMethods.map((method: any) => method.minAmount));
    }
    return null;
  };

  // Helper function to check if a market has free shipping available
  const marketHasFreeShipping = (marketName: string) => {
    // Find the market to get its ID (case-insensitive)
    const market = markets.find((m: any) => 
      m.name.toLowerCase() === marketName.toLowerCase()
    );
    if (!market) return false;
    
    return marketMethods.some((method: any) => 
      method.marketId === market.id && 
      method.isActive &&
      (method.type === "free_shipping" || 
       method.price === 0 || 
       method.name.toLowerCase().includes('free') || 
       (method.minAmount && method.minAmount > 0))
    );
  };

  // Transform markets into selectable regions with fallback - memoized to prevent infinite loops
  const regions = useMemo(() => {
    return markets && markets.length > 0 ? markets.map((market: any) => {
      // Get the first country from the market's countries array for the flag
      const firstCountry = market.countries?.[0] || market.name;
      const freeShippingThreshold = getMarketFreeShippingThreshold(market.name);
      
      return {
        code: market.name.toLowerCase().replace(/\s+/g, '-'),
        name: market.name,
        flag: getCountryFlag(firstCountry),
        currency: market.currency || "HK$",
        freeShippingThreshold: freeShippingThreshold,
        hasFreeShipping: marketHasFreeShipping(market.name)
      };
    }) : [
      // Fallback region if no markets configured
      {
        code: "hong-kong",
        name: "Hong Kong",
        flag: "🇭🇰",
        currency: "HK$",
        freeShippingThreshold: null,
        hasFreeShipping: false
      }
    ];
  }, [markets, marketMethods]); // Memoize based on markets and marketMethods
  
  // Set default region if none selected and regions are available
  useEffect(() => {
    if (regions.length > 0 && !selectedRegion) {
      const defaultRegion = regions.find(r => r.name.toLowerCase().includes('hong kong')) || regions[0];
      setSelectedRegion(defaultRegion.code);
      localStorage.setItem("selectedRegion", defaultRegion.code);
    }
  }, [regions, selectedRegion]);

  const currentRegion = regions.find(r => r.code === selectedRegion) || regions[0] || {
    code: "default",
    name: "Default Region", 
    flag: "🌍",
    currency: "USD",
    freeShippingThreshold: 500,
    hasFreeShipping: false
  };
  
  // Get customer from localStorage (now properly synchronized with Supabase auth) - memoized to prevent infinite loops
  const [customer, setCustomer] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("customer") || "null");
    } catch {
      return null;
    }
  });

  // Initialize localStorage-based state and watch for changes
  useEffect(() => {
    // Initialize all localStorage-based state
    try {
      const storedPromos = JSON.parse(localStorage.getItem("appliedPromos") || "[]");
      setAppliedPromos(storedPromos);
    } catch {
      setAppliedPromos([]);
    }

    const storedRegion = localStorage.getItem("selectedRegion") || "";
    setSelectedRegion(storedRegion);

    const storedCurrency = localStorage.getItem("selectedCurrency") || "HKD";
    setSelectedCurrency(storedCurrency);

    const handleStorageChange = () => {
      try {
        const newCustomer = JSON.parse(localStorage.getItem("customer") || "null");
        setCustomer(newCustomer);
      } catch {
        setCustomer(null);
      }
    };

    // Listen for storage changes
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  // Guest cart functions - memoized to prevent infinite loops
  const getGuestCart = useCallback(() => {
    return JSON.parse(localStorage.getItem("guestCart") || "[]");
  }, []);

  const setGuestCart = useCallback((cart: any[]) => {
    localStorage.setItem("guestCart", JSON.stringify(cart));
  }, []);

  // Fetch products for guest cart - always fetch for proper loading
  const { data: productsResponse, isLoading: productsLoading } = useQuery<{products: Product[]}>({
    queryKey: ["/api/shop/products"],
    enabled: true, // Always fetch products so guest cart can work
  });
  
  // Extract products array from response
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
      // Products loaded but empty - set guest items to empty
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

  // Determine which cart items to use and sort by ID to maintain order
  const cartItems = customer ? 
    [...authCartItems].sort((a, b) => a.id - b.id) : 
    [...guestCartItems].sort((a, b) => a.id - b.id);
  const isLoading = customer ? isLoadingAuth : isLoadingGuest;

  // Update quantity for authenticated users
  const updateQuantityMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: number; quantity: number }) => {
      if (customer) {
        return await apiRequest(`/api/shop/cart/${itemId}`, "PATCH", { quantity });
      } else {
        // Handle guest cart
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
    onMutate: async ({ itemId, quantity }) => {
      if (customer) {
        // Cancel any outgoing refetches
        await queryClient.cancelQueries({ queryKey: ["/api/shop/cart"] });
        
        // Snapshot the previous value
        const previousCart = queryClient.getQueryData(["/api/shop/cart"]);
        
        // Optimistically update to the new value
        queryClient.setQueryData(["/api/shop/cart"], (old: CartItemWithProduct[] | undefined) => {
          if (!old) return old;
          console.log('Updating cart item', itemId, 'from quantity', old.find(item => item.id === itemId)?.quantity, 'to', quantity);
          return old.map(item => 
            item.id === itemId ? { ...item, quantity } : item
          );
        });
        
        // Return a context object with the snapshotted value
        return { previousCart };
      }
    },
    onError: (err, variables, context) => {
      if (customer && context?.previousCart) {
        queryClient.setQueryData(["/api/shop/cart"], context.previousCart);
      }
      toast({
        title: "Error",
        description: "Failed to update item quantity",
        variant: "destructive",
      });
    },
    onSuccess: async () => {
      if (customer) {
        await queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      }
      // Force refresh order summary when quantities change
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/order-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/calculate-price'] });
      refetchOrderSummary();
    },
  });

  // Remove item
  const removeItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      if (customer) {
        return await apiRequest(`/api/shop/cart/${itemId}`, "DELETE");
      } else {
        // Handle guest cart
        const guestCart = getGuestCart();
        const filteredCart = guestCart.filter((item: any) => item.id !== itemId);
        setGuestCart(filteredCart);
        
        // Update local state
        const updatedItems = guestCartItems.filter(item => item.id !== itemId);
        setGuestCartItems(updatedItems);
        return { success: true };
      }
    },
    onSuccess: async () => {
      if (customer) {
        await queryClient.invalidateQueries({ queryKey: [`/api/shop/cart`] });
        await refetchCart();
      }
      // Force refresh order summary when items are removed
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/order-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/calculate-price'] });
      refetchOrderSummary();
      toast({
        title: "Item Removed",
        description: "Item has been removed from your cart",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove item from cart",
        variant: "destructive",
      });
    },
  });

  // Save to wishlist
  const saveToWishlistMutation = useMutation({
    mutationFn: async ({ productId }: { productId: number }) => {
      if (!customer) {
        throw new Error("Please log in to save items to wishlist");
      }
      return await apiRequest("/api/shop/wishlist", "POST", {
        productId
      });
    },
    onSuccess: () => {
      toast({
        title: "Saved to Wishlist",
        description: "Item has been saved to your wishlist",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save to wishlist",
        variant: "destructive",
      });
    },
  });

  // Clear cart
  const clearCartMutation = useMutation({
    mutationFn: async () => {
      if (customer) {
        return await apiRequest("/api/shop/cart/clear", "DELETE");
      } else {
        // Handle guest cart
        setGuestCart([]);
        setGuestCartItems([]);
        return { success: true };
      }
    },
    onSuccess: async () => {
      if (customer) {
        await queryClient.invalidateQueries({ queryKey: [`/api/shop/cart`] });
        await refetchCart();
      }
      // Force refresh order summary when cart is cleared
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/order-summary'] });
      await queryClient.invalidateQueries({ queryKey: ['/api/shop/calculate-price'] });
      refetchOrderSummary();
      // Clear applied promos when cart is cleared
      setAppliedPromos([]);
      localStorage.setItem("appliedPromos", JSON.stringify([]));
      toast({
        title: "Cart Cleared",
        description: "All items have been removed from your cart",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to clear cart",
        variant: "destructive",
      });
    },
  });

  const handleQuantityChange = (itemId: number, newQuantity: number) => {
    if (newQuantity < 1) return;
    
    // Validate the item ID before making the API call
    if (!itemId || isNaN(itemId) || itemId <= 0) {
      console.error("Invalid cart item ID for quantity change:", itemId);
      toast({
        title: "Error",
        description: "Invalid item ID. Please refresh the page and try again.",
        variant: "destructive",
      });
      return;
    }
    
    updateQuantityMutation.mutate({ itemId, quantity: newQuantity });
  };

  const handleRemoveItem = (itemId: number) => {
    // Validate the item ID before making the API call
    if (!itemId || isNaN(itemId) || itemId <= 0) {
      console.error("Invalid cart item ID:", itemId);
      toast({
        title: "Error",
        description: "Invalid item ID. Please refresh the page and try again.",
        variant: "destructive",
      });
      return;
    }
    
    removeItemMutation.mutate(itemId);
  };

  const handleClearCart = () => {
    if (window.confirm("Are you sure you want to clear your cart?")) {
      clearCartMutation.mutate();
    }
  };

  const handleRegionChange = (regionCode: string) => {
    setSelectedRegion(regionCode);
    localStorage.setItem("selectedRegion", regionCode);
    setShowRegionSelector(false);
    
    // Refresh order summary with new region
    refetchOrderSummary();
    
    toast({
      title: "Region Updated",
      description: `Switched to ${regions.find(r => r.code === regionCode)?.name}`,
    });
  };

  // Convert applied promos to API format
  const promoCodesForAPI = appliedPromos.map(promo => ({
    code: promo.id,
    type: promo.type,
    discount: promo.discount
  }));

  // Get country code from selected region
  const getCountryCode = () => {
    const regionToCountryMap: { [key: string]: string } = {
      'hong-kong': 'HK',
      'united-kingdom': 'GB',
      'united-states': 'US',
      'australia': 'AU',
      'afghanistan': 'AF'
    };
    return regionToCountryMap[selectedRegion] || 'HK';
  };

  // Get marketId for enhanced API calls
  const marketId = getBestRegionId(currentRegion.name, getCountryCode());

  // Use the new order summary API - authenticated vs guest mode
  const { 
    data: orderSummary, 
    isLoading: isLoadingOrderSummary,
    refetch: refetchOrderSummary 
  } = useOrderSummary({
    customerId: customer?.id || "guest",
    country: getCountryCode(),
    regionCode: currentRegion.name, // Pass the current region name for market matching
    marketId: marketId, // Enhanced marketId for priority-based shipping region lookup
    promoCodes: promoCodesForAPI,
    cartItems: !customer ? cartItems : undefined, // Only pass cart items for guest users
    enabled: cartItems.length > 0
    // No shippingMethod passed = no shipping costs calculated, but region data needed for free shipping thresholds
  });

  // Debug cart data synchronization and fix customer ID mismatch
  useEffect(() => {
    if (customer && orderSummary) {
      console.log('=== CART DATA DEBUG ===');
      console.log('Frontend cartItems:', cartItems.length);
      console.log('Auth cartItems:', authCartItems.length);
      console.log('Order Summary itemCount:', orderSummary.itemCount);
      console.log('Order Summary items:', orderSummary.items?.length);
      console.log('Using customer ID:', customer.id);
      console.log('========================');
      
      // Check if there's a customer ID mismatch and force cart refresh
      if (cartItems.length !== orderSummary.itemCount && customer.id) {
        console.log('Cart data mismatch detected, forcing refresh...');
        queryClient.invalidateQueries({ queryKey: [`/api/shop/cart`] });
        queryClient.invalidateQueries({ queryKey: ["/api/shop/order-summary", customer?.id || "guest"] });
      }
    }
  }, [customer, orderSummary, cartItems, authCartItems, queryClient]);

  // Legacy calculation functions for backward compatibility (fallback)
  const calculateTotalItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    
    setIsValidatingPromo(true);
    try {
      const response = await apiRequest("/api/shop/validate-discount", "POST", {
        code: promoCode,
        customerId: customer?.id
      });
      
      if (response.valid) {
        const newPromo = {
          id: promoCode,
          name: response.discount.code,
          discount: response.discount.type === 'percentage' ? response.discount.value : response.discount.value,
          type: response.discount.type === 'percentage' ? 'percentage' : 'fixed'
        };
        
        const updatedPromos = [...appliedPromos, newPromo];
        setAppliedPromos(updatedPromos);
        localStorage.setItem("appliedPromos", JSON.stringify(updatedPromos));
        setPromoCode("");
        
        // Refresh order summary with new promo codes
        refetchOrderSummary();
        
        toast({
          title: "Promo Code Applied",
          description: `${promoCode} has been applied successfully!`,
        });
      } else {
        toast({
          title: "Invalid Promo Code",
          description: "Please check your code and try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to validate promo code.",
        variant: "destructive",
      });
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const handleRemovePromo = (promoId: string) => {
    const updatedPromos = appliedPromos.filter(promo => promo.id !== promoId);
    setAppliedPromos(updatedPromos);
    localStorage.setItem("appliedPromos", JSON.stringify(updatedPromos));
    
    // Refresh order summary after removing promo
    refetchOrderSummary();
    
    toast({
      title: "Promo Removed",
      description: "Promo code has been removed from your cart.",
    });
  };

  if (isLoading) {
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
                              <div className="text-xs text-gray-500 dark:text-gray-400">
                                {currency.code} ({currency.symbol})
                              </div>
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => setShowCurrencySelector(false)}
                      className="mt-2 w-full"
                    >
                      Close
                    </Button>
                  </div>
                )}
              </div>
              
              {customer ? (
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Welcome, {customer.name}
                </span>
              ) : (
                <span className="text-sm text-gray-600 dark:text-gray-300">
                  Guest Cart
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Region Selector */}
      <div className="bg-gray-100 dark:bg-gray-800 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <MapPin className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-900 dark:text-white">
                {currentRegion.flag} Shipping to {currentRegion.name.toUpperCase()}
              </span>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setShowRegionSelector(!showRegionSelector)}
                className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 p-1"
              >
                Change
              </Button>
            </div>
          </div>
          
          {/* Region Selector Dropdown */}
          {showRegionSelector && (
            <div className="mt-3 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-lg border">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Select your shipping destination:</h3>
              {regions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {regions.map((region) => (
                    <Button
                      key={region.code}
                      variant={selectedRegion === region.code ? "default" : "ghost"}
                      className="justify-start h-auto p-3"
                      onClick={() => handleRegionChange(region.code)}
                    >
                      <div className="flex items-center space-x-3">
                        <span className="text-lg">{region.flag}</span>
                        <div className="text-left">
                          <div className="font-medium">{region.name}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">
                            {region.freeShippingThreshold ? 
                              `Free shipping over ${region.currency}${region.freeShippingThreshold}` :
                              region.hasFreeShipping ? 
                                'Free shipping available' : 
                                'Standard shipping rates apply'
                            }
                          </div>
                        </div>
                      </div>
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No shipping regions configured yet.
                  </p>
                </div>
              )}
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowRegionSelector(false)}
                className="mt-3 w-full"
              >
                Close
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Free Shipping Calculator - Only show if cart has items and server data available */}
      {cartItems.length > 0 && orderSummary && !orderSummary.isEmpty && (
        <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border-b">
          <div className="max-w-4xl mx-auto p-4">
            {orderSummary.shipping.qualifiesForFreeShipping ? (
              <div className="flex items-center justify-center space-x-2 text-green-600 dark:text-green-400">
                <Truck className="h-5 w-5" />
                <span className="font-medium">🎉 You qualify for FREE {currentRegion.name} Delivery!</span>
              </div>
            ) : orderSummary.shipping.amountForFreeShipping !== null && orderSummary.shipping.amountForFreeShipping > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Truck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                      Spend {orderSummary.shipping.amountForFreeShipping} more for FREE {currentRegion.name} Delivery
                    </span>
                  </div>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    HK${orderSummary.subtotal?.toFixed(2) || '0.00'} / HK${currentRegion.freeShippingThreshold?.toFixed(2) || '300.00'}
                  </span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div 
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${Math.min(Math.round(((orderSummary.subtotal || 0) / (currentRegion.freeShippingThreshold || 300)) * 100), 100)}%` 
                    }}
                  ></div>
                </div>
                
                <div className="text-xs text-gray-500 dark:text-gray-400 text-center">
                  {Math.min(Math.round(((orderSummary.subtotal || 0) / (currentRegion.freeShippingThreshold || 300)) * 100), 100)}% complete
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        {cartItems.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <ShoppingBag className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Your cart is empty
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Looks like you haven't added any items to your cart yet.
              </p>
              <Link href="/shop">
                <Button>Start Shopping</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">
                  Cart Items ({calculateTotalItems()})
                </h2>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearCart}
                  disabled={clearCartMutation.isPending}
                >
                  Clear Cart
                </Button>
              </div>

              {cartItems.map((item) => (
                <Card key={item.id}>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-12 gap-4 items-center">
                      {/* Product Image */}
                      <div className="col-span-2">
                        {item.product.imageUrl ? (
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="w-20 h-20 object-cover rounded-lg"
                          />
                        ) : (
                          <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-lg flex items-center justify-center">
                            <span className="text-xs text-gray-500">No Image</span>
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="col-span-4">
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {item.product.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 line-clamp-2">
                          {item.product.description ? 
                            item.product.description.replace(/<[^>]*>/g, '') 
                            : "No description available"
                          }
                        </p>

                      </div>

                      {/* Quantity Column */}
                      <div className="col-span-2 text-center">
                        <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Quantity</div>
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuantityChange(item.id, item.quantity - 1)}
                            disabled={item.quantity <= 1 || updateQuantityMutation.isPending}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleQuantityChange(item.id, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stockQuantity || updateQuantityMutation.isPending}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      {/* Price and Controls */}
                      <div className="col-span-3 text-right">
                        {/* Check for Buy X Get Y discount applied to this product */}
                        {(() => {
                          const appliedDiscount = orderSummary?.appliedDiscounts?.find(
                            discount => discount.productId === item.product.id && discount.discountType === 'buy_x_get_y'
                          );
                          
                          const hasComparePrice = item.product.comparePrice && item.product.comparePrice > item.product.price;
                          const basePrice = item.product.price * item.quantity;
                          const originalPrice = hasComparePrice ? item.product.comparePrice * item.quantity : basePrice;
                          const discountedPrice = appliedDiscount ? appliedDiscount.discountedPrice * item.quantity : basePrice;
                          
                          return (
                            <>
                              <div className="text-lg font-semibold text-gray-900 dark:text-white">
                                {formatPrice(discountedPrice)}
                              </div>

                              {/* Show original compare price if available */}
                              {hasComparePrice && (
                                <div className="text-xs text-gray-500 mt-1 line-through">
                                  {formatPrice(originalPrice)}
                                </div>
                              )}

                              {/* Show Buy X Get Y discount if applied */}
                              {appliedDiscount && appliedDiscount.discountAmount > 0 && (
                                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                                  <Tag className="inline h-3 w-3 mr-1" />
                                  Buy X Get Y: {appliedDiscount.discountName || 'Special Offer'}
                                </div>
                              )}

                              {/* Show regular sale discount if no Buy X Get Y but has compare price */}
                              {!appliedDiscount && hasComparePrice && (
                                <div className="text-xs text-green-600 dark:text-green-400 mt-1">
                                  Save {formatPrice((item.product.comparePrice - item.product.price) * item.quantity)}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>

                      {/* Action Buttons */}
                      <div className="col-span-1 text-center space-y-2">
                        {customer && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => saveToWishlistMutation.mutate({ productId: item.product.id })}
                            disabled={saveToWishlistMutation.isPending}
                            className="text-pink-600 hover:text-pink-700 mb-2 w-full"
                            title="Save to Wishlist"
                          >
                            <Heart className="h-3 w-3" />
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveItem(item.id)}
                          disabled={removeItemMutation.isPending}
                          className="text-red-600 hover:text-red-700 w-full"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Promo & Offers and Order Summary */}
            <div className="lg:col-span-1 space-y-4">
              {/* Available Automatic Discounts */}
              <AvailableDiscounts onDiscountApplied={refetchOrderSummary} />
              
              {/* Promo & Offers Section */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center">
                      <Tag className="h-4 w-4 mr-2" />
                      Promo & Offers
                    </CardTitle>
                    <Button variant="ghost" size="sm">
                      More
                      <ChevronRight className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Promo Code Input */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Promo Code</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter promo code"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        onKeyPress={(e) => e.key === 'Enter' && handleApplyPromo()}
                        className="flex-1"
                      />
                      <Button 
                        onClick={handleApplyPromo}
                        disabled={!promoCode.trim() || isValidatingPromo}
                        size="sm"
                      >
                        {isValidatingPromo ? "..." : "Apply"}
                      </Button>
                    </div>
                  </div>

                  {/* Applied Promos */}
                  {appliedPromos.length > 0 && (
                    <div className="space-y-2">
                      {appliedPromos.map((promo) => (
                        <div key={promo.id} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-md">
                          <div className="flex items-center">
                            <Badge variant="secondary" className="mr-2">
                              {promo.name}
                            </Badge>
                            <span className="text-sm text-green-600 dark:text-green-400">
                              -{promo.type === 'percentage' ? `${promo.discount}%` : formatPrice(promo.discount)}
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemovePromo(promo.id)}
                            className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                      <p className="text-xs text-green-600 dark:text-green-400">
                        Promo code has successfully applied!
                      </p>
                    </div>
                  )}

                  {/* Available Offers */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-md">
                      <div>
                        <div className="text-sm font-medium">Coupon</div>
                        <div className="text-xs text-gray-500">No valid coupon</div>
                      </div>
                      <span className="text-sm">-$0.00</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-md">
                      <div>
                        <div className="text-sm font-medium">Product</div>
                        <div className="text-xs text-gray-500">No valid coupon</div>
                      </div>
                      <span className="text-sm">-$0.00</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-md">
                      <div>
                        <div className="text-sm font-medium">Purchase</div>
                        <div className="text-xs text-gray-500">No valid coupon</div>
                      </div>
                      <span className="text-sm">-$0.00</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded-md">
                      <div>
                        <div className="text-sm font-medium">Shipping</div>
                        <div className="text-xs text-gray-500">No valid coupon</div>
                      </div>
                      <span className="text-sm">-$0.00</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md">
                      <div>
                        <div className="text-sm font-medium">Sale</div>
                      </div>
                      <span className="text-sm text-blue-600 dark:text-blue-400">
                        {orderSummary?.display?.productDiscount || orderSummary?.display?.salesDiscount || '-$0.00'}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Order Summary */}
              <Card className="sticky top-4">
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
                  ) : orderSummary && !orderSummary.isEmpty ? (
                    <>
                      <div className="flex justify-between">
                        <span>Subtotal ({orderSummary.itemCount || calculateTotalItems()} items)</span>
                        <span>{orderSummary.display?.subtotal || `HK$${(orderSummary.subtotal || 0).toFixed(2)}`}</span>
                      </div>
                      
                      {/* Total Items Value */}
                      <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400">
                        <span>Total Items Value</span>
                        <span>{orderSummary.display?.totalItemsValue || `HK$${(orderSummary.totalItemsValue || 0).toFixed(2)}`}</span>
                      </div>
                      
                      {/* Total Discount Section */}
                      {(orderSummary.breakdown?.totalDiscount || orderSummary.totalDiscount || 0) > 0 && (
                        <div className="flex justify-between text-green-600">
                          <span>Total Discount</span>
                          <span>{orderSummary.display?.totalDiscount || `-HK$${(orderSummary.totalDiscount || 0).toFixed(2)}`}</span>
                        </div>
                      )}
                      
                      {/* Individual Discount Lines */}
                      {orderSummary.display?.productDiscount && (
                        <div className="flex justify-between text-green-600 text-sm ml-4">
                          <span>• Sale</span>
                          <span>{orderSummary.display.productDiscount}</span>
                        </div>
                      )}
                      
                      {orderSummary.display?.buyXGetYDiscount && (
                        <div className="flex justify-between text-blue-600 text-sm ml-4">
                          <span>• Buy X Get Y</span>
                          <span>{orderSummary.display.buyXGetYDiscount}</span>
                        </div>
                      )}
                      
                      {orderSummary.display?.promoDiscount && (
                        <div className="flex justify-between text-green-600 text-sm ml-4">
                          <span>• Coupon</span>
                          <span>{orderSummary.display.promoDiscount}</span>
                        </div>
                      )}
                      
                      <div className="flex justify-between">
                        <span>Shipping</span>
                        <span className="text-gray-500 dark:text-gray-400">
                          Delivery calculated at checkout
                        </span>
                      </div>
                      
                      <Separator />
                      
                      <div className="flex justify-between text-lg font-semibold">
                        <span>Total</span>
                        <span>{orderSummary.display?.finalTotal || `HK$${(orderSummary.finalTotal || orderSummary.subtotal || 0).toFixed(2)}`}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between">
                        <span>Subtotal ({calculateTotalItems()} items)</span>
                        <span>{currentCurrency.symbol}0.00</span>
                      </div>
                      
                      <div className="flex justify-between">
                        <span>Shipping</span>
                        <span className="text-gray-500 dark:text-gray-400">
                          Delivery calculated at checkout
                        </span>
                      </div>
                      
                      <Separator />
                      
                      <div className="flex justify-between text-lg font-semibold">
                        <span>Total</span>
                        <span>{currentCurrency.symbol}0.00</span>
                      </div>
                    </>
                  )}
                  
                  <Button 
                    className="w-full" 
                    size="lg"
                    onClick={() => {
                      window.location.href = "/shop/checkout";
                    }}
                  >
                    Proceed to Checkout
                  </Button>
                  
                  {!customer && (
                    <div className="text-center">
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        Want to save your cart?
                      </p>
                      <Link href="/shop/login">
                        <Button variant="outline" size="sm" className="mr-2">
                          Login
                        </Button>
                      </Link>
                      <Link href="/shop/register">
                        <Button variant="outline" size="sm">
                          Register
                        </Button>
                      </Link>
                    </div>
                  )}
                  
                  <Link href="/shop">
                    <Button variant="outline" className="w-full">
                      Continue Shopping
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}