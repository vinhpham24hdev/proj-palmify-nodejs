import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Package, MapPin, Plus, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus?: string;
  fulfilledQuantity?: number;
  product?: {
    name: string;
    sku?: string;
    images?: string[];
  };
}

interface Order {
  id: number;
  orderNumber: string;
  status: string;
  totalAmount: number;
  customerId: string;
  shippingAddress: {
    firstName: string;
    lastName: string;
    address: string;
    apartment?: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
    phone: string;
    email: string;
  };
  createdAt: string;
}

export default function FulfillOrder() {
  const [, params] = useRoute("/admin/orders/:orderId/fulfill");
  const [, setLocation] = useLocation();
  const orderId = params?.orderId;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [trackingNumber, setTrackingNumber] = useState("");
  const [shippingCarrier, setShippingCarrier] = useState("");
  const [notifyCustomer, setNotifyCustomer] = useState(true);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [fulfillQuantities, setFulfillQuantities] = useState<Record<number, number>>({});

  // Get order data
  const { data: order, isLoading: orderLoading } = useQuery<Order>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });

  // Get order items
  const { data: allOrderItems = [], isLoading: itemsLoading } = useQuery<OrderItem[]>({
    queryKey: [`/api/orders/${orderId}/items`],
    enabled: !!orderId,
  });

  // Filter out items that are already fully fulfilled
  const orderItems = useMemo(() => {
    return allOrderItems.filter(item => {
      if (item.fulfillmentStatus === 'fulfilled') return false;
      // Also filter out items where fulfilledQuantity equals total quantity
      if (item.fulfilledQuantity !== undefined && item.fulfilledQuantity >= item.quantity) return false;
      return true;
    });
  }, [allOrderItems]);

  // Get shipping method details - try regular shipping methods first
  const { data: shippingMethod } = useQuery({
    queryKey: [`/api/shipping-methods/${(order as any)?.shippingMethodId}`],
    enabled: !!(order as any)?.shippingMethodId,
  });

  // Get market shipping methods as fallback
  const { data: marketShippingMethods = [] } = useQuery({
    queryKey: ['/api/market-shipping-methods'],
    enabled: !!(order as any)?.shippingMethodId && !shippingMethod,
  });

  // Find the shipping method from market methods if regular method not found
  const actualShippingMethod = shippingMethod || 
    marketShippingMethods.find((method: any) => method.id === (order as any)?.shippingMethodId);

  // Get shipping carriers
  const shippingCarriers = [
    "DHL Express",
    "FedEx",
    "UPS",
    "USPS",
    "Hong Kong Post",
    "SF Express",
    "Other"
  ];

  // Select all items by default and set default fulfill quantities
  useEffect(() => {
    if (orderItems.length > 0) {
      setSelectedItems(new Set(orderItems.map(item => item.id)));
      // Set default fulfill quantities to the remaining unfulfilled quantity
      const defaultQuantities: Record<number, number> = {};
      orderItems.forEach(item => {
        const remainingQuantity = item.quantity - (item.fulfilledQuantity || 0);
        defaultQuantities[item.id] = remainingQuantity;
      });
      setFulfillQuantities(defaultQuantities);
    }
  }, [orderItems]);

  const fulfillmentMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest(`/api/orders/${orderId}/fulfill`, "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Items fulfilled successfully",
        description: "The selected items have been marked as fulfilled.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}/items`] });
      setLocation(`/admin/orders/${orderId}`);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to fulfill items. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFulfillItems = () => {
    // Get all order item IDs since we're fulfilling all items
    const allItemIds = orderItems.map(item => item.id);
    
    if (allItemIds.length === 0) {
      toast({
        title: "No items to fulfill",
        description: "There are no items in this order to fulfill.",
        variant: "destructive",
      });
      return;
    }

    const fulfillmentData = {
      itemIds: allItemIds,
      trackingNumber: trackingNumber.trim(),
      shippingCarrier: shippingCarrier,
      notifyCustomer,
      fulfillQuantities, // Include the quantities for each item
    };

    fulfillmentMutation.mutate(fulfillmentData);
  };

  const toggleItemSelection = (itemId: number) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const updateFulfillQuantity = (itemId: number, quantity: number) => {
    const maxQuantity = orderItems.find(item => item.id === itemId)?.quantity || 0;
    // Allow 0 and any value up to maxQuantity
    const validQuantity = Math.min(Math.max(0, quantity), maxQuantity);
    setFulfillQuantities(prev => ({
      ...prev,
      [itemId]: validQuantity
    }));
  };

  const getCountryName = (code: string): string => {
    const countries: { [key: string]: string } = {
      'HK': 'Hong Kong',
      'US': 'United States',
      'GB': 'United Kingdom',
      'AU': 'Australia',
      'CA': 'Canada',
      'MO': 'Macau',
      'CN': 'China',
      'JP': 'Japan',
      'SG': 'Singapore',
      'TW': 'Taiwan'
    };
    return countries[code] || code;
  };

  if (orderLoading || itemsLoading) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Order not found</h1>
          <Button onClick={() => setLocation("/admin/orders")}>Back to Orders</Button>
        </div>
      </div>
    );
  }

  // Calculate total quantity of selected items based on fulfill quantities
  const selectedItemsCount = orderItems
    .filter(item => selectedItems.has(item.id))
    .reduce((total, item) => total + (fulfillQuantities[item.id] || 0), 0);
  
  // Calculate total quantity of all items
  const totalItemsCount = orderItems.reduce((total, item) => total + item.quantity, 0);
  
  // Calculate how many items are being fulfilled (quantity > 0)
  const itemsBeingFulfilled = orderItems.filter(item => {
    const quantity = fulfillQuantities[item.id] !== undefined ? fulfillQuantities[item.id] : item.quantity;
    return quantity > 0;
  }).length;

  return (
    <div className="container mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setLocation(`/admin/orders/${orderId}`)}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          <span className="text-gray-600">#{order.orderNumber}</span>
          <span className="text-gray-400">›</span>
          <span className="font-semibold">Fulfill item</span>
        </div>
        <div className="ml-auto">
          <Button variant="outline">Print packing slip</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Fulfillment Status */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="secondary" 
                    className={
                      order.fulfillmentStatus === "fulfilled" 
                        ? "bg-green-100 text-green-800"
                        : order.fulfillmentStatus === "partially fulfilled"
                        ? "bg-orange-100 text-orange-800"
                        : "bg-gray-100 text-gray-800"
                    }
                  >
                    <Package className="h-3 w-3 mr-1" />
                    {order.fulfillmentStatus?.charAt(0).toUpperCase() + order.fulfillmentStatus?.slice(1) || "Unfulfilled"}
                  </Badge>
                  <span className="text-gray-600">#{order.orderNumber}</span>
                </div>
                <div className="text-right">
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-4">
                {orderItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      {item.product?.imageUrl || item.product?.imageGallery?.[0] ? (
                        <img 
                          src={item.product.imageUrl || item.product.imageGallery[0]} 
                          alt={item.product.name || "Product"} 
                          className="w-10 h-10 object-cover rounded"
                        />
                      ) : (
                        <Package className="h-6 w-6 text-gray-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.product?.name || `Product ${item.productId}`}</p>
                      <p className="text-sm text-gray-600">{item.product?.sku || item.productId}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">0 lb</p>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        {(() => {
                          const remainingQuantity = item.quantity - (item.fulfilledQuantity || 0);
                          return (
                            <>
                              <Input 
                                type="number" 
                                value={fulfillQuantities[item.id] !== undefined ? fulfillQuantities[item.id] : remainingQuantity} 
                                onChange={(e) => {
                                  const value = e.target.value;
                                  const numValue = value === '' ? 0 : parseInt(value);
                                  updateFulfillQuantity(item.id, isNaN(numValue) ? 0 : numValue);
                                }}
                                className="w-16 h-8 text-center"
                                min="0"
                                max={remainingQuantity}
                              />
                              <span className="text-sm text-gray-600">of {remainingQuantity}</span>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Tracking Information */}
          <Card>
            <CardHeader>
              <CardTitle>Tracking information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tracking-number">Tracking number</Label>
                  <Input
                    id="tracking-number"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="Enter tracking number"
                  />
                </div>
                <div>
                  <Label htmlFor="shipping-carrier">Shipping carrier</Label>
                  <Select value={shippingCarrier} onValueChange={setShippingCarrier}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select carrier" />
                    </SelectTrigger>
                    <SelectContent>
                      {shippingCarriers.map((carrier) => (
                        <SelectItem key={carrier} value={carrier}>
                          {carrier}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add another tracking number
              </Button>
            </CardContent>
          </Card>

          <div className="text-center">
            <p className="text-sm text-gray-600">
              Learn more about{" "}
              <a href="#" className="text-blue-600 hover:underline">
                fulfilling orders
              </a>
            </p>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Shipping address</span>
                <Button variant="ghost" size="sm">
                  <Edit className="h-4 w-4" />
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <p className="font-medium">
                  {order.shippingAddress.firstName} {order.shippingAddress.lastName}
                </p>
                <p>{order.shippingAddress.address}</p>
                {order.shippingAddress.apartment && (
                  <p>{order.shippingAddress.apartment}</p>
                )}
                <p>
                  {order.shippingAddress.city && `${order.shippingAddress.city}, `}
                  {order.shippingAddress.state} {order.shippingAddress.zipCode}
                </p>
                <p>{getCountryName(order.shippingAddress.country)}</p>
              </div>
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-gray-600">
                  The customer selected <strong>{actualShippingMethod?.name || 'Shipping'}</strong> at checkout
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm">
                {itemsBeingFulfilled} of {orderItems.length} items to fulfill
              </p>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="notify-customer"
                  checked={notifyCustomer}
                  onCheckedChange={(checked) => setNotifyCustomer(checked as boolean)}
                />
                <Label htmlFor="notify-customer" className="text-sm">
                  Send a{" "}
                  <a href="#" className="text-blue-600 hover:underline">
                    notification
                  </a>{" "}
                  to the customer
                </Label>
              </div>

              <Button 
                className="w-full" 
                onClick={handleFulfillItems}
                disabled={fulfillmentMutation.isPending}
              >
                {fulfillmentMutation.isPending ? "Fulfilling..." : "Fulfill items"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}