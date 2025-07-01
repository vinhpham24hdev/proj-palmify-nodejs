import { useRoute, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Package, User, MapPin, CreditCard, Truck, Calendar, DollarSign, CheckCircle, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Link } from "wouter";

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
  totalAmount: number;
  createdAt: string;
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
  shippingAddress: {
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
  };
  billingAddress: {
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
  };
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

  const { data: order, isLoading: orderLoading } = useQuery<Order>({
    queryKey: [`/api/orders/${orderId}`],
    enabled: !!orderId,
  });

  const { data: orderItems, isLoading: itemsLoading } = useQuery<OrderItem[]>({
    queryKey: [`/api/orders/${orderId}/items`],
    enabled: !!orderId,
  });

  // Get payment method details
  const { data: paymentMethod } = useQuery({
    queryKey: [`/api/payment-methods/${(order as any)?.paymentMethodId}`],
    enabled: !!(order as any)?.paymentMethodId,
  });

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

  // Use fetched payment method or fallback to order.paymentMethod
  const actualPaymentMethod = paymentMethod || order?.paymentMethod;

  // Generate fallback display text when methods are missing
  const paymentMethodDisplay = actualPaymentMethod ? actualPaymentMethod : {
    name: (order as any)?.paymentMethodId ? `Payment Method #${(order as any).paymentMethodId}` : "Not specified",
    type: "unknown"
  };

  const shippingMethodDisplay = actualShippingMethod ? actualShippingMethod : {
    name: (order as any)?.shippingMethodId ? `Shipping Method #${(order as any).shippingMethodId}` : "Not specified",
    price: order?.shippingAmount || 0
  };

  const { data: customer, isLoading: customerLoading } = useQuery<Customer>({
    queryKey: [`/api/customers/${order?.customerId}`],
    enabled: !!order?.customerId,
  });

  if (orderLoading || itemsLoading) {
    return (
      <div className="space-y-6">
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
      <div className="text-center py-12">
        <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Order Not Found</h2>
        <p className="text-gray-600 mb-6">The order you're looking for doesn't exist or has been removed.</p>
        <Link href="/admin/orders">
          <Button>Back to Orders</Button>
        </Link>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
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

  const getFulfillmentColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'fulfilled':
        return 'bg-green-100 text-green-800';
      case 'partial':
        return 'bg-yellow-100 text-yellow-800';
      case 'unfulfilled':
        return 'bg-yellow-100 text-yellow-800'; // Yellow background like in the screenshot
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="space-y-6">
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
                {order.status === 'paid' ? 'Paid' : order.status}
              </Badge>
              <Badge className={getFulfillmentColor(order.fulfillmentStatus)} variant="outline">
                {order.fulfillmentStatus}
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
          {/* Fulfillment Section */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={getFulfillmentColor(order.fulfillmentStatus)} variant="outline">
                    <Package className="h-3 w-3 mr-1" />
                    {order.fulfillmentStatus} ({orderItems?.length || 0})
                  </Badge>
                </div>
                <Button variant="ghost" size="sm">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                  </svg>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="space-y-4">
                {/* Delivery method info */}
                <div className="text-sm text-gray-600 space-y-1 pb-4 border-b border-gray-200">
                  <p className="font-medium text-gray-700">Delivery method</p>
                  <p>{order.shippingMethod?.name || 'Shipping'}</p>
                </div>

                {/* Separate Fulfilled and Unfulfilled Items */}
                {(() => {
                  const unfulfilledItems = orderItems?.filter(item => 
                    item.fulfillmentStatus === 'unfulfilled' || !item.fulfillmentStatus
                  ) || [];
                  const fulfilledItems = orderItems?.filter(item => 
                    item.fulfillmentStatus === 'fulfilled'
                  ) || [];
                  const partiallyFulfilledItems = orderItems?.filter(item => 
                    item.fulfillmentStatus === 'partially fulfilled'
                  ) || [];

                  return (
                    <div className="space-y-6 mt-4">
                      {/* Unfulfilled Items Section */}
                      {unfulfilledItems.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-sm px-3 py-1">
                              <Package className="h-3 w-3 mr-1" />
                              Unfulfilled ({unfulfilledItems.length})
                            </Badge>
                          </div>
                          
                          <div className="relative">
                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                              {/* Delivery method section */}
                              <div className="mb-4 pb-4 border-b border-gray-100">
                                <div className="text-sm text-gray-600 mb-1">Delivery method</div>
                                <div className="text-sm font-medium text-gray-900">
                                  {order.shippingMethod?.name || 'Shipping'}
                                </div>
                              </div>
                              
                              <div className="space-y-3">
                                {unfulfilledItems.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between py-2">
                                    {/* Product Image and Name */}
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

                                    {/* Price and Quantity */}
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
                            </div>
                            
                            {/* Fulfill Item Button - Positioned outside the white box */}
                            <div className="absolute bottom-4 right-4">
                              <Button 
                                onClick={() => setLocation(`/admin/orders/${orderId}/fulfill`)}
                                size="sm"
                                className="bg-gray-900 hover:bg-gray-800 text-white"
                              >
                                Fulfill item
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Fulfilled Items Section */}
                      {fulfilledItems.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-sm px-3 py-1">
                              <Package className="h-3 w-3 mr-1" />
                              Fulfilled ({fulfilledItems.length})
                            </Badge>
                            <span className="text-sm text-gray-500">#1003-F1</span>
                          </div>
                          
                          <div className="bg-white border border-gray-200 rounded-lg p-4">
                            <div className="space-y-3 mb-4">
                              <div className="text-sm text-gray-600">
                                <p className="font-medium text-gray-700">Fulfilled</p>
                                <p>{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                              </div>
                              
                              <div className="text-sm text-gray-600">
                                <p className="font-medium text-gray-700">DPD tracking number</p>
                                <a href="#" className="text-blue-600 hover:text-blue-800 underline">asd</a>
                              </div>
                            </div>

                            <div className="space-y-3">
                              {fulfilledItems.map((item) => (
                                <div key={item.id} className="flex items-center justify-between py-2">
                                  {/* Product Image and Name */}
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
                                    <span className="text-sm font-medium text-gray-700">{item.product?.name || `Product ${item.productId}`}</span>
                                  </div>

                                  {/* Price and Quantity */}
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
                          </div>
                        </div>
                      )}

                      {/* Partially Fulfilled Items Section */}
                      {partiallyFulfilledItems.length > 0 && (
                        <div className="space-y-4">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-sm px-3 py-1">
                              <Package className="h-3 w-3 mr-1" />
                              Partially Fulfilled ({partiallyFulfilledItems.length})
                            </Badge>
                          </div>
                          
                          <div className="relative">
                            <div className="bg-white border border-gray-200 rounded-lg p-4">
                              <div className="space-y-3">
                                {partiallyFulfilledItems.map((item) => (
                                  <div key={item.id} className="flex items-center justify-between py-2">
                                    {/* Product Image and Name */}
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

                                    {/* Price and Quantity */}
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
                            </div>
                            
                            {/* Fulfill Item Button - Positioned outside the white box */}
                            <div className="absolute bottom-4 right-4">
                              <Button 
                                onClick={() => setLocation(`/admin/orders/${orderId}/fulfill`)}
                                size="sm"
                                className="bg-gray-900 hover:bg-gray-800 text-white"
                              >
                                Fulfill item
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Show message if no items */}
                      {orderItems && orderItems.length === 0 && (
                        <p className="text-gray-500 text-sm">No items found</p>
                      )}
                    </div>
                  );
                })()}

                {/* Action Buttons */}
                <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setLocation(`/admin/orders/${orderId}/fulfill`)}
                  >
                    Fulfill item
                  </Button>
                  <Button variant="default" size="sm" className="bg-gray-800 hover:bg-gray-900">
                    Create shipping label
                  </Button>
                </div>
              </div>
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
              {/* Calculate item total from order items */}
              {(() => {
                const itemTotal = orderItems?.reduce((sum, item) => sum + item.totalPrice, 0) || 0;
                const originalTotal = itemTotal + order.discountAmount;
                
                return (
                  <>
                    <div className="flex justify-between text-gray-600">
                      <span>Items Total ({orderItems?.length || 0} items)</span>
                      <span>${originalTotal.toFixed(2)}</span>
                    </div>
                    {order.discountAmount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Discount</span>
                        <span>-${order.discountAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span>Subtotal</span>
                      <span>${order.subtotalAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping</span>
                      <span>${order.shippingAmount.toFixed(2)}</span>
                    </div>
                    {order.taxAmount > 0 && (
                      <div className="flex justify-between">
                        <span>Tax</span>
                        <span>${order.taxAmount.toFixed(2)}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between font-bold text-lg">
                      <span>Total</span>
                      <span>${order.totalAmount.toFixed(2)}</span>
                    </div>
                  </>
                );
              })()}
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
                    {!customer.id.startsWith('guest-') ? (
                      <Link 
                        href={`/admin/customers/${customer.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium text-lg"
                      >
                        {customer.firstName} {customer.lastName}
                      </Link>
                    ) : (
                      <span className="font-medium text-lg text-gray-700">
                        {customer.firstName} {customer.lastName}
                      </span>
                    )}
                    <p className="text-sm text-gray-500 mt-1">
                      {!customer.id.startsWith('guest-') ? 
                        `${customer.totalOrders || 1} order${(customer.totalOrders || 1) > 1 ? 's' : ''}` : 
                        'Guest customer'
                      }
                    </p>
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
                        <p className="text-blue-600 hover:text-blue-800 cursor-pointer">
                          {customer.email}
                        </p>
                        {customer.phone && (
                          <p className="text-gray-700">
                            {customer.phone}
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
              <div className="text-sm space-y-1">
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
                <p className="pt-2">
                  <span className="font-medium">Phone:</span> {order.shippingAddress.phone}
                </p>
                <p>
                  <span className="font-medium">Email:</span> {order.shippingAddress.email}
                </p>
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
              </div>
              
              <Separator />
              
              {/* Shipping Method */}
              <div>
                <p className="font-medium text-sm mb-1">Shipping Method</p>
                <div className="text-sm text-gray-600">
                  <p>{shippingMethodDisplay.name}</p>
                  <p className="text-xs text-gray-500">${shippingMethodDisplay.price?.toFixed(2) || '0.00'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}