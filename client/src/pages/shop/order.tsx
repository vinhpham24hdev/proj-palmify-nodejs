import { useQuery } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Package, MapPin, CreditCard, Truck, Calendar } from "lucide-react";
import { useLocation } from "wouter";

export default function OrderDetails() {
  const [, params] = useRoute("/shop/order/:id");
  const [, setLocation] = useLocation();
  const orderId = params?.id;

  const { data: order, isLoading: orderLoading } = useQuery<any>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });

  const { data: orderItems = [], isLoading: itemsLoading } = useQuery<any[]>({
    queryKey: [`/api/orders/${orderId}/items`],
    enabled: !!orderId,
  });

  if (!orderId) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-red-500">Invalid order ID</p>
          <Button onClick={() => setLocation("/shop/account")} className="mt-4">
            Back to Account
          </Button>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300';
      case 'shipped':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300';
      case 'cancelled':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300';
      default:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300';
    }
  };

  const calculateItemTotal = (item: any) => {
    if (item.product && item.product.comparePrice && item.product.comparePrice < item.product.price) {
      return item.product.comparePrice * item.quantity;
    }
    return item.unitPrice * item.quantity;
  };

  const calculateItemsSubtotal = () => {
    return orderItems.reduce((total, item) => total + calculateItemTotal(item), 0);
  };

  if (orderLoading || itemsLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-red-500">Order not found</p>
          <Button onClick={() => setLocation("/shop/account")} className="mt-4">
            Back to Account
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <Button 
          variant="ghost" 
          onClick={() => setLocation("/shop/account")}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Account
        </Button>
        
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Order #{order.orderNumber || order.id}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Placed on {order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }) : "Unknown date"}
            </p>
          </div>
          <Badge className={getStatusColor(order.status)}>
            {order.status || "Pending"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Order Items */}
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Order Items
              </CardTitle>
              <CardDescription>
                {orderItems.length} item{orderItems.length !== 1 ? 's' : ''} in this order
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {orderItems.map((item, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 border rounded-lg">
                    {/* Product Image */}
                    <div className="flex-shrink-0">
                      {item.product?.imageUrl ? (
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="w-16 h-16 object-cover rounded-md"
                        />
                      ) : (
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-md flex items-center justify-center">
                          <Package className="h-8 w-8 text-gray-500" />
                        </div>
                      )}
                    </div>
                    
                    {/* Product Details */}
                    <div className="flex-1">
                      <h4 className="font-medium">{item.product?.name || "Unknown Product"}</h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Quantity: {item.quantity}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Unit Price: ${item.unitPrice.toFixed(2)}
                      </p>
                    </div>
                    
                    {/* Price */}
                    <div className="text-right">
                      {item.product && item.product.comparePrice && item.product.comparePrice < item.product.price ? (
                        <>
                          <div className="font-medium">
                            ${(item.product.comparePrice * item.quantity).toFixed(2)}
                          </div>
                          <div className="text-sm text-gray-500 line-through">
                            ${(item.product.price * item.quantity).toFixed(2)}
                          </div>
                        </>
                      ) : (
                        <div className="font-medium">
                          ${item.totalPrice.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="space-y-6">
          {/* Order Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>${calculateItemsSubtotal().toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>Free</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>${order.totalAmount?.toFixed(2) || "0.00"}</span>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.shippingAddress ? (
                <div className="space-y-1">
                  <p className="font-medium">
                    {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                  </p>
                  <p>{order.shippingAddress.address}</p>
                  {order.shippingAddress.apartment && (
                    <p>{order.shippingAddress.apartment}</p>
                  )}
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}
                  </p>
                  {order.shippingAddress.phone && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Phone: {order.shippingAddress.phone}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-gray-500">No shipping address available</p>
              )}
            </CardContent>
          </Card>

          {/* Order Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="h-5 w-5 mr-2" />
                Order Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span>Status</span>
                  <Badge className={getStatusColor(order.status)}>
                    {order.status || "Pending"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Order Date</span>
                  <span className="text-sm">
                    {order.createdAt ? new Date(order.createdAt).toLocaleDateString() : "Unknown"}
                  </span>
                </div>
                {order.updatedAt && order.updatedAt !== order.createdAt && (
                  <div className="flex items-center justify-between">
                    <span>Last Updated</span>
                    <span className="text-sm">
                      {new Date(order.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}