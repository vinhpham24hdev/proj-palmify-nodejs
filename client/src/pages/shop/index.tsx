import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ShoppingCart, Star, Heart, ChevronLeft, ChevronRight, LogOut, Globe } from "lucide-react";
import { Product, Category, BannerSlide } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useShopAuth } from "@/hooks/useShopAuth";
import MobileMenu from '@/components/shop/MobileMenu';

export default function Shop() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("name");
  const [cartCount, setCartCount] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [selectedCurrency, setSelectedCurrency] = useState("HKD");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { customer, isAuthenticated, logout } = useShopAuth();

  const currencies = [
    { code: "HKD", name: "Hong Kong", symbol: "$", flag: "🇭🇰" },
    { code: "USD", name: "United States", symbol: "$", flag: "🇺🇸" },
    { code: "GBP", name: "United Kingdom", symbol: "£", flag: "🇬🇧" },
    { code: "EUR", name: "Europe", symbol: "€", flag: "🇪🇺" },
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

  const { data: productsResponse, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/shop/products"],
  });
  
  // Extract products array from pagination response
  const products = productsResponse?.products || [];

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/shop/categories"],
  });

  const { data: bannerSlides = [] } = useQuery<BannerSlide[]>({
    queryKey: ["/api/banner-slides"],
  });

  // Filter active slides and sort by sortOrder
  const activeSlides = bannerSlides
    .filter(slide => slide.isActive)
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));

  // Auto-slide functionality
  useEffect(() => {
    if (activeSlides.length <= 1) return;
    
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [activeSlides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % activeSlides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleBannerClick = (bannerUrl?: string) => {
    if (bannerUrl) {
      if (bannerUrl.startsWith('http')) {
        window.open(bannerUrl, '_blank');
      } else {
        window.location.href = bannerUrl;
      }
    }
  };

  // Fetch cart count for authenticated users
  const { data: cartItems = [] } = useQuery<any[]>({
    queryKey: ["/api/shop/cart"],
    enabled: !!customer,
  });

  // Update cart count on component mount and when localStorage changes
  useEffect(() => {
    const updateCartCount = () => {
      if (customer) {
        // For authenticated users, use cart items from API
        const items = Array.isArray(cartItems) ? cartItems : [];
        const count = items.reduce((total: number, item: any) => total + (item.quantity || 0), 0);
        setCartCount(count);
      } else {
        // For guest users, use localStorage
        const guestCart = getGuestCart();
        const count = guestCart.reduce((total: number, item: any) => total + item.quantity, 0);
        setCartCount(count);
      }
    };
    
    updateCartCount();
    
    if (!customer) {
      // Listen for localStorage changes for guest users
      window.addEventListener('storage', updateCartCount);
      return () => {
        window.removeEventListener('storage', updateCartCount);
      };
    }
  }, [customer, cartItems]);

  // Guest cart functionality
  const getGuestCart = () => {
    return JSON.parse(localStorage.getItem("guestCart") || "[]");
  };

  const setGuestCart = (cart: any[]) => {
    localStorage.setItem("guestCart", JSON.stringify(cart));
  };

  const addToCartMutation = useMutation({
    mutationFn: async (productId: number) => {
      if (customer) {
        // Authenticated user - use database
        return await apiRequest("/api/shop/cart", "POST", {
          productId,
          quantity: 1,
        });
      } else {
        // Guest user - use localStorage
        const guestCart = getGuestCart();
        const existingItem = guestCart.find((item: any) => item.productId === productId);
        
        if (existingItem) {
          existingItem.quantity += 1;
        } else {
          guestCart.push({ productId, quantity: 1, id: Date.now() });
        }
        
        setGuestCart(guestCart);
        
        // Manually update cart count for guest users
        const totalCount = guestCart.reduce((total: number, item: any) => total + item.quantity, 0);
        setCartCount(totalCount);
        
        return { success: true };
      }
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: "Item has been added to your cart successfully.",
      });
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Filter and sort products
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           product.description?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = selectedCategory === "all" || product.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "name":
        default:
          return a.name.localeCompare(b.name);
      }
    });

  const handleAddToCart = (productId: number) => {
    addToCartMutation.mutate(productId);
  };

  if (productsLoading) {
    return (
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <div className="h-48 bg-gray-200 rounded-t-lg"></div>
              <CardHeader>
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="h-3 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-2/3"></div>
              </CardContent>
              <CardFooter>
                <div className="h-8 bg-gray-200 rounded w-full"></div>
              </CardFooter>
            </Card>
          ))}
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
              <MobileMenu 
                customer={customer} 
                cartCount={cartCount} 
                onLogout={logout} 
              />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">OLIVE YOUNG</h1>
            </div>
            
            {/* Search Bar */}
            <div className="hidden md:flex flex-1 max-w-lg mx-8">
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search for a product or brand..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 pr-4 py-2 w-full rounded-full border-gray-300 focus:border-black focus:ring-black"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              {/* Currency Selector */}
              <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                <SelectTrigger className="w-auto border-none shadow-none bg-transparent hover:bg-gray-100 dark:hover:bg-gray-700">
                  <div className="flex items-center space-x-1">
                    <span className="text-lg">{currentCurrency.flag}</span>
                    <SelectValue>
                      Eng ({currentCurrency.symbol})
                    </SelectValue>
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((currency) => (
                    <SelectItem key={currency.code} value={currency.code}>
                      <div className="flex items-center space-x-2">
                        <span className="text-lg">{currency.flag}</span>
                        <span>{currency.name} ({currency.symbol})</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {customer && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.location.href = "/shop/wishlist"}
                >
                  <Heart className="h-4 w-4 mr-2" />
                  Wishlist
                </Button>
              )}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.href = "/shop/cart"}
                className="relative"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Cart
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Button>
              
              {customer ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Welcome, {customer.name}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = "/shop/account"}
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
                    onClick={() => window.location.href = "/shop/login"}
                  >
                    Login
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => window.location.href = "/shop/register"}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Dynamic Banner Slider */}
      {activeSlides.length > 0 ? (
        <section className="relative overflow-hidden">
          <div className="relative h-96 md:h-[500px]">
            {activeSlides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-1000 ${
                  index === currentSlide ? 'opacity-100' : 'opacity-0'
                }`}
                onClick={() => handleBannerClick(slide.bannerUrl)}
                style={{ cursor: slide.bannerUrl ? 'pointer' : 'default' }}
              >
                {/* Desktop Image */}
                <img
                  src={slide.desktopImageUrl}
                  alt={slide.title}
                  className="w-full h-full object-cover hidden md:block"
                  onError={(e) => {
                    e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwMCIgaGVpZ2h0PSI0MDAiIHZpZXdCb3g9IjAgMCAxMjAwIDQwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjEyMDAiIGhlaWdodD0iNDAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik02MDAgMjAwSDU1MFYxODBINjAwVjIwMFpNNTc1IDIzMEg1NTBWMjEwSDU3NVYyMzBaTTYwMCAxNjBINTUwVjE0MEg2MDBWMTYWWGFIIGB0IjIxMjEzNDUiLyPgo8L3N2Zz4K';
                  }}
                />
                
                {/* Mobile Image */}
                <img
                  src={slide.mobileImageUrl}
                  alt={slide.title}
                  className="w-full h-full object-cover block md:hidden"
                  onError={(e) => {
                    e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAwIiBoZWlnaHQ9IjMwMCIgdmlld0JveD0iMCAwIDYwMCAzMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI2MDAiIGhlaWdodD0iMzAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0zMDAgMTUwSDI3NVYxMzVIMzAwVjE1MFpNMjg3LjUgMTcyLjVIMjc1VjE1N0gyODcuNVYxNzIuNVpNMzAwIDEyMkgyNzVWMTA3SDMwMFYxMjJawgfiigB0IjIxMjEzNDUiLz4KPC9zdmc+';
                  }}
                />
                
                {/* Overlay with title */}
                <div className="absolute inset-0 bg-black bg-opacity-30 flex items-center justify-center">
                  <div className="text-center text-white">
                    <h2 className="text-3xl md:text-5xl font-bold mb-4">{slide.title}</h2>
                    {slide.bannerUrl && (
                      <Button 
                        size="lg" 
                        className="bg-white text-gray-900 hover:bg-gray-100 font-semibold px-8 py-3"
                      >
                        Learn More
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            
            {/* Navigation arrows */}
            {activeSlides.length > 1 && (
              <>
                <button
                  onClick={prevSlide}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-2 transition-colors"
                >
                  <ChevronLeft className="h-6 w-6 text-white" />
                </button>
                <button
                  onClick={nextSlide}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/20 hover:bg-white/30 backdrop-blur-sm rounded-full p-2 transition-colors"
                >
                  <ChevronRight className="h-6 w-6 text-white" />
                </button>
                
                {/* Slide indicators */}
                <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2">
                  {activeSlides.map((_, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentSlide(index)}
                      className={`w-3 h-3 rounded-full transition-colors ${
                        index === currentSlide ? 'bg-white' : 'bg-white/50'
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      ) : (
        /* Fallback banner when no slides available */
        <section className="relative bg-gradient-to-r from-blue-600 to-purple-700 text-white">
          <div className="absolute inset-0 bg-black opacity-20"></div>
          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="text-center">
              <h2 className="text-4xl md:text-6xl font-bold mb-4">
                Welcome to E-Shop
              </h2>
              <p className="text-xl md:text-2xl mb-8 text-blue-100">
                Discover amazing products at unbeatable prices
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  size="lg" 
                  className="bg-white text-blue-600 hover:bg-gray-100 font-semibold px-8 py-3"
                  onClick={() => {
                    const productsSection = document.getElementById('products-section');
                    if (productsSection) {
                      productsSection.scrollIntoView({ behavior: 'smooth' });
                    }
                  }}
                >
                  Shop Now
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="border-2 border-white text-white hover:bg-white hover:text-blue-600 font-semibold px-8 py-3"
                  onClick={() => {
                    if (!customer) {
                      window.location.href = "/shop/register";
                    }
                  }}
                >
                  {customer ? "Explore Deals" : "Join Now"}
                </Button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Features highlight */}
      <section className="relative bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center mb-3">
                <ShoppingCart className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h3 className="font-semibold mb-2">Easy Shopping</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Simple and secure checkout process</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mb-3">
                <Star className="h-6 w-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <h3 className="font-semibold mb-2">Quality Products</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Carefully curated items for you</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-12 h-12 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mb-3">
                <Heart className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="font-semibold mb-2">Customer First</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Dedicated support and service</p>
            </div>
          </div>
        </div>
      </section>

      {/* Search and Filters */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.name}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="price-low">Price: Low to High</SelectItem>
              <SelectItem value="price-high">Price: High to Low</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Products Grid */}
        <div id="products-section">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-12">
              {searchTerm || selectedCategory !== "all" ? (
                <p className="text-gray-500 text-lg">No products found matching your criteria.</p>
              ) : (
                <p className="text-gray-500 text-lg">Loading products...</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {filteredProducts.map((product) => (
              <Card 
                key={product.id} 
                className="group hover:shadow-lg transition-shadow duration-200 cursor-pointer"
                onClick={() => window.location.href = `/shop/product/${product.id}`}
              >
                <div className="relative overflow-hidden rounded-t-lg">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 flex items-center justify-center">
                      <span className="text-gray-500 text-sm">No Image</span>
                    </div>
                  )}
                  
                  {product.stockQuantity <= 5 && product.stockQuantity > 0 && (
                    <Badge className="absolute top-2 left-2" variant="destructive">
                      Low Stock
                    </Badge>
                  )}
                  
                  {product.stockQuantity === 0 && (
                    <Badge className="absolute top-2 left-2" variant="secondary">
                      Out of Stock
                    </Badge>
                  )}
                </div>
                
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg line-clamp-1">{product.name}</CardTitle>
                  <CardDescription className="line-clamp-2">
                    {product.description ? 
                      product.description.replace(/<[^>]*>/g, '') || "No description available" 
                      : "No description available"
                    }
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="pb-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col">
                      {product.comparePrice && product.comparePrice > product.price ? (
                        <>
                          <div className="flex items-center space-x-2">
                            <span className="text-2xl font-bold text-primary">
                              {formatPrice(product.price)}
                            </span>
                            <span className="text-sm text-gray-500 line-through">
                              {formatPrice(product.comparePrice)}
                            </span>
                          </div>
                          <span className="text-xs text-green-600 font-medium">
                            Save {formatPrice(product.comparePrice - product.price)}
                          </span>
                        </>
                      ) : (
                        <span className="text-2xl font-bold text-primary">
                          {formatPrice(product.price)}
                        </span>
                      )}
                    </div>
                    {product.category && (
                      <Badge variant="outline">{product.category}</Badge>
                    )}
                  </div>
                  
                  <div className="flex items-center text-sm text-gray-500">
                    <span>Stock: {product.stockQuantity}</span>
                  </div>
                </CardContent>
                
                <CardFooter className="pt-2">
                  <Button
                    className="w-full"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleAddToCart(product.id);
                    }}
                    disabled={product.stockQuantity === 0 || addToCartMutation.isPending}
                  >
                    {addToCartMutation.isPending ? (
                      "Adding..."
                    ) : product.stockQuantity === 0 ? (
                      "Out of Stock"
                    ) : (
                      <>
                        <ShoppingCart className="h-4 w-4 mr-2" />
                        Add to Cart
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}