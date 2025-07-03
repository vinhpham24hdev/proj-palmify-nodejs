import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { ArrowLeft, Heart, ShoppingCart, Trash2, X } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Product } from "@shared/schema";

interface WishlistItem {
  id: number;
  customerId: string;
  productId: number;
  createdAt: string;
}

interface WishlistItemWithProduct extends WishlistItem {
  product: Product;
}

export default function Wishlist() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get customer from localStorage
  const customer = JSON.parse(localStorage.getItem("customer") || "null");

  // Fetch wishlist items using secure authenticated endpoint
  const { data: wishlistItems = [], isLoading, refetch } = useQuery<WishlistItem[]>({
    queryKey: ["/api/shop/wishlist"],
    enabled: !!customer,
  });

  // Fetch products to get product details
  const { data: allProducts = [] } = useQuery<Product[]>({
    queryKey: ["/api/shop/products"],
  });

  // Combine wishlist items with product details
  const wishlistWithProducts: WishlistItemWithProduct[] = wishlistItems
    .map(item => {
      const product = allProducts.find(p => p.id === item.productId);
      return product ? { ...item, product } : null;
    })
    .filter(Boolean) as WishlistItemWithProduct[];

  // Remove from wishlist
  const removeFromWishlistMutation = useMutation({
    mutationFn: async (wishlistItemId: number) => {
      return await apiRequest(`/api/shop/wishlist/${wishlistItemId}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/wishlist"] });
      refetch();
      toast({
        title: "Removed from Wishlist",
        description: "Item has been removed from your wishlist",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove item from wishlist",
        variant: "destructive",
      });
    },
  });

  // Clear entire wishlist
  const clearWishlistMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("/api/shop/wishlist/clear", "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shop/wishlist"] });
      refetch();
      toast({
        title: "Wishlist Cleared",
        description: "All items have been removed from your wishlist",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to clear wishlist",
        variant: "destructive",
      });
    },
  });

  // Add to cart from wishlist
  const addToCartMutation = useMutation({
    mutationFn: async ({ productId }: { productId: number }) => {
      if (customer) {
        return await apiRequest("/api/shop/cart", "POST", {
          productId,
          quantity: 1
        });
      } else {
        // Handle guest cart
        const guestCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
        const existingItem = guestCart.find((item: any) => item.productId === productId);
        
        if (existingItem) {
          existingItem.quantity += 1;
        } else {
          guestCart.push({
            id: Date.now(),
            productId,
            quantity: 1
          });
        }
        
        localStorage.setItem("guestCart", JSON.stringify(guestCart));
        return { success: true };
      }
    },
    onSuccess: () => {
      if (customer) {
        queryClient.invalidateQueries({ queryKey: ["/api/shop/cart"] });
      }
      toast({
        title: "Added to Cart",
        description: "Item has been added to your cart",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add item to cart",
        variant: "destructive",
      });
    },
  });

  if (!customer) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
        <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
          <Card className="text-center py-12">
            <CardContent>
              <Heart className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Please log in to view your wishlist
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Sign in to save your favorite items and access them anytime.
              </p>
              <Link href="/login">
                <Button>Sign In</Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <div className="bg-white dark:bg-gray-900 shadow-sm border-b">
        <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href="/shop">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Shop
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                  My Wishlist
                </h1>
                <p className="text-gray-600 dark:text-gray-400">
                  {wishlistWithProducts.length} {wishlistWithProducts.length === 1 ? 'item' : 'items'} saved
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              {wishlistWithProducts.length > 0 && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <X className="h-4 w-4 mr-2" />
                      Clear All
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Clear Wishlist</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to remove all {wishlistWithProducts.length} items from your wishlist? This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => clearWishlistMutation.mutate()}
                        disabled={clearWishlistMutation.isPending}
                      >
                        {clearWishlistMutation.isPending ? "Clearing..." : "Clear All"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <Link href="/shop/cart">
                <Button variant="outline">
                  <ShoppingCart className="h-4 w-4 mr-2" />
                  View Cart
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 lg:p-8">
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-4">
                  <div className="aspect-square bg-gray-200 dark:bg-gray-700 rounded-lg mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded"></div>
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-2/3"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : wishlistWithProducts.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <Heart className="h-16 w-16 mx-auto text-gray-400 mb-4" />
              <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
                Your wishlist is empty
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                Save items you love to your wishlist and they'll appear here.
              </p>
              <Link href="/shop">
                <Button>Start Shopping</Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistWithProducts.map((item) => (
              <Card key={item.id} className="group hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  {/* Product Image */}
                  <div className="aspect-square relative mb-4 overflow-hidden rounded-lg">
                    {item.product.imageUrl ? (
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 flex items-center justify-center">
                        <span className="text-gray-500">No Image</span>
                      </div>
                    )}
                    
                    {/* Remove from wishlist button */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removeFromWishlistMutation.mutate(item.id)}
                      disabled={removeFromWishlistMutation.isPending}
                      className="absolute top-2 right-2 bg-white/80 hover:bg-white text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>

                  {/* Product Details */}
                  <div className="space-y-2">
                    <h3 className="font-semibold text-gray-900 dark:text-white line-clamp-2">
                      {item.product.name}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                      {item.product.description ? 
                        item.product.description.replace(/<[^>]*>/g, '') 
                        : "No description available"
                      }
                    </p>
                    
                    {/* Price */}
                    <div className="flex items-center justify-between">
                      {item.product.comparePrice && item.product.comparePrice < item.product.price ? (
                        <div className="flex items-center space-x-2">
                          <span className="text-lg font-semibold text-gray-900 dark:text-white">
                            HK${item.product.comparePrice.toFixed(2)}
                          </span>
                          <span className="text-sm text-gray-500 line-through">
                            HK${item.product.price.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-lg font-semibold text-gray-900 dark:text-white">
                          HK${item.product.price.toFixed(2)}
                        </span>
                      )}
                    </div>

                    {/* Add to Cart Button */}
                    <Button
                      onClick={() => addToCartMutation.mutate({ productId: item.product.id })}
                      disabled={addToCartMutation.isPending || item.product.stockQuantity <= 0}
                      className="w-full mt-3"
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {item.product.stockQuantity <= 0 ? "Out of Stock" : "Add to Cart"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}