import { useState } from "react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ShoppingCart, Heart, Share2, Minus, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useFirebaseAuth } from "@/hooks/useFirebaseAuth";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function ProductDetail() {
  const { id } = useParams();
  const [quantity, setQuantity] = useState(1);
  const { toast } = useToast();
  const { user } = useFirebaseAuth();
  const queryClient = useQueryClient();

  // Sample products - in real app, this would come from Firebase
  const sampleProducts = [
    {
      id: "1",
      name: "Wireless Headphones",
      description: "High-quality wireless headphones with noise cancellation technology. Features 30-hour battery life, premium comfort padding, and crystal-clear audio quality. Perfect for music lovers, commuters, and professionals who need reliable audio equipment.",
      price: 199.99,
      stockQuantity: 25,
      category: "Electronics",
      imageUrl: null,
      isActive: true,
      features: [
        "30-hour battery life",
        "Active noise cancellation",
        "Bluetooth 5.0 connectivity",
        "Premium comfort padding",
        "Quick charge - 15 min for 3 hours playback"
      ],
      specifications: {
        "Driver Size": "40mm",
        "Frequency Response": "20Hz - 20kHz",
        "Impedance": "32 ohms",
        "Weight": "250g",
        "Connectivity": "Bluetooth 5.0, 3.5mm jack"
      }
    },
    {
      id: "2", 
      name: "Premium T-Shirt",
      description: "100% cotton premium t-shirt with comfortable fit and modern design. Made from sustainable organic cotton with pre-shrunk fabric to maintain size and shape after washing. Available in multiple colors and sizes.",
      price: 29.99,
      stockQuantity: 50,
      category: "Clothing",
      imageUrl: null,
      isActive: true,
      features: [
        "100% organic cotton",
        "Pre-shrunk fabric",
        "Comfortable regular fit",
        "Reinforced seams",
        "Machine washable"
      ],
      specifications: {
        "Material": "100% Organic Cotton",
        "Weight": "180 GSM",
        "Fit": "Regular",
        "Care": "Machine wash cold",
        "Origin": "Ethically sourced"
      }
    },
    {
      id: "3",
      name: "Smartphone Case", 
      description: "Protective case for smartphones with premium materials and military-grade protection. Features shock-absorbing corners, raised edges for screen protection, and wireless charging compatibility.",
      price: 24.99,
      stockQuantity: 100,
      category: "Electronics",
      imageUrl: null,
      isActive: true,
      features: [
        "Military-grade protection",
        "Shock-absorbing corners",
        "Raised edges for screen protection",
        "Wireless charging compatible",
        "Precise cutouts for all ports"
      ],
      specifications: {
        "Material": "TPU + Polycarbonate",
        "Protection": "Drop tested up to 10ft",
        "Compatibility": "Wireless charging",
        "Colors": "Black, Clear, Blue",
        "Warranty": "1 year"
      }
    }
  ];

  const product = sampleProducts.find(p => p.id === id);

  const addToCartMutation = useMutation({
    mutationFn: async ({ productId, quantity }: { productId: string; quantity: number }) => {
      const cartKey = user ? `cart_${user.uid}` : 'anonymous_cart';
      const existingCart = JSON.parse(localStorage.getItem(cartKey) || '[]');
      
      const existingItem = existingCart.find((item: any) => item.productId === productId);
      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        existingCart.push({ productId, quantity });
      }
      
      localStorage.setItem(cartKey, JSON.stringify(existingCart));
      return existingCart;
    },
    onSuccess: () => {
      toast({
        title: "Added to Cart",
        description: `${quantity} item(s) added to your cart successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ["cart"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = () => {
    if (product) {
      addToCartMutation.mutate({ productId: product.id, quantity });
    }
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Product Not Found</h1>
          <Link href="/shop">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Shop
            </Button>
          </Link>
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
            <Link href="/shop">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Shop
              </Button>
            </Link>
            
            <div className="flex items-center space-x-4">
              {user ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Welcome, {user.displayName || user.email}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = "/shop/cart"}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Cart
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
          <div className="aspect-square bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover rounded-lg"
              />
            ) : (
              <div className="text-center">
                <div className="w-24 h-24 bg-gray-200 dark:bg-gray-700 rounded-full mx-auto mb-4 flex items-center justify-center">
                  <span className="text-gray-500 text-2xl">📦</span>
                </div>
                <p className="text-gray-500">Product Image</p>
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="secondary">{product.category}</Badge>
                {product.stockQuantity <= 5 && (
                  <Badge variant="destructive">Low Stock</Badge>
                )}
              </div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                {product.name}
              </h1>
              <p className="text-2xl font-semibold text-primary mb-4">
                ${product.price.toFixed(2)}
              </p>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Stock */}
            <div className="flex items-center text-sm">
              <span className="text-gray-500">Stock: </span>
              <span className={`ml-2 font-medium ${
                product.stockQuantity > 10 ? 'text-green-600' : 
                product.stockQuantity > 0 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {product.stockQuantity > 0 ? `${product.stockQuantity} available` : 'Out of stock'}
              </span>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center space-x-4">
              <span className="text-sm font-medium">Quantity:</span>
              <div className="flex items-center border rounded-lg">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="px-4 py-2 text-center min-w-[3rem]">{quantity}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setQuantity(Math.min(product.stockQuantity, quantity + 1))}
                  disabled={quantity >= product.stockQuantity}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                className="flex-1"
                size="lg"
                onClick={handleAddToCart}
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
              <Button variant="outline" size="lg">
                <Heart className="h-4 w-4 mr-2" />
                Wishlist
              </Button>
              <Button variant="outline" size="lg">
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </Button>
            </div>

            {/* Features */}
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Features</h3>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {product.features.map((feature, index) => (
                    <li key={index} className="flex items-center">
                      <span className="w-2 h-2 bg-primary rounded-full mr-3"></span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Specifications */}
            <Card>
              <CardHeader>
                <h3 className="text-lg font-semibold">Specifications</h3>
              </CardHeader>
              <CardContent>
                <dl className="grid grid-cols-1 gap-2">
                  {Object.entries(product.specifications).map(([key, value]) => (
                    <div key={key} className="flex justify-between py-2 border-b border-gray-100 dark:border-gray-700 last:border-0">
                      <dt className="text-sm font-medium text-gray-500">{key}:</dt>
                      <dd className="text-sm text-gray-900 dark:text-white">{value}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}