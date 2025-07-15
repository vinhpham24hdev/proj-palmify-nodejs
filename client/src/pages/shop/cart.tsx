import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowLeft } from "lucide-react";

interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  product?: any;
}

export default function ShopCart() {
  console.log("ShopCart render - rebuilding with safe patterns");
  
  // Safe customer state management
  const [customer, setCustomer] = useState<any>(null);
  const [guestCartItems, setGuestCartItems] = useState<CartItem[]>([]);
  
  // Initialize customer state once on mount
  useEffect(() => {
    try {
      const storedCustomer = localStorage.getItem("customer");
      if (storedCustomer && storedCustomer !== "null") {
        setCustomer(JSON.parse(storedCustomer));
      }
    } catch (error) {
      console.error("Error reading customer from localStorage:", error);
    }
  }, []);
  
  // Load guest cart items once on mount
  useEffect(() => {
    if (!customer) {
      try {
        const storedCart = localStorage.getItem("guestCart");
        if (storedCart) {
          const parsedCart = JSON.parse(storedCart);
          setGuestCartItems(parsedCart);
        }
      } catch (error) {
        console.error("Error reading guest cart from localStorage:", error);
      }
    }
  }, [customer]);

  // Fetch authenticated cart
  const { data: authCartItems = [], isLoading } = useQuery<CartItem[]>({
    queryKey: ["/api/shop/cart"],
    enabled: !!customer?.id,
  });

  // Determine which cart to display
  const cartItems = customer ? authCartItems : guestCartItems;
  const itemCount = cartItems.length;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/shop">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Continue Shopping
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Shopping Cart</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Your Cart ({itemCount} {itemCount === 1 ? 'item' : 'items'})</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Loading your cart...</p>
              </div>
            ) : cartItems.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground mb-4">Your cart is empty</p>
                <Link href="/shop">
                  <Button>Start Shopping</Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {cartItems.map((item, index) => (
                  <div key={`${item.id}-${index}`} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-medium">
                          {item.product?.name || `Product ${item.productId}`}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          Quantity: {item.quantity}
                        </p>
                        {item.product?.price && (
                          <p className="text-sm font-medium mt-1">
                            HK${(item.product.price * item.quantity).toFixed(2)}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                <div className="mt-6 pt-4 border-t">
                  <Link href="/shop/checkout">
                    <Button className="w-full">Proceed to Checkout</Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}