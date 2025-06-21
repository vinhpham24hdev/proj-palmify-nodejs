import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Package, User, Truck, CreditCard, MapPin, Calendar, DollarSign, ShoppingCart } from "lucide-react";
import type { OrderItem as BaseOrderItem, Product } from "@shared/schema";

type FulfillmentStatus = "unfulfilled" | "partially_fulfilled" | "fulfilled" | "restocked";

interface OrderDetail {
  id: number;
  orderNumber: string;
  status: string;
  fulfillmentStatus: FulfillmentStatus;
  totalAmount: number;
  customerId: number;
  shippingMethodId: number;
  paymentMethodId: number;
  shippingAddress: any;
  billingAddress: any;
  createdAt: string;
}

interface Customer {
  id: number;
  name: string;
  email: string;
}

interface ShippingMethod {
  id: number;
  name: string;
  price: number;
}

interface PaymentMethod {
  id: number;
  name: string;
}

interface OrderItemWithProduct extends BaseOrderItem {
  product?: Product;
}

const StatusBadge = ({ status }: { status: string }) => {
  const statusConfig = {
    pending: { color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100", label: "Pending" },
    processing: { color: "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100", label: "Processing" },
    shipped: { color: "bg-purple-100 text-purple-800 dark:bg-purple-800 dark:text-purple-100", label: "Shipped" },
    delivered: { color: "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100", label: "Delivered" },
    cancelled: { color: "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100", label: "Cancelled" },
    completed: { color: "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100", label: "Completed" },
  };

  const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

  return (
    <Badge className={`${config.color} font-medium flex items-center justify-center text-center`}>
      {config.label}
    </Badge>
  );
};

const FulfillmentStatusBadge = ({ status }: { status: FulfillmentStatus }) => {
  const statusConfig = {
    unfulfilled: { color: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100", label: "Unfulfilled" },
    partially_fulfilled: { color: "bg-orange-100 text-orange-800 dark:bg-orange-800 dark:text-orange-100", label: "Partially Fulfilled" },
    fulfilled: { color: "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100", label: "Fulfilled" },
    restocked: { color: "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100", label: "Restocked" },
  };

  const config = statusConfig[status] || statusConfig.unfulfilled;

  return (
    <Badge className={`${config.color} font-medium flex items-center justify-center text-center`}>
      {config.label}
    </Badge>
  );
};

export default function OrderDetail() {
  const [, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const orderId = parseInt(id);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: order, isLoading } = useQuery<OrderDetail>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });

  const { data: customer } = useQuery<Customer>({
    queryKey: [`/api/customers/${order?.customerId}`],
    enabled: !!order?.customerId,
  });

  const { data: shippingMethod } = useQuery<ShippingMethod>({
    queryKey: [`/api/shipping-methods/${order?.shippingMethodId}`],
    enabled: !!order?.shippingMethodId,
  });

  const { data: paymentMethod } = useQuery<PaymentMethod>({
    queryKey: [`/api/payment-methods/${order?.paymentMethodId}`],
    enabled: !!order?.paymentMethodId,
  });

  const { data: orderItems = [] } = useQuery<OrderItemWithProduct[]>({
    queryKey: [`/api/orders/${orderId}/items`],
    enabled: !!orderId,
    onSuccess: (data) => {
      console.log('Order items data:', data);
      if (data && data.length > 0) {
        console.log('First item structure:', Object.keys(data[0]));
        console.log('First item data:', data[0]);
      }
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (newStatus: string) => {
      return await apiRequest("PATCH", `/api/orders/${orderId}`, { status: newStatus });
    },
    onSuccess: () => {
      toast({
        title: "Order Updated",
        description: "Order status has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      setIsEditing(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update order status.",
        variant: "destructive",
      });
    },
  });

  const handleStatusUpdate = () => {
    if (selectedStatus && selectedStatus !== order?.status) {
      updateStatusMutation.mutate(selectedStatus);
    } else {
      setIsEditing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation("/orders")}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
        </div>
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Order Not Found</h2>
          <p className="text-gray-600 dark:text-gray-400">The order you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            onClick={() => setLocation("/orders")}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Order {order.orderNumber}</h1>
            <p className="text-gray-600 dark:text-gray-400">
              Placed on {new Date(order.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {isEditing ? (
            <>
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleStatusUpdate}
                disabled={updateStatusMutation.isPending}
              >
                {updateStatusMutation.isPending ? "Updating..." : "Save Changes"}
              </Button>
            </>
          ) : (
            <Button onClick={() => {
              setIsEditing(true);
              setSelectedStatus(order.status);
            }}>
              Edit Order
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Order Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="flex flex-col space-y-1">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Order Status</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="flex flex-col space-y-1">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Fulfillment Status</span>
                      <FulfillmentStatusBadge status={order.fulfillmentStatus} />
                    </div>
                    <div className="flex flex-col space-y-1">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Channel</span>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        order.channel === 'POS' 
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                          : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                      }`}>
                        {order.channel || 'Online'}
                      </span>
                    </div>
                  </div>
                  
                  {isEditing && (
                    <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="processing">Processing</SelectItem>
                        <SelectItem value="shipped">Shipped</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Last updated: {new Date(order.createdAt).toLocaleString()}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Order Summary
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>Order Number:</span>
                  <span className="font-medium">{order.orderNumber}</span>
                </div>
                
                <Separator />
                
                {/* Items Summary */}
                {orderItems.length > 0 ? (
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm text-gray-700 dark:text-gray-300">Items Purchased</h4>
                    {orderItems.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span className="text-gray-600 dark:text-gray-400">
                          {item.product?.name || `Product #${item.productId}`} × {item.quantity}
                        </span>
                        <span className="font-medium">
                          ${(() => {
                            try {
                              const unitPrice = typeof item.unitPrice === 'number' ? item.unitPrice : 0;
                              const quantity = typeof item.quantity === 'number' ? item.quantity : 0;
                              const totalPrice = typeof item.totalPrice === 'number' ? item.totalPrice : null;
                              
                              const calculatedTotal = totalPrice ?? (unitPrice * quantity);
                              return calculatedTotal.toFixed(2);
                            } catch (e) {
                              console.error('Price calculation error:', e, item);
                              return '0.00';
                            }
                          })()}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
                
                <Separator />
                
                {/* Price Breakdown */}
                <div className="space-y-2">
                  {/* Subtotal */}
                  {orderItems.length > 0 ? (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Subtotal:</span>
                      <span>${orderItems.reduce((total, item) => {
                        const itemTotal = typeof item.totalPrice === 'number' ? item.totalPrice : 
                          (typeof item.unitPrice === 'number' && typeof item.quantity === 'number') ? 
                          item.unitPrice * item.quantity : 0;
                        return total + itemTotal;
                      }, 0).toFixed(2)}</span>
                    </div>
                  ) : null}
                  
                  {/* Discount - Show if there's a discount code or amount */}
                  {(order.discountCode || (order.discountAmount && order.discountAmount > 0)) ? (
                    <div className="flex justify-between text-green-600 dark:text-green-400">
                      <span>
                        Discount {order.discountCode ? `(${order.discountCode})` : ''}:
                      </span>
                      <span>-${Number(order.discountAmount || 0).toFixed(2)}</span>
                    </div>
                  ) : null}
                  
                  {/* Shipping */}
                  {shippingMethod && (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Shipping ({shippingMethod.name}):</span>
                      <span>${Number(order.shippingAmount || shippingMethod.price || 0).toFixed(2)}</span>
                    </div>
                  )}
                  
                  {/* Tax */}
                  {order.taxAmount && order.taxAmount > 0 ? (
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Tax:</span>
                      <span>${Number(order.taxAmount).toFixed(2)}</span>
                    </div>
                  ) : null}
                </div>
                
                <Separator />
                
                {/* Total */}
                <div className="flex justify-between">
                  <span className="font-bold text-lg">Total:</span>
                  <span className="font-bold text-lg">${Number(order.totalAmount || 0).toFixed(2)}</span>
                </div>
                
                <Separator />
                
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Order Date:</span>
                  <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600 dark:text-gray-400">Order Time:</span>
                  <span>{new Date(order.createdAt).toLocaleTimeString()}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Items Purchased */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShoppingCart className="h-5 w-5 mr-2" />
                Items Purchased
              </CardTitle>
            </CardHeader>
            <CardContent>
              {orderItems.length > 0 ? (
                <div className="space-y-4">
                  {orderItems.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-lg flex items-center justify-center">
                          <Package className="h-6 w-6 text-gray-400" />
                        </div>
                        <div>
                          <p className="font-medium">{item.product.name}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            SKU: {item.product.sku}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">${Number(item.unitPrice || 0).toFixed(2)} × {item.quantity}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Total: ${Number(item.totalPrice || (item.unitPrice || 0) * (item.quantity || 0)).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                  <Separator />
                  <div className="flex justify-between items-center pt-2">
                    <span className="font-medium">Items Total:</span>
                    <span className="font-bold text-lg">
                      ${orderItems.reduce((total, item) => total + Number(item.totalPrice || (item.unitPrice || 0) * (item.quantity || 0)), 0).toFixed(2)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-gray-600 dark:text-gray-400">No items found for this order.</p>
              )}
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
              {order.shippingAddress && (
                <div className="space-y-1">
                  <p className="font-medium">{customer?.name || "Customer"}</p>
                  <p>{order.shippingAddress.street}</p>
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zipCode}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Billing Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="h-5 w-5 mr-2" />
                Billing Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              {order.billingAddress && (
                <div className="space-y-1">
                  <p className="font-medium">{customer?.name || "Customer"}</p>
                  <p>{order.billingAddress.street}</p>
                  <p>
                    {order.billingAddress.city}, {order.billingAddress.state} {order.billingAddress.zipCode}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="h-5 w-5 mr-2" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent>
              {customer ? (
                <div className="space-y-2">
                  <p className="font-medium">{customer.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{customer.email}</p>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full mt-2"
                    onClick={() => setLocation(`/customers/${customer.id}`)}
                  >
                    View Customer
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400">Loading customer info...</p>
              )}
            </CardContent>
          </Card>

          {/* Shipping Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Truck className="h-5 w-5 mr-2" />
                Shipping
              </CardTitle>
            </CardHeader>
            <CardContent>
              {shippingMethod ? (
                <div className="space-y-2">
                  <p className="font-medium">{shippingMethod.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    ${Number(shippingMethod.price || 0).toFixed(2)}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400">Loading shipping info...</p>
              )}
            </CardContent>
          </Card>

          {/* Payment Method */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <CreditCard className="h-5 w-5 mr-2" />
                Payment
              </CardTitle>
            </CardHeader>
            <CardContent>
              {paymentMethod ? (
                <div className="space-y-2">
                  <p className="font-medium">{paymentMethod.name}</p>
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    Paid
                  </Badge>
                </div>
              ) : (
                <p className="text-sm text-gray-600 dark:text-gray-400">Loading payment info...</p>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full">
                Print Receipt
              </Button>
              <Button variant="outline" className="w-full">
                Send Email Update
              </Button>
              <Button variant="outline" className="w-full">
                Refund Order
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}