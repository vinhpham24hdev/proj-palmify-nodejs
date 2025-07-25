import { useRoute, useLocation } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Package, User, MapPin, CreditCard, Truck, Calendar, DollarSign, Plus, X, ChevronDown } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Link } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface FulfillmentBatchItem {
  id: number;
  batchId: number;
  orderItemId: number;
  quantityFulfilled: number;
  createdAt: string;
}

interface FulfillmentBatch {
  id: number;
  orderId: number;
  batchIdentifier: string;
  trackingNumber?: string;
  shippingCarrier?: string;
  notifyCustomer: boolean;
  status: string;
  itemsCount: number;
  totalQuantity: number;
  createdAt: string;
  updatedAt: string;
  items: FulfillmentBatchItem[];
}

interface Order {
  id: number;
  customerId: string;
  orderNumber: string;
  status: string;
  fulfillmentStatus: string;
  subtotalAmount: number;
  discountAmount: number;
  shippingAmount: number;
  taxAmount: number;
  finalTotal: number;
  createdAt: string;
  paymentMethodId?: number;
  shippingMethodId?: number;
  paymentMethod?: {
    id: number;
    name: string;
    type: string;
    isActive: boolean;
  };
  shippingMethod?: {
    id: number;
    name: string;
    price: number;
    isActive: boolean;
  };
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address: string;
    apartment?: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
    phone: string;
    email: string;
  } | null;
  billingAddress?: {
    firstName: string;
    lastName: string;
    address: string;
    apartment?: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
    phone: string;
    email: string;
  } | null;
}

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

interface Customer {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  totalOrders?: number;
}

// Country code to name mapping
const getCountryName = (countryCode: string): string => {
  const countryMap: Record<string, string> = {
    'HK': 'Hong Kong',
    'US': 'United States',
    'CA': 'Canada',
    'GB': 'United Kingdom',
    'AU': 'Australia',
    'DE': 'Germany',
    'FR': 'France',
    'JP': 'Japan',
    'CN': 'China',
    'SG': 'Singapore',
    'MY': 'Malaysia',
    'TH': 'Thailand',
    'PH': 'Philippines',
    'ID': 'Indonesia',
    'VN': 'Vietnam',
    'KR': 'South Korea',
    'TW': 'Taiwan',
    'IN': 'India',
    'NZ': 'New Zealand',
    'MX': 'Mexico',
    'BR': 'Brazil',
    'AR': 'Argentina',
    'CL': 'Chile',
    'CO': 'Colombia',
    'PE': 'Peru',
    'EC': 'Ecuador',
    'UY': 'Uruguay',
    'PY': 'Paraguay',
    'BO': 'Bolivia',
    'VE': 'Venezuela',
    'GY': 'Guyana',
    'SR': 'Suriname',
    'GF': 'French Guiana',
    'IT': 'Italy',
    'ES': 'Spain',
    'PT': 'Portugal',
    'NL': 'Netherlands',
    'BE': 'Belgium',
    'LU': 'Luxembourg',
    'CH': 'Switzerland',
    'AT': 'Austria',
    'DK': 'Denmark',
    'SE': 'Sweden',
    'NO': 'Norway',
    'FI': 'Finland',
    'IS': 'Iceland',
    'IE': 'Ireland',
    'PL': 'Poland',
    'CZ': 'Czech Republic',
    'SK': 'Slovakia',
    'HU': 'Hungary',
    'RO': 'Romania',
    'BG': 'Bulgaria',
    'HR': 'Croatia',
    'SI': 'Slovenia',
    'EE': 'Estonia',
    'LV': 'Latvia',
    'LT': 'Lithuania',
    'RU': 'Russia',
    'UA': 'Ukraine',
    'BY': 'Belarus',
    'MD': 'Moldova',
    'GE': 'Georgia',
    'AM': 'Armenia',
    'AZ': 'Azerbaijan',
    'KZ': 'Kazakhstan',
    'UZ': 'Uzbekistan',
    'TM': 'Turkmenistan',
    'KG': 'Kyrgyzstan',
    'TJ': 'Tajikistan',
    'MN': 'Mongolia',
    'TR': 'Turkey',
    'GR': 'Greece',
    'CY': 'Cyprus',
    'MT': 'Malta',
    'AL': 'Albania',
    'BA': 'Bosnia and Herzegovina',
    'RS': 'Serbia',
    'ME': 'Montenegro',
    'MK': 'North Macedonia',
    'XK': 'Kosovo',
    'ZA': 'South Africa',
    'EG': 'Egypt',
    'MA': 'Morocco',
    'TN': 'Tunisia',
    'DZ': 'Algeria',
    'LY': 'Libya',
    'SD': 'Sudan',
    'ET': 'Ethiopia',
    'KE': 'Kenya',
    'UG': 'Uganda',
    'TZ': 'Tanzania',
    'RW': 'Rwanda',
    'BI': 'Burundi',
    'DJ': 'Djibouti',
    'SO': 'Somalia',
    'ER': 'Eritrea',
    'SS': 'South Sudan',
    'TD': 'Chad',
    'CF': 'Central African Republic',
    'CM': 'Cameroon',
    'GQ': 'Equatorial Guinea',
    'GA': 'Gabon',
    'CG': 'Republic of the Congo',
    'CD': 'Democratic Republic of the Congo',
    'AO': 'Angola',
    'ZM': 'Zambia',
    'ZW': 'Zimbabwe',
    'BW': 'Botswana',
    'NA': 'Namibia',
    'SZ': 'Eswatini',
    'LS': 'Lesotho',
    'MW': 'Malawi',
    'MZ': 'Mozambique',
    'MG': 'Madagascar',
    'MU': 'Mauritius',
    'SC': 'Seychelles',
    'KM': 'Comoros',
    'CV': 'Cape Verde',
    'ST': 'São Tomé and Príncipe',
    'GH': 'Ghana',
    'NG': 'Nigeria',
    'BJ': 'Benin',
    'TG': 'Togo',
    'BF': 'Burkina Faso',
    'CI': 'Côte d\'Ivoire',
    'LR': 'Liberia',
    'SL': 'Sierra Leone',
    'GN': 'Guinea',
    'GW': 'Guinea-Bissau',
    'SN': 'Senegal',
    'GM': 'Gambia',
    'ML': 'Mali',
    'MR': 'Mauritania',
    'NE': 'Niger'
  };
  
  return countryMap[countryCode] || countryCode;
};

export default function OrderDetail() {
  const [, params] = useRoute("/admin/orders/:orderId");
  const [, setLocation] = useLocation();
  const orderId = params?.orderId;
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Add tracking dialog state
  const [showAddTrackingDialog, setShowAddTrackingDialog] = useState(false);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [trackingNumbers, setTrackingNumbers] = useState([{ id: 1, value: '' }]);
  const [shippingCarrier, setShippingCarrier] = useState('');
  const [sendNotification, setSendNotification] = useState(true);

  // Handler functions for add tracking dialog
  const handleOpenAddTrackingDialog = (batchId: number) => {
    setSelectedBatchId(batchId);
    setTrackingNumbers([{ id: 1, value: '' }]);
    setShippingCarrier('');
    setSendNotification(true);
    setShowAddTrackingDialog(true);
  };

  const handleCloseAddTrackingDialog = () => {
    setShowAddTrackingDialog(false);
    setSelectedBatchId(null);
    setTrackingNumbers([{ id: 1, value: '' }]);
    setShippingCarrier('');
    setSendNotification(true);
  };

  const handleAddTrackingNumber = () => {
    const newId = Math.max(...trackingNumbers.map(t => t.id)) + 1;
    setTrackingNumbers([...trackingNumbers, { id: newId, value: '' }]);
  };

  const handleTrackingNumberChange = (id: number, value: string) => {
    setTrackingNumbers(trackingNumbers.map(t => 
      t.id === id ? { ...t, value } : t
    ));
  };

  const handleSaveTracking = async () => {
    if (!selectedBatchId) return;
    
    const trackingData = {
      trackingNumber: trackingNumbers[0]?.value || '', // Use first tracking number
      shippingCarrier,
      notifyCustomer: sendNotification
    };
    
    try {
      await apiRequest(`/api/orders/${orderId}/fulfillment-batches/${selectedBatchId}`, 'PATCH', trackingData);
      
      // Refresh fulfillment batches data
      queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}/fulfillment-batches`] });
      
      handleCloseAddTrackingDialog();
    } catch (error) {
      console.error('Error saving tracking:', error);
      // TODO: Show error message to user
    }
  };

  const { data: orderResponse, isLoading: orderLoading } = useQuery({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });
  
  const order = orderResponse?.order;
  const orderItems = orderResponse?.items || []; // Get items from main response
  const calculation = orderResponse?.calculation;
  const shippingAddress = orderResponse?.shippingAddress;
  const billingAddress = orderResponse?.billingAddress;
  const actualShippingMethodFromAPI = orderResponse?.shippingMethod;
  const appliedDiscounts = orderResponse?.appliedDiscounts || [];

  const { data: fulfillmentBatches = [], isLoading: batchesLoading } = useQuery<FulfillmentBatch[]>({
    queryKey: [`/api/orders/${orderId}/fulfillment-batches`],
    enabled: !!orderId,
  });

  // Get payment method details
  // Payment method data comes directly from API response now
  // const { data: paymentMethod } = useQuery({
  //   queryKey: [`/api/payment-methods/${order?.paymentMethodId}`],
  //   enabled: !!order?.paymentMethodId,
  // });

  // Use shipping method from API response directly (it's already included)
  const actualShippingMethod = actualShippingMethodFromAPI;

  // Payment method should come from order data directly now
  const actualPaymentMethod = order?.paymentMethod;

  // Debug logging - will remove after fixing
  console.log('Order response structure:', { 
    hasOrder: !!order,
    hasItems: !!orderItems?.length,
    hasShippingMethod: !!actualShippingMethod,
    hasShippingAddress: !!shippingAddress,
    paymentMethod: order?.paymentMethod,
    actualPaymentMethod: actualPaymentMethod
  });

  // Generate payment method display - handle both string and object formats
  const paymentMethodDisplay = (() => {
    if (typeof actualPaymentMethod === 'string') {
      // Payment method is a string (like "Stripe")
      return {
        name: actualPaymentMethod,
        type: actualPaymentMethod.toLowerCase() === 'stripe' ? 'integration' : 'manual'
      };
    } else if (actualPaymentMethod && typeof actualPaymentMethod === 'object') {
      // Payment method is an object
      return actualPaymentMethod;
    } else {
      // Fallback when no payment method
      return {
        name: order?.paymentMethodId ? `Payment Method #${order.paymentMethodId}` : "Not specified",
        type: "unknown"
      };
    }
  })();

  const { data: customer, isLoading: customerLoading } = useQuery<Customer>({
    queryKey: [`/api/customers/${order?.customerId}`],
    enabled: !!order?.customerId,
  });

  if (orderLoading) {
    return (
      <div className="px-6 py-6 space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded mb-4"></div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <div className="h-64 bg-gray-200 rounded"></div>
              <div className="h-48 bg-gray-200 rounded"></div>
            </div>
            <div className="space-y-6">
              <div className="h-32 bg-gray-200 rounded"></div>
              <div className="h-48 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="px-6 py-6 text-center py-12">
        <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h2>
        <p className="text-gray-600 mb-6">The order you're looking for doesn't exist or has been removed.</p>
        <Link href="/admin/orders">
          <Button>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const getStatusColor = (status: string | null | undefined) => {
    if (!status) return 'bg-gray-100 text-gray-800';
    
    switch (status.toLowerCase()) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'refunded':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const getFulfillmentColor = (status: string | null | undefined) => {
    if (!status) return 'bg-yellow-100 text-yellow-800';
    
    switch (status.toLowerCase()) {
      case 'fulfilled':
        return 'bg-green-100 text-green-800';
      case 'partially fulfilled':
      case 'partial':
        return 'bg-orange-100 text-orange-800';
      case 'unfulfilled':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  // Calculate actual fulfillment status based on order items
  const calculateFulfillmentStatus = () => {
    if (!orderItems || orderItems.length === 0) {
      return order.fulfillmentStatus || 'unfulfilled';
    }

    const totalItems = orderItems.length;
    const fulfilledItems = orderItems.filter(item => 
      item.fulfillmentStatus === 'fulfilled' || 
      (item.fulfilledQuantity && item.fulfilledQuantity >= item.quantity)
    ).length;
    const unfulfilledItems = orderItems.filter(item => 
      item.fulfillmentStatus === 'unfulfilled' || 
      item.fulfillmentStatus === 'pending' || 
      !item.fulfillmentStatus ||
      !item.fulfilledQuantity ||
      item.fulfilledQuantity < item.quantity
    ).length;

    if (fulfilledItems === totalItems) {
      return 'fulfilled';
    } else if (fulfilledItems > 0 && unfulfilledItems > 0) {
      return 'Partially fulfilled';
    } else {
      return 'unfulfilled';
    }
  };

  const actualFulfillmentStatus = calculateFulfillmentStatus();

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Header - Matching the provided design */}
      <div className="bg-white border-b">
        <div className="flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <Link href="/admin/orders">
              <Button variant="ghost" size="sm" className="text-gray-600 hover:text-gray-800">
                <ArrowLeft className="h-4 w-4 mr-1" />
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">#</span>
              <h1 className="text-lg font-semibold text-gray-900">{order.orderNumber}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={getStatusColor(order.status)}>
                {order.status === 'paid' ? 'Paid' : (order.status || 'Unknown')}
              </Badge>
              <Badge className={getFulfillmentColor(actualFulfillmentStatus)} variant="outline">
                {actualFulfillmentStatus}
              </Badge>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              Refund
            </Button>
            <Button variant="outline" size="sm">
              Edit
            </Button>
            <Button variant="outline" size="sm">
              Print
            </Button>
            <Button variant="outline" size="sm">
              More actions
            </Button>
          </div>
        </div>
        <div className="pb-3 ml-11">
          <p className="text-sm text-gray-600">
            {new Date(order.createdAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric'
            })} at {new Date(order.createdAt).toLocaleTimeString('en-US', {
              hour: 'numeric',
              minute: '2-digit',
              hour12: true
            })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">


          {/* Fulfillment Batches - Display each batch in separate cards */}
          {fulfillmentBatches.map((batch) => (
            <Card key={batch.id}>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={
                      batch.status === "fulfilled" 
                        ? "bg-green-50 text-green-700 border-green-200 text-sm px-3 py-1"
                        : batch.status === "shipped"
                        ? "bg-blue-50 text-blue-700 border-blue-200 text-sm px-3 py-1"
                        : "bg-gray-50 text-gray-700 border-gray-200 text-sm px-3 py-1"
                    }
                  >
                    <Package className="h-3 w-3 mr-1" />
                    {batch.status.charAt(0).toUpperCase() + batch.status.slice(1)} ({batch.itemsCount})
                  </Badge>
                  <span className="text-sm text-gray-500">#{order.orderNumber}-{batch.batchIdentifier}</span>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-3 mb-4">
                  <div className="text-sm text-gray-600">
                    <p className="font-medium text-gray-700">{batch.status.charAt(0).toUpperCase() + batch.status.slice(1)}</p>
                    <p>{new Date(batch.updatedAt || batch.createdAt).toLocaleDateString('en-US', { 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric',
                      timeZone: 'UTC'
                    })}</p>
                  </div>
                  
                  {batch.trackingNumber && (
                    <div className="text-sm text-gray-600">
                      <p className="font-medium text-gray-700">{batch.shippingCarrier || 'Tracking'} number</p>
                      <a href="#" className="text-blue-600 hover:text-blue-800 underline">{batch.trackingNumber}</a>
                    </div>
                  )}
                </div>

                {/* Batch Items */}
                <div className="space-y-3">
                  {batch.items.map((batchItem) => {
                    const orderItem = orderItems?.find(item => item.id === batchItem.orderItemId);
                    if (!orderItem) return null;
                    
                    return (
                      <div key={batchItem.id} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 rounded border flex items-center justify-center flex-shrink-0 relative overflow-hidden">
                            {(() => {
                              const imageUrl = orderItem.product?.imageUrl || orderItem.product?.imageGallery?.[0];
                              const productName = orderItem.product?.name || `Product ${orderItem.productId}`;
                              const fallbackLetter = productName.charAt(0).toUpperCase() || 'P';
                              
                              if (imageUrl) {
                                return (
                                  <>
                                    <img
                                      src={imageUrl}
                                      alt={productName}
                                      className="w-full h-full object-cover rounded absolute inset-0"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        const fallback = e.currentTarget.nextElementSibling;
                                        if (fallback) {
                                          (fallback as HTMLElement).style.display = 'flex';
                                        }
                                      }}
                                    />
                                    <div 
                                      className="absolute inset-0 flex items-center justify-center text-lg font-bold text-gray-400 bg-gray-100"
                                      style={{ display: 'none' }}
                                    >
                                      {fallbackLetter}
                                    </div>
                                  </>
                                );
                              } else {
                                return (
                                  <span className="text-lg font-bold text-gray-400">
                                    {fallbackLetter}
                                  </span>
                                );
                              }
                            })()}
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {orderItem.product?.name || `Product ${orderItem.productId}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-gray-600">${orderItem.unitPrice?.toFixed(2) || '0.00'}</span>
                          <span className="text-gray-400">×</span>
                          <span className="text-gray-600">{batchItem.quantityFulfilled}</span>
                          <span className="font-medium text-gray-900 min-w-[60px] text-right">
                            ${((orderItem.unitPrice || 0) * batchItem.quantityFulfilled).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                
                {/* Add tracking button for fulfilled batches without tracking */}
                {batch.status === 'fulfilled' && !batch.trackingNumber && (
                  <div className="pt-4 border-t border-gray-200 flex justify-end">
                    <Button 
                      size="sm"
                      className="bg-gray-800 hover:bg-gray-700 text-white"
                      onClick={() => handleOpenAddTrackingDialog(batch.id)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add tracking
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          {/* Unfulfilled Items Card - only show if there are unfulfilled items */}
          {(() => {
            const unfulfilledItems = orderItems?.filter(item => 
              item.fulfillmentStatus === 'unfulfilled' || 
              item.fulfillmentStatus === 'pending' || 
              !item.fulfillmentStatus
            ) || [];

            if (unfulfilledItems.length === 0) return null;

            return (
              <Card>
                <CardHeader className="pb-4">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-sm px-3 py-1">
                      <Package className="h-3 w-3 mr-1" />
                      Unfulfilled ({unfulfilledItems.length})
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {unfulfilledItems.map((item) => (
                      <div key={item.id} className="flex items-center justify-between py-2">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gray-100 rounded border flex items-center justify-center flex-shrink-0 relative overflow-hidden">
                            {(() => {
                              const imageUrl = item.product?.imageUrl || item.product?.imageGallery?.[0];
                              const productName = item.product?.name || `Product ${item.productId}`;
                              const fallbackLetter = productName.charAt(0).toUpperCase() || 'P';
                              
                              if (imageUrl) {
                                return (
                                  <>
                                    <img
                                      src={imageUrl}
                                      alt={productName}
                                      className="w-full h-full object-cover rounded absolute inset-0"
                                      onError={(e) => {
                                        e.currentTarget.style.display = 'none';
                                        const fallback = e.currentTarget.nextElementSibling;
                                        if (fallback) {
                                          (fallback as HTMLElement).style.display = 'flex';
                                        }
                                      }}
                                    />
                                    <div 
                                      className="absolute inset-0 flex items-center justify-center text-lg font-bold text-gray-400 bg-gray-100"
                                      style={{ display: 'none' }}
                                    >
                                      {fallbackLetter}
                                    </div>
                                  </>
                                );
                              } else {
                                return (
                                  <span className="text-lg font-bold text-gray-400">
                                    {fallbackLetter}
                                  </span>
                                );
                              }
                            })()}
                          </div>
                          <span className="text-sm font-medium text-gray-700">
                            {item.product?.name || `Product ${item.productId}`}
                          </span>
                        </div>

                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-gray-600">${item.unitPrice?.toFixed(2) || '0.00'}</span>
                          <span className="text-gray-400">×</span>
                          <span className="text-gray-600">{item.quantity}</span>
                          <span className="font-medium text-gray-900 min-w-[60px] text-right">
                            ${item.totalPrice?.toFixed(2) || '0.00'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="pt-4 border-t border-gray-200 flex justify-end gap-2">
                    <Button 
                      variant="outline"
                      size="sm"
                      className="text-gray-700 border-gray-300 hover:bg-gray-50"
                    >
                      Create shipping label
                    </Button>
                    <Button 
                      onClick={() => setLocation(`/admin/orders/${orderId}/fulfill`)}
                      size="sm"
                      className="bg-gray-900 hover:bg-gray-800 text-white"
                    >
                      Fulfill item
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* Show loading state for batches */}
          {batchesLoading && (
            <Card>
              <CardContent className="pt-6">
                <div className="animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Order Items List */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Order Items ({orderItems?.length || 0} items)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {orderItems && orderItems.length > 0 ? (
                <div className="space-y-4">
                  {orderItems.map((item: any) => (
                    <div key={item.id} className="flex items-center gap-4 p-4 border rounded-lg">
                      {/* Product Image */}
                      <div className="w-16 h-16 bg-gray-100 rounded border flex items-center justify-center flex-shrink-0 relative overflow-hidden">
                        {(() => {
                          const imageUrl = item.product?.imageUrl || item.product?.imageGallery?.[0];
                          const productName = item.product?.name || `Product ${item.productId}`;
                          const fallbackLetter = productName.charAt(0).toUpperCase() || 'P';
                          
                          if (imageUrl) {
                            return (
                              <>
                                <img
                                  src={imageUrl}
                                  alt={productName}
                                  className="w-full h-full object-cover rounded absolute inset-0"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    const fallback = e.currentTarget.nextElementSibling;
                                    if (fallback) {
                                      (fallback as HTMLElement).style.display = 'flex';
                                    }
                                  }}
                                />
                                <div 
                                  className="absolute inset-0 flex items-center justify-center text-lg font-bold text-gray-400 bg-gray-100"
                                  style={{ display: 'none' }}
                                >
                                  {fallbackLetter}
                                </div>
                              </>
                            );
                          } else {
                            return (
                              <span className="text-lg font-bold text-gray-400">
                                {fallbackLetter}
                              </span>
                            );
                          }
                        })()}
                      </div>
                      
                      {/* Product Details */}
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-900">
                          {item.product?.name || `Product ${item.productId}`}
                        </h4>
                        <p className="text-sm text-gray-600 mt-1">SKU: {item.product?.sku || 'N/A'}</p>
                        <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                      </div>
                      
                      {/* Price Details */}
                      <div className="text-right">
                        <div className="space-y-1">
                          {/* Compare Price (if exists and higher than unit price) */}
                          {item.product?.comparePrice && item.product.comparePrice > item.unitPrice && (
                            <>
                              <p className="text-sm text-gray-400 line-through">
                                {(order as any).currency || 'HK'}${(item.product.comparePrice * item.quantity).toFixed(2)}
                              </p>
                              <p className="text-xs text-red-600 font-medium">
                                Save {(order as any).currency || 'HK'}${((item.product.comparePrice - item.unitPrice) * item.quantity).toFixed(2)}
                              </p>
                            </>
                          )}
                          {/* Total Price */}
                          <p className="font-medium text-gray-900">
                            {(order as any).currency || 'HK'}${item.totalPrice?.toFixed(2) || '0.00'}
                          </p>
                          <p className="text-sm text-gray-600">
                            {(order as any).currency || 'HK'}${item.unitPrice?.toFixed(2) || '0.00'} each
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No items found for this order</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Order Summary
                </div>
                <Badge className={getStatusColor(order.status)}>
                  {order.status === 'paid' ? 'Paid' : order.status}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {/* Use calculation data from API response, fallback to order data */}
              {(calculation || order) && (
                <>
                  {/* Total Items Value - Original price before discounts */}
                  <div className="flex justify-between text-gray-900 font-medium">
                    <span>Total Items Value</span>
                    <span>{orderResponse?.currency || 'HK$'}{(calculation?.totalItemsValue || order?.totalAmount || 0).toFixed(2)}</span>
                  </div>
                  
                  {/* Calculate actual discounts based on items and applied discounts */}
                  {(() => {
                    // Calculate actual sales discount from items (compare price vs unit price)
                    const actualSalesDiscount = orderItems?.reduce((total: number, item: any) => {
                      if (item.product?.comparePrice && item.product.comparePrice > item.product.price) {
                        return total + (item.product.comparePrice - item.product.price) * item.quantity;
                      }
                      return total;
                    }, 0) || 0;
                    
                    // Calculate promotional discount from applied discounts
                    const actualPromoDiscount = appliedDiscounts.reduce((total: number, discount: any) => {
                      return total + (discount.discountAmount || 0);
                    }, 0);
                    
                    const actualTotalDiscount = actualSalesDiscount + actualPromoDiscount;
                    
                    return actualTotalDiscount > 0 ? (
                      <>
                        <div className="flex justify-between text-green-600 font-medium">
                          <span>Total Discount</span>
                          <span>-{orderResponse?.currency || 'HK$'}{actualTotalDiscount.toFixed(2)}</span>
                        </div>
                        
                        {/* Show individual discount breakdowns */}
                        <div className="ml-4 space-y-1">
                          {/* Show sales discounts */}
                          {actualSalesDiscount > 0 && (
                            <div className="flex justify-between text-red-600">
                              <span className="flex items-center gap-2">
                                <span className="text-xs bg-red-100 text-red-800 px-2 py-1 rounded">
                                  SALE
                                </span>
                                <span>Sale</span>
                              </span>
                              <span>-{orderResponse?.currency || 'HK$'}{actualSalesDiscount.toFixed(2)}</span>
                            </div>
                          )}
                          
                          {/* Show promotional discounts */}
                          {appliedDiscounts.length > 0 && appliedDiscounts.map((discount: any, index: number) => (
                            <div key={index} className="flex justify-between text-green-600">
                              <span className="flex items-center gap-2">
                                <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
                                  {discount.code || 'AUTO'}
                                </span>
                                <span>{discount.name || discount.description}</span>
                              </span>
                              <span>-{orderResponse?.currency || 'HK$'}{discount.discountAmount?.toFixed(2) || '0.00'}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : null;
                  })()}
                  
                  {/* Show subtotal - recalculate based on actual discounts */}
                  {(() => {
                    // Calculate actual subtotal: total items value - actual total discount
                    const totalItemsValue = calculation?.totalItemsValue || order?.totalAmount || 0;
                    const actualSalesDiscount = orderItems?.reduce((total: number, item: any) => {
                      if (item.product?.comparePrice && item.product.comparePrice > item.product.price) {
                        return total + (item.product.comparePrice - item.product.price) * item.quantity;
                      }
                      return total;
                    }, 0) || 0;
                    const actualPromoDiscount = appliedDiscounts?.reduce((total: number, discount: any) => {
                      return total + (discount.discountAmount || 0);
                    }, 0) || 0;
                    const actualTotalDiscount = actualSalesDiscount + actualPromoDiscount;
                    const correctedSubtotal = totalItemsValue - actualTotalDiscount;
                    
                    return (
                      <div className="flex justify-between text-gray-900 font-medium">
                        <span>Subtotal ({orderItems?.length || 0} item{orderItems?.length !== 1 ? 's' : ''})</span>
                        <span>{orderResponse?.currency || 'HK$'}{correctedSubtotal.toFixed(2)}</span>
                      </div>
                    );
                  })()}
                  
                  {/* Show shipping */}
                  <div className="flex justify-between text-gray-900">
                    <span>Shipping</span>
                    <span>{orderResponse?.currency || 'HK$'}{(calculation?.shippingCost || order?.shippingAmount || 0).toFixed(2)}</span>
                  </div>
                  
                  {/* Show tax if applicable */}
                  {(calculation?.taxAmount || order?.taxAmount || 0) > 0 && (
                    <div className="flex justify-between text-gray-900">
                      <span>Tax</span>
                      <span>{orderResponse?.currency || 'HK$'}{(calculation?.taxAmount || order?.taxAmount || 0).toFixed(2)}</span>
                    </div>
                  )}
                  
                  <Separator />
                  
                  {/* Final Total */}
                  <div className="flex justify-between text-lg font-bold text-gray-900">
                    <span>Total</span>
                    <span>{orderResponse?.currency || 'HK$'}{(calculation?.finalTotal || order?.finalTotal || 0).toFixed(2)}</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Order Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Order Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div className="text-sm">
                    <p className="font-medium">Order Placed</p>
                    <p className="text-gray-600">
                      {new Date(order.createdAt).toLocaleDateString()} at{' '}
                      {new Date(order.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                </div>
                {order.status === 'paid' && (
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <div className="text-sm">
                      <p className="font-medium">Payment Confirmed</p>
                      <p className="text-gray-600">
                        {new Date(order.createdAt).toLocaleDateString()} at{' '}
                        {new Date(order.createdAt).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent>
              {customer ? (
                <div className="space-y-4">
                  {/* Full Name - clickable for registered customers */}
                  <div>
                    <div className="text-sm">
                      <span className="font-bold text-gray-700">Name:</span>{' '}
                      {!customer.id.startsWith('guest-') ? (
                        <Link 
                          href={`/admin/customers/${customer.id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          {customer.firstName} {customer.lastName}
                        </Link>
                      ) : (
                        <span className="font-medium text-gray-900">
                          {customer.firstName} {customer.lastName}
                        </span>
                      )}
                    </div>
                    <div className="text-sm mt-1">
                      <span className="font-bold text-gray-700">Type:</span>{' '}
                      <span className="text-gray-600">
                        {!customer.id.startsWith('guest-') ? 
                          `Registered customer (${customer.totalOrders || 1} order${(customer.totalOrders || 1) > 1 ? 's' : ''})` : 
                          'Guest customer'
                        }
                      </span>
                    </div>
                  </div>

                  {/* Contact Information - only for registered customers */}
                  {!customer.id.startsWith('guest-') && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-medium text-gray-900">Contact information</h4>
                        <button className="text-gray-400 hover:text-gray-600">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm">
                          <span className="font-bold text-gray-700">Email:</span>{' '}
                          <span className="text-blue-600 hover:text-blue-800 cursor-pointer">
                            {customer.email}
                          </span>
                        </p>
                        {customer.phone && (
                          <p className="text-sm">
                            <span className="font-bold text-gray-700">Phone:</span>{' '}
                            <span className="text-gray-900">{customer.phone}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : customerLoading ? (
                <div className="animate-pulse">
                  <div className="h-6 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-4 bg-gray-200 rounded"></div>
                </div>
              ) : (
                <p className="text-gray-500">Guest customer</p>
              )}
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Shipping Address
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-sm space-y-2">
                <div>
                  <span className="font-bold text-gray-700">Name:</span>{' '}
                  <span className="text-gray-900">
                    {shippingAddress?.firstName || 'N/A'} {shippingAddress?.lastName || ''}
                  </span>
                </div>
                
                <div>
                  <span className="font-bold text-gray-700">Address:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.address || 'N/A'}</span>
                </div>
                
                {shippingAddress?.apartment && (
                  <div>
                    <span className="font-bold text-gray-700">Apartment/Unit:</span>{' '}
                    <span className="text-gray-900">{shippingAddress.apartment}</span>
                  </div>
                )}
                
                <div>
                  <span className="font-bold text-gray-700">City:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.city || 'N/A'}</span>
                </div>
                
                <div>
                  <span className="font-bold text-gray-700">State/Province:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.state || 'N/A'}</span>
                </div>
                
                <div>
                  <span className="font-bold text-gray-700">Postal Code:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.zipCode || 'N/A'}</span>
                </div>
                
                <div>
                  <span className="font-bold text-gray-700">Country:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.country ? getCountryName(shippingAddress.country) : 'N/A'}</span>
                </div>
                
                <div className="pt-1 border-t border-gray-100">
                  <span className="font-bold text-gray-700">Phone:</span>{' '}
                  <span className="text-gray-900">{shippingAddress?.phone || 'N/A'}</span>
                </div>
                
                <div>
                  <span className="font-bold text-gray-700">Email:</span>{' '}
                  <span className="text-blue-600">{shippingAddress?.email || 'N/A'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payment & Shipping Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment & Shipping
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Payment Method */}
              <div>
                <p className="font-medium text-sm mb-1">Payment Method</p>
                <div className="text-sm text-gray-600">
                  <p>{paymentMethodDisplay.name}</p>
                  {paymentMethodDisplay.type !== "unknown" && (
                    <p className="text-xs text-gray-500 capitalize">{paymentMethodDisplay.type}</p>
                  )}
                </div>
                
                {/* Manual Payment Flow Controls */}
                {paymentMethodDisplay.type === 'manual' && order.status === 'pending' && (
                  <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 bg-yellow-400 rounded-full"></div>
                      <p className="text-sm font-medium text-yellow-800">
                        Awaiting Payment Confirmation
                      </p>
                    </div>
                    <p className="text-xs text-yellow-700 mb-3">
                      Manual payment method requires admin confirmation. Customer has placed order and inventory is reserved.
                    </p>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="bg-green-600 hover:bg-green-700 text-white text-xs px-3 py-1 h-7"
                        onClick={async () => {
                          try {
                            const response = await apiRequest(`/api/orders/${orderId}/confirm-payment`, 'POST');
                            if (response.success) {
                              // Refresh order data
                              queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
                              toast({
                                title: "Payment Confirmed",
                                description: "Manual payment has been confirmed successfully",
                              });
                            }
                          } catch (error) {
                            console.error('Error confirming payment:', error);
                            toast({
                              title: "Error",
                              description: "Failed to confirm payment. Please try again.",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        Confirm Payment
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="text-xs px-3 py-1 h-7 border-gray-300"
                        onClick={async () => {
                          const confirmed = window.confirm(
                            `Are you sure you want to reject the payment for order #${order.orderNumber}? This will release reserved inventory and mark the order as payment failed.`
                          );
                          if (!confirmed) return;
                          
                          try {
                            const response = await apiRequest(`/api/orders/${orderId}/reject-payment`, 'POST');
                            if (response.success) {
                              // Refresh order data
                              queryClient.invalidateQueries({ queryKey: [`/api/orders/${orderId}`] });
                              toast({
                                title: "Payment Rejected",
                                description: "Payment rejection processed and inventory released",
                              });
                            }
                          } catch (error) {
                            console.error('Error rejecting payment:', error);
                            toast({
                              title: "Error",
                              description: "Failed to process payment rejection. Please try again.",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        Payment Not Received
                      </Button>
                    </div>
                  </div>
                )}
                
                {/* Integration Payment Status */}
                {paymentMethodDisplay.type === 'integration' && (
                  <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-1">
                      <div className={`w-2 h-2 rounded-full ${
                        order.status === 'paid' ? 'bg-green-400' : 
                        order.status === 'pending' ? 'bg-yellow-400' : 'bg-red-400'
                      }`}></div>
                      <p className="text-sm font-medium text-blue-800">
                        {order.status === 'paid' ? 'Payment Processed' : 
                         order.status === 'pending' ? 'Processing Payment' : 'Payment Failed'}
                      </p>
                    </div>
                    <p className="text-xs text-blue-700">
                      {order.status === 'paid' ? 'Payment was successfully processed through Stripe.' :
                       order.status === 'pending' ? 'Payment is being processed automatically.' :
                       'Payment processing failed. Customer may need to retry.'}
                    </p>
                  </div>
                )}
              </div>
              
              <Separator />
              
              {/* Shipping Method */}
              <div>
                <p className="font-medium text-sm mb-1">Shipping Method</p>
                <div className="text-sm text-gray-600">
                  <p>{actualShippingMethod?.name || `Shipping Method #${order?.shippingMethodId}` || 'Not specified'}</p>
                  <p className="text-xs text-gray-500">HK${actualShippingMethod?.price?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Tracking Dialog */}
      <Dialog open={showAddTrackingDialog} onOpenChange={setShowAddTrackingDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              Add tracking
            </DialogTitle>
            <DialogDescription>
              Add tracking information for this order to notify the customer
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 pt-4">
            {/* Form Fields */}
            <div className="grid grid-cols-2 gap-4">
              {/* Tracking Number */}
              <div className="space-y-2">
                <Label htmlFor="tracking-number" className="text-sm font-medium">
                  Tracking number
                </Label>
                {trackingNumbers.map((tracking) => (
                  <Input
                    key={tracking.id}
                    id={tracking.id === 1 ? "tracking-number" : `tracking-number-${tracking.id}`}
                    placeholder=""
                    value={tracking.value}
                    onChange={(e) => handleTrackingNumberChange(tracking.id, e.target.value)}
                    className="w-full"
                  />
                ))}
              </div>

              {/* Shipping Carrier */}
              <div className="space-y-2">
                <Label htmlFor="shipping-carrier" className="text-sm font-medium">
                  Shipping carrier
                </Label>
                <Select value={shippingCarrier} onValueChange={setShippingCarrier}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fedex">FedEx</SelectItem>
                    <SelectItem value="ups">UPS</SelectItem>
                    <SelectItem value="usps">USPS</SelectItem>
                    <SelectItem value="dhl">DHL</SelectItem>
                    <SelectItem value="sf-express">SF Express</SelectItem>
                    <SelectItem value="hong-kong-post">Hong Kong Post</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Add Another Tracking Number */}
            <div>
              <Button
                type="button"
                variant="link"
                onClick={handleAddTrackingNumber}
                className="h-auto p-0 text-blue-600 hover:text-blue-800 text-sm font-normal"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add another tracking number
              </Button>
            </div>

            {/* Send Notification */}
            <div className="flex items-center space-x-2">
              <Checkbox
                id="send-notification"
                checked={sendNotification}
                onCheckedChange={setSendNotification}
                className="data-[state=checked]:bg-black data-[state=checked]:border-black"
              />
              <Label
                htmlFor="send-notification"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Send notification email to customer
              </Label>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="flex justify-end gap-3 pt-6">
            <Button
              variant="outline"
              onClick={handleCloseAddTrackingDialog}
              className="px-6"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveTracking}
              className="px-6 bg-gray-600 hover:bg-gray-700"
            >
              Save
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}