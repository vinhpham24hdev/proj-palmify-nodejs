import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, ShoppingCart, Star, Heart, Minus, Plus, LogOut, AlertTriangle, XCircle, Clock } from "lucide-react";
import { Product } from "@shared/schema";
import { useShopAuth } from "@/hooks/useShopAuth";

export default function ProductDetail() {
  const [quantity, setQuantity] = useState(1);
  const [cartCount, setCartCount] = useState(0);
  const [, params] = useRoute("/shop/product/:id");
  const productId = params?.id ? parseInt(params.id) : null;
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { logout } = useShopAuth();
  
  // Get customer from localStorage
  const customer = JSON.parse(localStorage.getItem("customer") || "null");

  const { data: product, isLoading } = useQuery<Product>({
    queryKey: [`/api/shop/products/${productId}`],
    enabled: !!productId,
  });

  // Guest cart functionality
  const getGuestCart = () => {
    return JSON.parse(localStorage.getItem("guestCart") || "[]");
  };

  const setGuestCart = (cart: any[]) => {
    localStorage.setItem("guestCart", JSON.stringify(cart));
  };

  // Update cart count on component mount and when localStorage changes
  useEffect(() => {
    const updateCartCount = () => {
      if (!customer) {
        const guestCart = getGuestCart();
        const count = guestCart.reduce((total: number, item: any) => total + item.quantity, 0);
        setCartCount(count);
      }
    };
    
    updateCartCount();
    
    // Listen for localStorage changes
    window.addEventListener('storage', updateCartCount);
    
    return () => {
      window.removeEventListener('storage', updateCartCount);
    };
  }, [customer]);

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      if (customer) {
        // Authenticated user - use database
        return await apiRequest("/api/shop/cart", "POST", {
          productId: productId,
          quantity: quantity,
        });
      } else {
        // Guest user - use localStorage
        const guestCart = getGuestCart();
        const existingItem = guestCart.find((item: any) => item.productId === productId);
        
        if (existingItem) {
          existingItem.quantity += quantity;
        } else {
          guestCart.push({ productId, quantity, id: Date.now() });
        }
        
        setGuestCart(guestCart);
        return { success: true };
      }
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: `${quantity} item(s) added to your cart successfully.`,
      });
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      } else {
        // Update cart count for guest users
        const guestCart = getGuestCart();
        const count = guestCart.reduce((total: number, item: any) => total + item.quantity, 0);
        setCartCount(count);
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

  const handleQuantityChange = (change: number) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= (product?.stockQuantity || 0)) {
      setQuantity(newQuantity);
    }
  };

  const handleAddToCart = () => {
    addToCartMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <header className="bg-white dark:bg-gray-800 shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <Button
                variant="ghost"
                onClick={() => window.history.back()}
                className="flex items-center space-x-2"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Shop</span>
              </Button>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">E-Shop</h1>
            </div>
          </div>
        </header>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="h-96 bg-gray-200 rounded-lg"></div>
              <div className="space-y-4">
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                <div className="h-20 bg-gray-200 rounded"></div>
                <div className="h-10 bg-gray-200 rounded w-1/3"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Product Not Found</h2>
          <Button onClick={() => window.location.href = "/shop"}>
            Return to Shop
          </Button>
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
            <Button
              variant="ghost"
              onClick={() => window.location.href = "/shop"}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Shop</span>
            </Button>
            
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">E-Shop</h1>
            
            <div className="flex items-center space-x-4">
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

      {/* Product Detail */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Image */}
          <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 flex items-center justify-center">
                <span className="text-gray-500 text-lg">No Image Available</span>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                  {product.name}
                </h1>
                <Button variant="ghost" size="sm">
                  <Heart className="h-5 w-5" />
                </Button>
              </div>
              
              <div className="flex items-center space-x-4 mb-4">
                <div className="flex flex-col">
                  {product.comparePrice && product.comparePrice > product.price ? (
                    <>
                      <div className="flex items-center space-x-3">
                        <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                          HK${product.price.toFixed(2)}
                        </span>
                        <span className="text-lg text-gray-500 line-through">
                          HK${product.comparePrice.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge variant="destructive" className="text-xs">
                          Save HK${(product.comparePrice - product.price).toFixed(2)}
                        </Badge>
                      </div>
                    </>
                  ) : (
                    <span className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                      HK${product.price.toFixed(2)}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {product.category && (
                    <Badge variant="secondary">{product.category}</Badge>
                  )}
                  {product.subcategory && (
                    <Badge variant="outline">{product.subcategory}</Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2 mb-4">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < 4 ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-600 dark:text-gray-400">(4.0) 127 reviews</span>
              </div>

              {/* Stock status indicators */}
              {product.stockAvailable > 0 && product.stockAvailable <= 5 && (
                <Badge variant="destructive" className="mb-4">
                  Only {product.stockAvailable} left in stock
                </Badge>
              )}
              
              {/* Backorder messaging for continue selling products */}
              {product.stockAvailable <= 0 && product.continueSelling && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-orange-600" />
                    <div>
                      <p className="font-medium text-orange-800">Available on Backorder</p>
                      <p className="text-sm text-orange-600">
                        This item is currently out of stock but you can still order it. 
                        We'll ship it as soon as it's available.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Out of stock for products without continue selling */}
              {product.stockAvailable <= 0 && !product.continueSelling && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <div className="flex items-center gap-2">
                    <XCircle className="w-5 h-5 text-red-600" />
                    <div>
                      <p className="font-medium text-red-800">Out of Stock</p>
                      <p className="text-sm text-red-600">
                        This item is currently unavailable.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Description
              </h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                {product.description ? 
                  product.description.replace(/<[^>]*>/g, '') || "No description available for this product."
                  : "No description available for this product."
                }
              </p>
            </div>

            <Separator />

            {/* Quantity and Add to Cart */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-900 dark:text-white mb-2 block">
                  Quantity
                </label>
                <div className="flex items-center space-x-3">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuantityChange(1)}
                    disabled={!product.continueSelling && quantity >= (product.stockAvailable || 0)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="flex space-x-4">
                <Button
                  className="flex-1"
                  size="lg"
                  onClick={handleAddToCart}
                  disabled={
                    (product.stockAvailable <= 0 && !product.continueSelling) || 
                    addToCartMutation.isPending
                  }
                >
                  {addToCartMutation.isPending ? (
                    "Adding..."
                  ) : (product.stockAvailable <= 0 && !product.continueSelling) ? (
                    "Out of Stock"
                  ) : (product.stockAvailable <= 0 && product.continueSelling) ? (
                    <>
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Add to Backorder
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      Add to Cart
                    </>
                  )}
                </Button>
                
                <Button variant="outline" size="lg">
                  Buy Now
                </Button>
              </div>
            </div>

            <Separator />

            {/* Product Details */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Product Details
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">SKU:</span>
                  <span className="font-medium">{product.sku}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Category:</span>
                  <span className="font-medium">{product.category || "Uncategorized"}</span>
                </div>
                {product.subcategory && (
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Subcategory:</span>
                    <span className="font-medium">{product.subcategory}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Availability:</span>
                  <span className={`font-medium ${product.stockQuantity > 0 ? "text-green-600" : "text-red-600"}`}>
                    {product.stockQuantity > 0 ? "In Stock" : "Out of Stock"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}