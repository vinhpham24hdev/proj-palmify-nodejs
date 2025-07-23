import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useLocation } from "wouter";
import MobileMenu from '@/components/shop/MobileMenu';
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, CreditCard, Shield, Lock, Search, ShoppingCart, LogOut, Package, Tag, ChevronRight, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useShopAuth } from "@/hooks/useShopAuth";
import { useOrderSummary } from "@/hooks/useOrderSummary";
import { useRegionMapping } from "@/hooks/useRegionMapping";
import { supabase } from "@/lib/supabase";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, CardElement, useStripe, useElements } from "@stripe/react-stripe-js";

// Currency conversion functionality
const currencies = [
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$', flag: '🇭🇰' },
  { code: 'USD', name: 'US Dollar', symbol: '$', flag: '🇺🇸' },
  { code: 'GBP', name: 'British Pound', symbol: '£', flag: '🇬🇧' },
  { code: 'EUR', name: 'Euro', symbol: '€', flag: '🇪🇺' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', flag: '🇨🇦' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', flag: '🇸🇬' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', flag: '🇯🇵' }
];

// Currency conversion hook
const useCurrencyConversion = () => {
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    return localStorage.getItem('selectedCurrency') || 'HKD';
  });
  const [conversionRates, setConversionRates] = useState<Record<string, number>>({});

  useEffect(() => {
    localStorage.setItem('selectedCurrency', selectedCurrency);
  }, [selectedCurrency]);

  const fetchConversionRate = async (fromCurrency: string, toCurrency: string) => {
    if (fromCurrency === toCurrency) return 1;
    
    const cacheKey = `${fromCurrency}_${toCurrency}`;
    if (conversionRates[cacheKey]) {
      return conversionRates[cacheKey];
    }

    try {
      const response = await fetch(`/api/exchange-rates/${fromCurrency}/${toCurrency}`);
      const data = await response.json();
      const rate = data.rate;
      
      setConversionRates(prev => ({ ...prev, [cacheKey]: rate }));
      return rate;
    } catch (error) {
      console.error('Error fetching conversion rate:', error);
      return 1;
    }
  };

  const convertPrice = async (price: number, fromCurrency: string = 'HKD', toCurrency: string = selectedCurrency) => {
    const rate = await fetchConversionRate(fromCurrency, toCurrency);
    return price * rate;
  };

  const formatPrice = (price: number, currency: string = selectedCurrency) => {
    const currencyData = currencies.find(c => c.code === currency);
    const symbol = currencyData?.symbol || currency;
    
    if (currency === 'JPY') {
      return `${symbol}${Math.round(price)}`;
    }
    return `${symbol}${price.toFixed(2)}`;
  };

  return {
    selectedCurrency,
    setSelectedCurrency,
    convertPrice,
    formatPrice,
    fetchConversionRate
  };
};

// Stripe setup
let stripePromise: Promise<any> | null = null;

const getStripePromise = () => {
  if (!stripePromise) {
    // We'll load the publishable key from our API
    stripePromise = fetch("/api/stripe/publishable-key")
      .then(res => res.json())
      .then(data => {
        if (data.publishableKey) {
          return loadStripe(data.publishableKey);
        }
        throw new Error("No Stripe publishable key found");
      });
  }
  return stripePromise;
};

// Credit Card Form Component
const CreditCardForm = ({ 
  onPaymentSuccess, 
  orderId, 
  isProcessing, 
  setIsProcessing,
  onCreateOrder,
  canPlaceOrder,
  orderCreated
}: { 
  onPaymentSuccess: (orderId: number) => void;
  orderId: number | null;
  isProcessing: boolean;
  setIsProcessing: (processing: boolean) => void;
  onCreateOrder: () => void;
  canPlaceOrder: boolean;
  orderCreated: boolean;
}) => {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState("");
  const [cardComplete, setCardComplete] = useState(false);

  const handlePayment = async () => {
    if (!stripe || !elements || !orderId) {
      setErrorMessage("Payment system not ready");
      return;
    }

    setIsProcessing(true);
    setErrorMessage("");

    try {
      // Get card element
      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        throw new Error("Card element not found");
      }

      // Create payment method
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (pmError) {
        throw new Error(pmError.message);
      }

      // Initiate payment with our backend
      const data = await apiRequest(`/api/payments/initiate`, 'POST', {
        orderId: orderId,
        paymentMethodId: paymentMethod.id
      });

      if (data.error) {
        throw new Error(data.error);
      }

      // Only confirm payment if status is not "succeeded"
      if (data.status !== 'succeeded') {
        if (!data.client_secret) {
          throw new Error("Payment confirmation required but no client secret received");
        }

        // Confirm payment with Stripe
        const { error: confirmError } = await stripe.confirmCardPayment(data.client_secret);

        if (confirmError) {
          throw new Error(confirmError.message);
        }
      }

      // Payment successful (either already succeeded or confirmed successfully)
      onPaymentSuccess(orderId);
      
    } catch (error: any) {
      console.error("Payment error:", error);
      setErrorMessage(error.message || "Payment failed. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCompletePayment = () => {
    if (!orderCreated) {
      // Create order first
      onCreateOrder();
    } else {
      // Process payment
      handlePayment();
    }
  };

  return (
    <div className="space-y-4">
      {/* Name on Card */}
      <div className="space-y-2">
        <Label htmlFor="cardholder-name">Name on card</Label>
        <Input
          id="cardholder-name"
          placeholder="Enter cardholder name"
          className="w-full"
        />
      </div>

      {/* Credit Card Input */}
      <div className="space-y-2">
        <Label htmlFor="card-element">Card number, expiry date and CVC</Label>
        <div className="p-4 border rounded-lg bg-white">
          <CardElement 
            id="card-element"
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#424770',
                  fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
                  fontSmoothing: 'antialiased',
                  '::placeholder': {
                    color: '#aab7c4',
                  },
                },
                invalid: {
                  color: '#9e2146',
                },
              },
              hidePostalCode: true,
            }}
            onChange={(event) => {
              setCardComplete(event.complete);
              if (event.error) {
                setErrorMessage(event.error.message);
              } else {
                setErrorMessage("");
              }
            }}
          />
        </div>
      </div>
      
      <p className="text-xs text-gray-500">
        Your payment information is encrypted and secure.
      </p>
      
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {errorMessage}
        </div>
      )}

      <Button 
        onClick={handleCompletePayment}
        disabled={(!canPlaceOrder && !orderCreated) || isProcessing || (!cardComplete && orderCreated)}
        className="w-full"
        size="lg"
      >
        {isProcessing ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            {orderCreated ? "Processing Payment..." : "Creating Order..."}
          </>
        ) : orderCreated ? (
          <>
            <CreditCard className="w-4 h-4 mr-2" />
            Complete Payment
          </>
        ) : (
          <>
            <CreditCard className="w-4 h-4 mr-2" />
            Place Order & Pay
          </>
        )}
      </Button>
    </div>
  );
};

interface CheckoutFormData {
  firstName: string;
  lastName: string;
  address: string;
  apartment: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
  phone: string;
  email: string;
  saveAsDefault: boolean;
  paymentMethod: string;
  paymentMethodId: number | null;
  emailNewsOffers: boolean;
  shippingMethod: string;
  selectedRegion: string;
}

interface ShippingMethod {
  id: string;
  name: string;
  price: number;
  estimatedDays: string;
  type: string;
  isActive: boolean;
  minAmount?: number;
}

interface Market {
  id: number;
  name: string;
  countries: string[];
}

interface PaymentMethod {
  id: number;
  name: string;
  description?: string;
  type: 'manual' | 'integration';
  provider?: string;
  iconType?: string;
  iconName?: string;
  instructions?: string;
  isActive: boolean;
}

// Comprehensive country mapping from markets page
const COUNTRIES_BY_CONTINENT: Record<string, any[]> = {
  Africa: [
    { code: "DZ", name: "Algeria", flag: "🇩🇿" },
    { code: "AO", name: "Angola", flag: "🇦🇴" },
    { code: "BJ", name: "Benin", flag: "🇧🇯" },
    { code: "BW", name: "Botswana", flag: "🇧🇼" },
    { code: "BF", name: "Burkina Faso", flag: "🇧🇫" },
    { code: "BI", name: "Burundi", flag: "🇧🇮" },
    { code: "CM", name: "Cameroon", flag: "🇨🇲" },
    { code: "CV", name: "Cape Verde", flag: "🇨🇻" },
    { code: "CF", name: "Central African Republic", flag: "🇨🇫" },
    { code: "TD", name: "Chad", flag: "🇹🇩" },
    { code: "KM", name: "Comoros", flag: "🇰🇲" },
    { code: "CG", name: "Congo", flag: "🇨🇬" },
    { code: "CD", name: "Congo (Democratic Republic)", flag: "🇨🇩" },
    { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮" },
    { code: "DJ", name: "Djibouti", flag: "🇩🇯" },
    { code: "EG", name: "Egypt", flag: "🇪🇬" },
    { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶" },
    { code: "ER", name: "Eritrea", flag: "🇪🇷" },
    { code: "ET", name: "Ethiopia", flag: "🇪🇹" },
    { code: "GA", name: "Gabon", flag: "🇬🇦" },
    { code: "GM", name: "Gambia", flag: "🇬🇲" },
    { code: "GH", name: "Ghana", flag: "🇬🇭" },
    { code: "GN", name: "Guinea", flag: "🇬🇳" },
    { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼" },
    { code: "KE", name: "Kenya", flag: "🇰🇪" },
    { code: "LS", name: "Lesotho", flag: "🇱🇸" },
    { code: "LR", name: "Liberia", flag: "🇱🇷" },
    { code: "LY", name: "Libya", flag: "🇱🇾" },
    { code: "MG", name: "Madagascar", flag: "🇲🇬" },
    { code: "MW", name: "Malawi", flag: "🇲🇼" },
    { code: "ML", name: "Mali", flag: "🇲🇱" },
    { code: "MR", name: "Mauritania", flag: "🇲🇷" },
    { code: "MU", name: "Mauritius", flag: "🇲🇺" },
    { code: "MA", name: "Morocco", flag: "🇲🇦" },
    { code: "MZ", name: "Mozambique", flag: "🇲🇿" },
    { code: "NA", name: "Namibia", flag: "🇳🇦" },
    { code: "NE", name: "Niger", flag: "🇳🇪" },
    { code: "NG", name: "Nigeria", flag: "🇳🇬" },
    { code: "RW", name: "Rwanda", flag: "🇷🇼" },
    { code: "ST", name: "São Tomé and Príncipe", flag: "🇸🇹" },
    { code: "SN", name: "Senegal", flag: "🇸🇳" },
    { code: "SC", name: "Seychelles", flag: "🇸🇨" },
    { code: "SL", name: "Sierra Leone", flag: "🇸🇱" },
    { code: "SO", name: "Somalia", flag: "🇸🇴" },
    { code: "ZA", name: "South Africa", flag: "🇿🇦" },
    { code: "SS", name: "South Sudan", flag: "🇸🇸" },
    { code: "SD", name: "Sudan", flag: "🇸🇩" },
    { code: "SZ", name: "Eswatini", flag: "🇸🇿" },
    { code: "TZ", name: "Tanzania", flag: "🇹🇿" },
    { code: "TG", name: "Togo", flag: "🇹🇬" },
    { code: "TN", name: "Tunisia", flag: "🇹🇳" },
    { code: "UG", name: "Uganda", flag: "🇺🇬" },
    { code: "ZM", name: "Zambia", flag: "🇿🇲" },
    { code: "ZW", name: "Zimbabwe", flag: "🇿🇼" }
  ],
  Asia: [
    { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
    { code: "AM", name: "Armenia", flag: "🇦🇲" },
    { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
    { code: "BH", name: "Bahrain", flag: "🇧🇭" },
    { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
    { code: "BT", name: "Bhutan", flag: "🇧🇹" },
    { code: "BN", name: "Brunei", flag: "🇧🇳" },
    { code: "KH", name: "Cambodia", flag: "🇰🇭" },
    { code: "CN", name: "China", flag: "🇨🇳" },
    { code: "CY", name: "Cyprus", flag: "🇨🇾" },
    { code: "GE", name: "Georgia", flag: "🇬🇪" },
    { code: "HK", name: "Hong Kong SAR", flag: "🇭🇰" },
    { code: "IN", name: "India", flag: "🇮🇳" },
    { code: "ID", name: "Indonesia", flag: "🇮🇩" },
    { code: "IR", name: "Iran", flag: "🇮🇷" },
    { code: "IQ", name: "Iraq", flag: "🇮🇶" },
    { code: "IL", name: "Israel", flag: "🇮🇱" },
    { code: "JP", name: "Japan", flag: "🇯🇵" },
    { code: "JO", name: "Jordan", flag: "🇯🇴" },
    { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
    { code: "KW", name: "Kuwait", flag: "🇰🇼" },
    { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬" },
    { code: "LA", name: "Laos", flag: "🇱🇦" },
    { code: "LB", name: "Lebanon", flag: "🇱🇧" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾" },
    { code: "MV", name: "Maldives", flag: "🇲🇻" },
    { code: "MN", name: "Mongolia", flag: "🇲🇳" },
    { code: "MM", name: "Myanmar", flag: "🇲🇲" },
    { code: "NP", name: "Nepal", flag: "🇳🇵" },
    { code: "KP", name: "North Korea", flag: "🇰🇵" },
    { code: "OM", name: "Oman", flag: "🇴🇲" },
    { code: "PK", name: "Pakistan", flag: "🇵🇰" },
    { code: "PS", name: "Palestine", flag: "🇵🇸" },
    { code: "PH", name: "Philippines", flag: "🇵🇭" },
    { code: "QA", name: "Qatar", flag: "🇶🇦" },
    { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
    { code: "SG", name: "Singapore", flag: "🇸🇬" },
    { code: "KR", name: "South Korea", flag: "🇰🇷" },
    { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
    { code: "MO", name: "Macau SAR", flag: "🇲🇴" },
    { code: "SY", name: "Syria", flag: "🇸🇾" },
    { code: "TW", name: "Taiwan", flag: "🇹🇼" },
    { code: "TJ", name: "Tajikistan", flag: "🇹🇯" },
    { code: "TH", name: "Thailand", flag: "🇹🇭" },
    { code: "TL", name: "Timor-Leste", flag: "🇹🇱" },
    { code: "TR", name: "Turkey", flag: "🇹🇷" },
    { code: "TM", name: "Turkmenistan", flag: "🇹🇲" },
    { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
    { code: "UZ", name: "Uzbekistan", flag: "🇺🇿" },
    { code: "VN", name: "Vietnam", flag: "🇻🇳" },
    { code: "YE", name: "Yemen", flag: "🇾🇪" }
  ],
  Europe: [
    { code: "AL", name: "Albania", flag: "🇦🇱" },
    { code: "AD", name: "Andorra", flag: "🇦🇩" },
    { code: "AT", name: "Austria", flag: "🇦🇹" },
    { code: "BY", name: "Belarus", flag: "🇧🇾" },
    { code: "BE", name: "Belgium", flag: "🇧🇪" },
    { code: "BA", name: "Bosnia and Herzegovina", flag: "🇧🇦" },
    { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
    { code: "HR", name: "Croatia", flag: "🇭🇷" },
    { code: "CY", name: "Cyprus", flag: "🇨🇾" },
    { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
    { code: "DK", name: "Denmark", flag: "🇩🇰" },
    { code: "EE", name: "Estonia", flag: "🇪🇪" },
    { code: "FI", name: "Finland", flag: "🇫🇮" },
    { code: "FR", name: "France", flag: "🇫🇷" },
    { code: "DE", name: "Germany", flag: "🇩🇪" },
    { code: "GR", name: "Greece", flag: "🇬🇷" },
    { code: "HU", name: "Hungary", flag: "🇭🇺" },
    { code: "IS", name: "Iceland", flag: "🇮🇸" },
    { code: "IE", name: "Ireland", flag: "🇮🇪" },
    { code: "IT", name: "Italy", flag: "🇮🇹" },
    { code: "XK", name: "Kosovo", flag: "🇽🇰" },
    { code: "LV", name: "Latvia", flag: "🇱🇻" },
    { code: "LI", name: "Liechtenstein", flag: "🇱🇮" },
    { code: "LT", name: "Lithuania", flag: "🇱🇹" },
    { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
    { code: "MT", name: "Malta", flag: "🇲🇹" },
    { code: "MD", name: "Moldova", flag: "🇲🇩" },
    { code: "MC", name: "Monaco", flag: "🇲🇨" },
    { code: "ME", name: "Montenegro", flag: "🇲🇪" },
    { code: "NL", name: "Netherlands", flag: "🇳🇱" },
    { code: "MK", name: "North Macedonia", flag: "🇲🇰" },
    { code: "NO", name: "Norway", flag: "🇳🇴" },
    { code: "PL", name: "Poland", flag: "🇵🇱" },
    { code: "PT", name: "Portugal", flag: "🇵🇹" },
    { code: "RO", name: "Romania", flag: "🇷🇴" },
    { code: "RU", name: "Russia", flag: "🇷🇺" },
    { code: "SM", name: "San Marino", flag: "🇸🇲" },
    { code: "RS", name: "Serbia", flag: "🇷🇸" },
    { code: "SK", name: "Slovakia", flag: "🇸🇰" },
    { code: "SI", name: "Slovenia", flag: "🇸🇮" },
    { code: "ES", name: "Spain", flag: "🇪🇸" },
    { code: "SE", name: "Sweden", flag: "🇸🇪" },
    { code: "CH", name: "Switzerland", flag: "🇨🇭" },
    { code: "UA", name: "Ukraine", flag: "🇺🇦" },
    { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
    { code: "VA", name: "Vatican City", flag: "🇻🇦" }
  ],
  "North America": [
    { code: "AG", name: "Antigua and Barbuda", flag: "🇦🇬" },
    { code: "BS", name: "Bahamas", flag: "🇧🇸" },
    { code: "BB", name: "Barbados", flag: "🇧🇧" },
    { code: "BZ", name: "Belize", flag: "🇧🇿" },
    { code: "CA", name: "Canada", flag: "🇨🇦" },
    { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
    { code: "CU", name: "Cuba", flag: "🇨🇺" },
    { code: "DM", name: "Dominica", flag: "🇩🇲" },
    { code: "DO", name: "Dominican Republic", flag: "🇩🇴" },
    { code: "SV", name: "El Salvador", flag: "🇸🇻" },
    { code: "GD", name: "Grenada", flag: "🇬🇩" },
    { code: "GT", name: "Guatemala", flag: "🇬🇹" },
    { code: "HT", name: "Haiti", flag: "🇭🇹" },
    { code: "HN", name: "Honduras", flag: "🇭🇳" },
    { code: "JM", name: "Jamaica", flag: "🇯🇲" },
    { code: "MX", name: "Mexico", flag: "🇲🇽" },
    { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
    { code: "PA", name: "Panama", flag: "🇵🇦" },
    { code: "KN", name: "Saint Kitts and Nevis", flag: "🇰🇳" },
    { code: "LC", name: "Saint Lucia", flag: "🇱🇨" },
    { code: "VC", name: "Saint Vincent and the Grenadines", flag: "🇻🇨" },
    { code: "TT", name: "Trinidad and Tobago", flag: "🇹🇹" },
    { code: "US", name: "United States", flag: "🇺🇸" }
  ],
  "South America": [
    { code: "AR", name: "Argentina", flag: "🇦🇷" },
    { code: "BO", name: "Bolivia", flag: "🇧🇴" },
    { code: "BR", name: "Brazil", flag: "🇧🇷" },
    { code: "CL", name: "Chile", flag: "🇨🇱" },
    { code: "CO", name: "Colombia", flag: "🇨🇴" },
    { code: "EC", name: "Ecuador", flag: "🇪🇨" },
    { code: "GY", name: "Guyana", flag: "🇬🇾" },
    { code: "PY", name: "Paraguay", flag: "🇵🇾" },
    { code: "PE", name: "Peru", flag: "🇵🇪" },
    { code: "SR", name: "Suriname", flag: "🇸🇷" },
    { code: "UY", name: "Uruguay", flag: "🇺🇾" },
    { code: "VE", name: "Venezuela", flag: "🇻🇪" }
  ],
  Oceania: [
    { code: "AU", name: "Australia", flag: "🇦🇺" },
    { code: "FJ", name: "Fiji", flag: "🇫🇯" },
    { code: "KI", name: "Kiribati", flag: "🇰🇮" },
    { code: "MH", name: "Marshall Islands", flag: "🇲🇭" },
    { code: "FM", name: "Micronesia", flag: "🇫🇲" },
    { code: "NR", name: "Nauru", flag: "🇳🇷" },
    { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
    { code: "PW", name: "Palau", flag: "🇵🇼" },
    { code: "PG", name: "Papua New Guinea", flag: "🇵🇬" },
    { code: "WS", name: "Samoa", flag: "🇼🇸" },
    { code: "SB", name: "Solomon Islands", flag: "🇸🇧" },
    { code: "TO", name: "Tonga", flag: "🇹🇴" },
    { code: "TV", name: "Tuvalu", flag: "🇹🇻" },
    { code: "VU", name: "Vanuatu", flag: "🇻🇺" }
  ]
};

// Helper function to get country name from code using comprehensive mapping
const getCountryName = (countryCode: string) => {
  const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
  const country = allCountries.find(c => c.code === countryCode);
  return country ? country.name : countryCode;
};

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { customer, isAuthenticated, logout } = useShopAuth();
  const [guestCartItems, setGuestCartItems] = useState<any[]>([]);
  const [isLoadingGuest, setIsLoadingGuest] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState<number | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [stripeError, setStripeError] = useState("");

  // Currency state and conversion functionality
  const [selectedCurrency, setSelectedCurrency] = useState(() => {
    return localStorage.getItem("selectedCurrency") || "HKD";
  });

  const [showCurrencySelector, setShowCurrencySelector] = useState(false);
  
  // Promo code states
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromosState, setAppliedPromosState] = useState<any[]>([]);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);

  const currencies = [
    { code: "HKD", name: "Hong Kong", symbol: "HK$", flag: "🇭🇰" },
    { code: "USD", name: "United States", symbol: "$", flag: "🇺🇸" },
    { code: "GBP", name: "United Kingdom", symbol: "£", flag: "🇬🇧" },
    { code: "EUR", name: "European Union", symbol: "€", flag: "🇪🇺" },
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

  // Handle currency change
  const handleCurrencyChange = (currencyCode: string) => {
    setSelectedCurrency(currencyCode);
    localStorage.setItem("selectedCurrency", currencyCode);
    setShowCurrencySelector(false);
  };

  const [formData, setFormData] = useState<CheckoutFormData>({
    firstName: "",
    lastName: "",
    address: "",
    apartment: "",
    city: "",
    state: "",
    country: "",
    zipCode: "",
    phone: "",
    email: "",
    saveAsDefault: false,
    paymentMethod: "",
    paymentMethodId: null,
    emailNewsOffers: false,
    shippingMethod: "",
    selectedRegion: ""
  });

  // Auto-populate email for authenticated users
  useEffect(() => {
    if (isAuthenticated && customer?.email && !formData.email) {
      setFormData(prev => ({
        ...prev,
        email: customer.email
      }));
    }
  }, [isAuthenticated, customer?.email, formData.email]);



  // Fetch authenticated user cart items
  const { data: authCartItems = [], isLoading: authCartLoading } = useQuery({
    queryKey: ["/api/shop/cart"],
    enabled: !!customer?.id,
  });

  // Load guest cart from localStorage
  useEffect(() => {
    if (!isAuthenticated) {
      setIsLoadingGuest(true);
      const loadGuestCart = async () => {
        try {
          const guestCart = JSON.parse(localStorage.getItem("guestCart") || "[]");
          
          if (guestCart.length > 0) {
            // Fetch product details for guest cart items
            const productPromises = guestCart.map(async (item: any) => {
              const response = await fetch(`/api/shop/products/${item.productId}`);
              const product = await response.json();
              return {
                ...item,
                product
              };
            });
            
            const cartItemsWithProducts = await Promise.all(productPromises);
            setGuestCartItems(cartItemsWithProducts);
          }
        } catch (error) {
          console.error("Error loading guest cart:", error);
        } finally {
          setIsLoadingGuest(false);
        }
      };
      
      loadGuestCart();
    }
  }, [isAuthenticated]);

  // Determine which cart to use
  const cartItems = isAuthenticated ? authCartItems : guestCartItems;
  const cartLoading = isAuthenticated ? authCartLoading : isLoadingGuest;

  // Get region from localStorage for order summary
  const selectedRegion = localStorage.getItem("selectedRegion") || "hong kong";
  
  // Use region mapping to get regionId for enhanced API calls
  const { getBestRegionId } = useRegionMapping();
  
  // Helper function to get country code from selected region
  const getCountryCode = () => {
    const regionToCountryMap: { [key: string]: string } = {
      'hong-kong': 'HK',
      'united-kingdom': 'GB',
      'united-states': 'US',
      'australia': 'AU',
      'afghanistan': 'AF'
    };
    return regionToCountryMap[selectedRegion] || 'HK';
  };

  // Get marketId for enhanced API calls
  const marketId = getBestRegionId(selectedRegion, getCountryCode());
  
  // Initialize applied promos state (no localStorage persistence)
  // Promo codes should be temporary and not persist across sessions
  
  // Use appliedPromosState for API calls
  const appliedPromos = appliedPromosState;
  
  // Convert applied promos to API format (memoized to prevent unnecessary re-renders)
  const promoCodesForAPI = useMemo(() => 
    appliedPromos.map(promo => promo.id), [appliedPromos]
  );
  
  // Memoize cart items for guest users to prevent unnecessary re-renders
  const memoizedCartItems = useMemo(() => 
    !customer ? cartItems.map(item => ({
      productId: item.productId,
      quantity: item.quantity
    })) : undefined, [customer, cartItems]
  );

  // Use the same order summary hook as cart page
  const { 
    data: orderSummary, 
    isLoading: isLoadingOrderSummary, 
    refetch: refetchOrderSummary 
  } = useOrderSummary({
    customerId: customer?.id || "guest",
    marketId: marketId,
    shippingMethodId: formData.shippingMethod ? parseInt(formData.shippingMethod) : undefined,
    promoCodes: promoCodesForAPI, // Include applied promo codes from cart
    email: formData.email,
    cartItems: memoizedCartItems,
    enabled: cartItems.length > 0
  });

  // No automatic sync - promo state is managed only through user actions

  // Debug cart data - removed to prevent performance issues

  // Fetch markets
  const { data: markets = [] } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Fetch market shipping methods
  const { data: marketMethods = [] } = useQuery({
    queryKey: ["/api/market-shipping-methods"],
  });

  // Fetch active payment methods
  const { data: paymentMethods = [] } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/shop/payment-methods"],
  });

  // Set default payment method when payment methods are loaded
  useEffect(() => {
    if (paymentMethods.length > 0 && !formData.paymentMethod) {
      const defaultMethod = paymentMethods[0];
      setFormData(prev => ({
        ...prev,
        paymentMethod: defaultMethod.name,
        paymentMethodId: defaultMethod.id
      }));
    }
  }, [paymentMethods, formData.paymentMethod]);

  // Function to get payment method icons
  const getPaymentIcon = (name: string) => {
    const nameLower = name.toLowerCase();
    if (nameLower.includes("credit") || nameLower.includes("card")) return "bank-card-line";
    if (nameLower.includes("paypal")) return "paypal-line";
    if (nameLower.includes("bank")) return "bank-line";
    if (nameLower.includes("cash")) return "money-dollar-box-line";
    return "wallet-3-line";
  };

  // Calculate shipping methods directly
  const getAvailableShippingMethods = () => {
    if (!formData.selectedRegion || !marketMethods.length || !markets.length) {
      return [];
    }

    // Find market by country code (selectedRegion now contains country codes like "HK", "MO")
    const selectedMarket = markets.find((market: Market) => 
      market.countries.includes(formData.selectedRegion)
    );
    
    if (!selectedMarket) return [];

    const filteredMethods = marketMethods.filter((method: any) => 
      method.marketId === selectedMarket.id && method.isActive
    );

    return filteredMethods.map((method: any) => ({
      id: method.id.toString(),
      name: method.name,
      price: parseFloat(method.price?.toString() || '0'),
      estimatedDays: method.estimatedDeliveryDays ? `${method.estimatedDeliveryDays} business days` : 'Standard delivery',
      type: method.type || 'flat_rate',
      isActive: method.isActive,
      minAmount: method.minAmount
    }));
  };

  const calculatedShippingMethods = getAvailableShippingMethods();
  const isShippingCalculated = calculatedShippingMethods.length > 0;

  // Use order summary data for calculations (same as cart page)
  const subtotal = orderSummary?.breakdown?.subtotal || 0;
  const getShippingCost = () => {
    if (!formData.shippingMethod || !calculatedShippingMethods.length) return 0;
    const selectedMethod = calculatedShippingMethods.find(method => method.id === formData.shippingMethod);
    return selectedMethod ? selectedMethod.price : 0;
  };
  const shippingCost = getShippingCost();
  const total = subtotal + shippingCost;

  // Auto-select free shipping when qualified
  useEffect(() => {
    if (calculatedShippingMethods.length > 0 && !formData.shippingMethod) {
      const freeShipping = calculatedShippingMethods.find(method => 
        method.type === 'free_shipping' && subtotal >= (method.minAmount || 0)
      );
      
      if (freeShipping) {
        setFormData(prev => ({ ...prev, shippingMethod: freeShipping.id }));
      }
    }
  }, []);

  const updateFormData = useCallback((field: keyof CheckoutFormData, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Handle payment success
  const handlePaymentSuccess = useCallback((orderId: number) => {
    console.log("Payment successful for order:", orderId);
    setLocation(`/shop/order-confirmation/${orderId}`);
  }, [setLocation]);

  // Create order mutation
  const createOrderMutation = useMutation({
    mutationFn: async (orderData: any) => {
      console.log("=== ORDER SUBMISSION DEBUG ===");
      console.log("Order data being submitted:", orderData);
      console.log("Is authenticated:", isAuthenticated);
      
      const endpoint = isAuthenticated ? "/api/shop/orders" : "/api/shop/orders/guest";
      console.log("Using endpoint:", endpoint);
      
      try {
        const result = await apiRequest(endpoint, "POST", orderData);
        console.log("Order creation response:", result);
        return result;
      } catch (error) {
        console.error("Order creation error:", error);
        throw error;
      }
    },
    onSuccess: (data) => {
      console.log("Order creation successful:", data);
      // Handle different response formats for authenticated vs guest orders
      const orderId = data.orderId || data.order?.id;
      console.log("Order created with ID:", orderId, "- showing payment form");
      setCreatedOrderId(orderId);
      // Don't redirect immediately - show Stripe payment form instead
    },
    onError: (error) => {
      console.error("Order creation mutation error:", error);
      // Add user-friendly error handling here
    },
  });

  // Promo code handlers
  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    
    // Check if all required fields are completed
    if (!canUsePromoCodes()) {
      const missing = getPromoRequirements();
      alert(`Please complete the following before applying promo codes:\n\n• ${missing.join('\n• ')}`);
      return;
    }
    
    setIsValidatingPromo(true);
    try {
      // Test the promo code by including it in appropriate API call
      const testPromoCodes = [...appliedPromosState.map(p => p.id), promoCode];
      
      let data;
      
      if (customer) {
        // Use order-summary for authenticated users with apiRequest
        data = await apiRequest("/api/shop/order-summary", "POST", {
          marketId: marketId,
          shippingMethodId: formData.shippingMethod ? parseInt(formData.shippingMethod) : undefined,
          promoCodes: testPromoCodes
        });
      } else {
        // Use calculate-price for guests with fetch
        const response = await fetch("/api/shop/calculate-price", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            customerId: "guest",
            marketId: marketId,
            shippingMethodId: formData.shippingMethod ? parseInt(formData.shippingMethod) : undefined,
            promoCodes: testPromoCodes,
            email: formData.email,
            cartItems: cartItems.map(item => ({
              productId: item.productId,
              quantity: item.quantity
            }))
          })
        });
        data = await response.json();
      }
      
      // Check if the new promo code was successfully applied
      const appliedDiscounts = data.validatedDiscounts?.appliedDiscounts || [];
      const newPromoApplied = appliedDiscounts.find((discount: any) => 
        discount.code === promoCode
      );
      
      if (newPromoApplied) {
        // Add the new promo to the existing state (don't sync all - just add the new one)
        const newPromo = {
          id: promoCode,
          name: newPromoApplied.description || promoCode,
          discount: newPromoApplied.discountAmount || 0,
          type: newPromoApplied.type || 'fixed'
        };
        
        const updatedPromos = [...appliedPromosState, newPromo];
        setAppliedPromosState(updatedPromos);
        setPromoCode("");
      } else {
        // Check if there's an error message in ignored discounts
        const ignoredDiscounts = data.validatedDiscounts?.ignoredDiscounts || [];
        const ignoredPromo = ignoredDiscounts.find((discount: any) => 
          discount.code === promoCode
        );
        const errorMessage = ignoredPromo?.reason || "Invalid promo code or already applied";
        alert(errorMessage);
      }
    } catch (error) {
      console.error("Error applying promo:", error);
      alert("Error applying promo code");
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const handleRemovePromo = (promoCode: string) => {
    // Remove the promo code from the appliedPromosState array
    const updatedPromos = appliedPromosState.filter(p => p.id !== promoCode);
    setAppliedPromosState(updatedPromos);
    
    // The order summary will be automatically updated via the useEffect hook
    // since appliedPromosState changed
  };

  const validateForm = useCallback(() => {
    const requiredFields = ['firstName', 'lastName', 'address', 'city', 'selectedRegion', 'email'];
    return requiredFields.every(field => formData[field as keyof CheckoutFormData]);
  }, [formData]);

  // Check if user can use promo codes (all required fields + shipping method selected)
  const canUsePromoCodes = useCallback(() => {
    const isFormValid = validateForm();
    const hasShippingMethod = !!formData.shippingMethod;
    return isFormValid && hasShippingMethod;
  }, [validateForm, formData.shippingMethod]);

  // Get missing requirements for promo code usage
  const getPromoRequirements = useCallback(() => {
    const requirements = [];
    const requiredFields = {
      firstName: 'First Name',
      lastName: 'Last Name', 
      address: 'Address',
      city: 'City',
      selectedRegion: 'Country/Region',
      email: 'Email'
    };
    
    Object.entries(requiredFields).forEach(([field, label]) => {
      if (!formData[field as keyof CheckoutFormData]) {
        requirements.push(label);
      }
    });
    
    if (!formData.shippingMethod) {
      requirements.push('Shipping Method');
    }
    
    return requirements;
  }, [formData]);

  const handleSubmit = useCallback(async () => {
    console.log("=== HANDLE SUBMIT DEBUG ===");
    console.log("Form validation:", validateForm());
    console.log("Shipping method:", formData.shippingMethod);
    console.log("Payment method:", formData.paymentMethod);
    console.log("Form data:", formData);
    
    if (!validateForm()) {
      console.log("Form validation failed");
      return;
    }
    
    if (!formData.shippingMethod) {
      console.log("No shipping method selected");
      return;
    }

    const shippingAddress = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      address: formData.address,
      apartment: formData.apartment,
      city: formData.city,
      state: formData.state,
      country: formData.selectedRegion, // Use selectedRegion as country code
      zipCode: formData.zipCode,
      phone: formData.phone,
      email: formData.email
    };

    // Find the selected market for proper shipping calculation
    const selectedMarket = markets.find((market: Market) => 
      market.countries.includes(formData.selectedRegion)
    );

    const orderData = {
      // For authenticated users, backend fetches cart from database
      // For guest users, we need to pass cart items
      ...(isAuthenticated ? {} : {
        cartItems: cartItems.map(item => ({
          productId: item.productId,
          quantity: item.quantity,
          price: item.product?.price
        }))
      }),
      shippingAddress,
      billingAddress: shippingAddress, // Use same as shipping for now
      paymentMethod: formData.paymentMethod,
      paymentMethodId: formData.paymentMethodId,
      shippingMethod: formData.shippingMethod, // This will be resolved by backend by ID or name
      marketId: selectedMarket?.id, // Add marketId for proper shipping calculation
      country: getCountryCode(), // Add country for shipping calculation
      promoCodes: promoCodesForAPI, // Pass applied promo codes
      customerInfo: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        marketingConsent: formData.emailNewsOffers
      }
    };

    console.log("Calling createOrderMutation.mutate with data:", orderData);
    createOrderMutation.mutate(orderData);
  }, [formData, isAuthenticated, cartItems, createOrderMutation]);

  const formValid = validateForm();
  const hasShippingMethod = !!formData.shippingMethod;
  const notPending = !createOrderMutation.isPending;
  
  // Check what's missing for better user feedback
  const missingFields = [];
  if (!formData.firstName) missingFields.push("First name");
  if (!formData.lastName) missingFields.push("Last name");
  if (!formData.address) missingFields.push("Address");
  if (!formData.city) missingFields.push("City");
  if (!formData.selectedRegion) missingFields.push("Country/Region");
  if (!formData.phone) missingFields.push("Phone");
  
  const isFormComplete = missingFields.length === 0;
  
  const canPlaceOrder = formValid && isShippingCalculated && hasShippingMethod && notPending;

  if (cartLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <p>Loading checkout...</p>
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
                cartCount={cartItems?.length || 0} 
                onLogout={logout} 
              />
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">OLIVE YOUNG</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLocation("/shop/cart")}
                className="relative"
              >
                <ShoppingCart className="h-4 w-4 mr-2" />
                Cart
              </Button>
              
              {customer ? (
                <div className="flex items-center space-x-4">
                  <span className="text-sm text-gray-600 dark:text-gray-300">
                    Welcome, {customer.name}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setLocation("/shop/account")}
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
                    onClick={() => setLocation("/shop/login")}
                  >
                    Login
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setLocation("/shop/register")}
                  >
                    Register
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6">
          <Button variant="ghost" onClick={() => setLocation("/shop/cart")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Cart
          </Button>
          <h1 className="text-2xl font-bold">Checkout</h1>
        </div>

      <div className="grid lg:grid-cols-2 gap-8">
        {/* Checkout Form */}
        <div className="space-y-6">
          {/* Contact Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">CONTACT</h2>
            <div className="space-y-4">
              <Input
                placeholder="Email"
                value={formData.email}
                onChange={(e) => updateFormData("email", e.target.value)}
              />
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emailNewsOffers"
                  checked={formData.emailNewsOffers}
                  onCheckedChange={(checked) => updateFormData("emailNewsOffers", !!checked)}
                />
                <Label htmlFor="emailNewsOffers" className="text-sm">
                  Email me with news and offers
                </Label>
              </div>
            </div>
          </div>

          {/* Delivery Section */}
          <div>
            <h2 className="text-lg font-semibold mb-4">DELIVERY</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="First name"
                  value={formData.firstName}
                  onChange={(e) => updateFormData("firstName", e.target.value)}
                />
                <Input
                  placeholder="Last name"
                  value={formData.lastName}
                  onChange={(e) => updateFormData("lastName", e.target.value)}
                />
              </div>

              <Select value={formData.selectedRegion} onValueChange={(value) => updateFormData("selectedRegion", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Country/Region" />
                </SelectTrigger>
                <SelectContent>
                  {markets.flatMap((market: Market) => 
                    market.countries.map((country: string) => (
                      <SelectItem key={`${market.id}-${country}`} value={country}>
                        {getCountryName(country)}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>

              <Input
                placeholder="Address"
                value={formData.address}
                onChange={(e) => updateFormData("address", e.target.value)}
              />

              <Input
                placeholder="Apartment, suite, etc. (optional)"
                value={formData.apartment}
                onChange={(e) => updateFormData("apartment", e.target.value)}
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  placeholder="City"
                  value={formData.city}
                  onChange={(e) => updateFormData("city", e.target.value)}
                />
                <Input
                  placeholder="Postal code"
                  value={formData.zipCode}
                  onChange={(e) => updateFormData("zipCode", e.target.value)}
                />
              </div>

              <Input
                placeholder="Phone"
                value={formData.phone}
                onChange={(e) => updateFormData("phone", e.target.value)}
              />
            </div>
          </div>

          {/* Shipping Methods */}
          {formData.selectedRegion && (
            <div>
              <h2 className="text-lg font-semibold mb-4">SHIPPING METHOD</h2>
              {isShippingCalculated && calculatedShippingMethods.length > 0 ? (
                <RadioGroup
                  value={formData.shippingMethod}
                  onValueChange={(value) => updateFormData("shippingMethod", value)}
                  className="space-y-2"
                >
                  {calculatedShippingMethods.map((method) => {
                    const isQualified = method.type !== 'free_shipping' || 
                      subtotal >= (method.minAmount || 0);
                    
                    return (
                      <div
                        key={method.id}
                        className={`flex items-center space-x-3 p-3 border rounded-lg ${
                          !isQualified ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        <RadioGroupItem 
                          value={method.id} 
                          id={method.id}
                          disabled={!isQualified}
                        />
                        <Label
                          htmlFor={method.id}
                          className="flex-1 flex justify-between items-center cursor-pointer"
                        >
                          <div>
                            <span className="font-medium">{method.name}</span>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {method.estimatedDays}
                            </p>
                          </div>
                          <span className="font-medium">
                            {method.price === 0 ? 'Free' : formatPrice(method.price)}
                          </span>
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              ) : (
                <p className="text-gray-500">No shipping methods available for selected region</p>
              )}
            </div>
          )}

          {/* Payment Section - COMMENTED OUT FOR STRIPE INTEGRATION */}
          {/* 
          <div>
            <h2 className="text-lg font-semibold mb-4">PAYMENT</h2>
            <div className="space-y-4">
              {paymentMethods.length > 0 ? (
                <RadioGroup
                  value={formData.paymentMethod}
                  onValueChange={(value) => setFormData({ ...formData, paymentMethod: value })}
                  className="space-y-2"
                >
                  {paymentMethods.map((method) => (
                    <div
                      key={method.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <div className="flex items-center space-x-3">
                        <RadioGroupItem 
                          value={method.id.toString()} 
                          id={method.id.toString()}
                        />
                        <Label
                          htmlFor={method.id.toString()}
                          className="flex items-center space-x-2 cursor-pointer"
                        >
                          <i className={`ri-${getPaymentIcon(method.name)} w-5 h-5`}></i>
                          <span>{method.name}</span>
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2 text-gray-500">
                        <Shield className="w-4 h-4" />
                        <Lock className="w-4 h-4" />
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              ) : (
                <p className="text-gray-500">No payment methods available</p>
              )}
            </div>
          </div>
          */}

          {/* Promo & Offers Section */}
          <div>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center">
                    <Tag className="h-4 w-4 mr-2" />
                    Promo & Offers
                  </CardTitle>
                  <Button variant="ghost" size="sm">
                    More
                    <ChevronRight className="h-3 w-3 ml-1" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Validation Notice */}
                {!canUsePromoCodes() && (
                  <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
                    <p className="text-sm text-amber-800 dark:text-amber-200 mb-2">
                      Complete your order details to apply promo codes:
                    </p>
                    <ul className="text-xs text-amber-700 dark:text-amber-300 space-y-1">
                      {getPromoRequirements().map((requirement, index) => (
                        <li key={index}>• {requirement}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Promo Code Input */}
                <div className="space-y-2">
                  <label className="text-sm font-medium">Promo Code</label>
                  <div className="flex gap-2">
                    <Input
                      placeholder={canUsePromoCodes() ? "Enter promo code" : "Complete order details first"}
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                      onKeyPress={(e) => e.key === 'Enter' && canUsePromoCodes() && handleApplyPromo()}
                      className="flex-1"
                      disabled={!canUsePromoCodes()}
                    />
                    <Button 
                      onClick={handleApplyPromo}
                      disabled={!promoCode.trim() || isValidatingPromo || !canUsePromoCodes()}
                      size="sm"
                    >
                      {isValidatingPromo ? "..." : "Apply"}
                    </Button>
                  </div>
                </div>

                {/* Applied Promos - Only show manually applied (non-automatic) discounts */}
                {orderSummary?.validatedDiscounts?.appliedDiscounts?.filter(discount => !discount.isAutomatic).length > 0 && (
                  <div className="space-y-2">
                    {orderSummary.validatedDiscounts.appliedDiscounts
                      .filter(discount => !discount.isAutomatic)
                      .map((discount, index) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-green-50 dark:bg-green-900/20 rounded-md">
                        <div className="flex items-center">
                          <Badge variant="secondary" className="mr-2">
                            {discount.code}
                          </Badge>
                          <span className="text-sm text-green-600 dark:text-green-400">
                            -{discount.type === 'percentage' ? `${discount.value}%` : formatPrice(discount.discountAmount)}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemovePromo(discount.code)}
                          className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                    <p className="text-xs text-green-600 dark:text-green-400">
                      Promo code has successfully applied!
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Payment Method Selection */}
          <div>
            <h2 className="text-lg font-semibold mb-4">PAYMENT</h2>
            <div className="space-y-4">
              {/* Payment Methods */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Choose Payment Method</Label>
                <RadioGroup 
                  value={formData.paymentMethodId?.toString() || ""}
                  onValueChange={(value) => {
                    const selectedMethod = paymentMethods.find(method => method.id.toString() === value);
                    if (selectedMethod) {
                      setFormData(prev => ({
                        ...prev,
                        paymentMethod: selectedMethod.name,
                        paymentMethodId: selectedMethod.id
                      }));
                    }
                  }}
                  className="space-y-2"
                >
                  {paymentMethods.map((method) => (
                    <div key={method.id} className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800">
                      <RadioGroupItem value={method.id.toString()} id={`payment-${method.id}`} />
                      <Label 
                        htmlFor={`payment-${method.id}`} 
                        className="flex-1 cursor-pointer"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{method.name}</div>
                            {method.description && (
                              <div className="text-sm text-gray-600 dark:text-gray-400">
                                {method.description}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center space-x-2">
                            {method.type === 'integration' && (
                              <div className="flex items-center space-x-1 text-xs text-green-600">
                                <Shield className="w-3 h-3" />
                                <span>Secure</span>
                              </div>
                            )}
                            {method.type === 'manual' && (
                              <div className="text-xs text-gray-600">
                                Manual
                              </div>
                            )}
                          </div>
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              {/* Show Stripe form only when Stripe is selected */}
              {formData.paymentMethodId && 
               paymentMethods.find(m => m.id === formData.paymentMethodId)?.type === 'integration' && 
               paymentMethods.find(m => m.id === formData.paymentMethodId)?.provider === 'stripe' && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
                    <Shield className="w-4 h-4" />
                    <Lock className="w-4 h-4" />
                    <span>Secure payment with Stripe</span>
                  </div>
                  
                  <Elements stripe={getStripePromise()}>
                    <CreditCardForm 
                      onPaymentSuccess={handlePaymentSuccess}
                      orderId={createdOrderId}
                      isProcessing={isProcessingPayment}
                      setIsProcessing={setIsProcessingPayment}
                      onCreateOrder={handleSubmit}
                      canPlaceOrder={canPlaceOrder}
                      orderCreated={!!createdOrderId}
                    />
                  </Elements>
                </div>
              )}

              {/* Show manual payment instructions */}
              {formData.paymentMethodId && 
               paymentMethods.find(m => m.id === formData.paymentMethodId)?.type === 'manual' && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center space-x-2 text-amber-800 dark:text-amber-200 mb-2">
                      <Shield className="w-4 h-4" />
                      <span className="font-medium">Manual Payment Selected</span>
                    </div>
                    <p className="text-sm text-amber-700 dark:text-amber-300">
                      Your order will be created and marked as pending payment. You can complete payment using the selected method during order fulfillment.
                    </p>
                  </div>
                  
                  <Button 
                    onClick={handleSubmit}
                    disabled={!canPlaceOrder}
                    className="w-full"
                    size="lg"
                  >
                    {createOrderMutation.isPending ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Creating Order...
                      </>
                    ) : (
                      <>
                        <Package className="w-4 h-4 mr-2" />
                        Place Order
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {cartItems && cartItems.length > 0 ? (
                <>
                  {/* Cart Items */}
                  <div className="space-y-3">
                    {cartItems.map((item: any) => (
                      <div key={item.id} className="flex items-center gap-3">
                        {/* Product Image */}
                        <div className="flex-shrink-0">
                          {item.product?.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product?.name || 'Product'}
                              className="w-12 h-12 object-cover rounded-md"
                            />
                          ) : (
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900 dark:to-purple-900 rounded-md flex items-center justify-center">
                              <Package className="h-6 w-6 text-gray-500" />
                            </div>
                          )}
                        </div>
                        
                        {/* Product Details */}
                        <div className="flex-1">
                          <p className="font-medium">{item.product?.name || 'Product'}</p>
                          <p className="text-sm text-gray-600 dark:text-gray-400">Qty: {item.quantity}</p>
                          {/* Show applied coupon code for products that are eligible or receive discounts */}
                          {(() => {
                            // Check if this specific product is related to any applied discount
                            const appliedDiscount = orderSummary?.validatedDiscounts?.appliedDiscounts?.find(discount => {
                              // For product-specific discounts, check if this product is in the productIds array
                              if (discount.category === 'amount_off_products' && discount.productIds) {
                                return discount.productIds.includes(item.product?.id);
                              }
                              // For Buy X Get Y discounts, check if this product is eligible OR gets the discount
                              if (discount.category === 'buy_x_get_y') {
                                const isEligible = discount.productIds && discount.productIds.includes(item.product?.id);
                                const getsDiscount = discount.customerGetsProductIds && discount.customerGetsProductIds.includes(item.product?.id);
                                return isEligible || getsDiscount;
                              }
                              // For order-level discounts, all products receive the discount
                              if (discount.category === 'amount_off_order') {
                                return true;
                              }
                              return false;
                            });

                            if (appliedDiscount && appliedPromos.length > 0) {
                              // Check if this product actually gets the discount (for showing discount amount)
                              const getsDiscount = appliedDiscount.category === 'buy_x_get_y' 
                                ? appliedDiscount.customerGetsProductIds?.includes(item.product?.id)
                                : true; // For other discount types, show amount if applicable

                              return (
                                <div className="text-sm text-green-600 font-medium">
                                  coupon({appliedPromos[0].id})
                                  {getsDiscount && appliedDiscount.category === 'buy_x_get_y' && (
                                    <span className="ml-1">(-{((item.product?.price || 0) * item.quantity * 0.6).toFixed(2)})</span>
                                  )}
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        
                        {/* Price - Show "FREE" with strikethrough original price for discounted items */}
                        <div className="text-right">
                          {appliedPromos.length > 0 && (orderSummary?.breakdown?.promoDiscount > 0 || orderSummary?.breakdown?.buyXGetYDiscount > 0) && item.product?.id === 11 ? (
                            <div className="flex flex-col items-end">
                              <span className="text-sm text-gray-500 line-through">
                                {formatPrice((item.product?.price || 0) * item.quantity)}
                              </span>
                              <span className="font-medium text-green-600">FREE</span>
                            </div>
                          ) : (
                            <p className="font-medium">{formatPrice((item.product?.price || 0) * item.quantity)}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  <Separator />

                  {/* Price Breakdown - Using server-side order summary */}
                  <div className="space-y-2">
                    {orderSummary && (
                      <>
                        <div className="flex justify-between">
                          <span>Total Items Value</span>
                          <span>{formatPrice(orderSummary.breakdown.totalItemsValue)}</span>
                        </div>
                        
                        {/* Total Discount Section - Only show if there are individual discounts */}
                        {(orderSummary.breakdown.productDiscount > 0 || orderSummary.breakdown.buyXGetYDiscount > 0 || orderSummary.breakdown.promoDiscount > 0) && (
                          <div className="flex justify-between text-green-600">
                            <span>Total Discount</span>
                            <span>-{formatPrice(orderSummary.breakdown.productDiscount + (orderSummary.breakdown.buyXGetYDiscount || 0) + orderSummary.breakdown.promoDiscount)}</span>
                          </div>
                        )}
                        
                        {/* Product Sale Discounts (compare prices) */}
                        {orderSummary.breakdown.productDiscount > 0 && (
                          <div className="flex justify-between text-green-600 text-sm ml-4">
                            <span className="flex items-center gap-1">
                              <Tag className="h-3 w-3" />
                              Sale
                            </span>
                            <span>-{formatPrice(orderSummary.breakdown.productDiscount)}</span>
                          </div>
                        )}
                        
                        {/* Applied Promotional Discounts - Show ALL discounts here */}
                        {orderSummary.validatedDiscounts?.appliedDiscounts?.map((discount, index) => {
                          const getCategoryIcon = (category: string) => {
                            switch (category) {
                              case 'amount_off_products':
                                return <Tag className="h-3 w-3" />;
                              case 'amount_off_order':
                                return <ShoppingCart className="h-3 w-3" />;
                              case 'buy_x_get_y':
                                return <Tag className="h-3 w-3" />;
                              case 'free_shipping':
                                return <Package className="h-3 w-3" />;
                              default:
                                return <Tag className="h-3 w-3" />;
                            }
                          };

                          // Helper function to get product names for amount_off_products discounts
                          const getDiscountedProductNames = (discount: any) => {
                            if (discount.category !== 'amount_off_products' || !discount.productIds) {
                              return null;
                            }
                            
                            const discountedProducts = cartItems.filter(item => 
                              discount.productIds.includes(item.product.id)
                            );
                            
                            if (discountedProducts.length === 0) return null;
                            
                            return discountedProducts.map(item => item.product.name).join(', ');
                          };

                          const discountedProducts = getDiscountedProductNames(discount);
                          
                          return (
                            <div key={index} className="text-green-600 text-sm ml-4">
                              <div className="flex justify-between">
                                <span className="flex items-center gap-1">
                                  {getCategoryIcon(discount.category)}
                                  {discount.description || discount.code}
                                  {discount.isAutomatic && (
                                    <span className="text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-1 rounded">
                                      Auto
                                    </span>
                                  )}
                                </span>
                                <span>-{formatPrice(discount.discountAmount)}</span>
                              </div>
                              {/* Show which products receive the discount */}
                              {discountedProducts && (
                                <div className="text-xs text-gray-500 mt-1 pl-4">
                                  Applied to: {discountedProducts}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        
                        {/* Fallback for old promotional discount format */}
                        {(!orderSummary.validatedDiscounts || orderSummary.validatedDiscounts.appliedDiscounts.length === 0) && (
                          <>
                            {orderSummary.breakdown.buyXGetYDiscount > 0 && (
                              <div className="flex justify-between text-green-600 text-sm ml-4">
                                <span>• {orderSummary.breakdown.buyXGetYCode || 'Buy X Get Y'}</span>
                                <span>-{formatPrice(orderSummary.breakdown.buyXGetYDiscount)}</span>
                              </div>
                            )}
                            
                            {orderSummary.breakdown.promoDiscount > 0 && (
                              <div className="flex justify-between text-green-600 text-sm ml-4">
                                <span>• Coupon</span>
                                <span>-{formatPrice(orderSummary.breakdown.promoDiscount)}</span>
                              </div>
                            )}
                          </>
                        )}
                        
                        <div className="flex justify-between">
                          <span>Subtotal</span>
                          <span>{formatPrice(orderSummary.breakdown.subtotal)}</span>
                        </div>

                        <div className="flex justify-between">
                          <span>Shipping</span>
                          <span>
                            {!isShippingCalculated || !formData.shippingMethod ? (
                              <span className="text-gray-500 dark:text-gray-400">Calculated at next step</span>
                            ) : (
                              formatPrice(shippingCost)
                            )}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <Separator />

                  <div className="flex justify-between text-xl font-bold">
                    <span>Total</span>
                    <span>
                      {!isShippingCalculated || !formData.shippingMethod || !orderSummary ? (
                        <span className="text-gray-500 dark:text-gray-400">-</span>
                      ) : (
                        formatPrice(orderSummary.breakdown.subtotal + shippingCost)
                      )}
                    </span>
                  </div>
                </>
              ) : (
                <p>No items in cart</p>
              )}

              {/* Show helpful error message when form is incomplete */}
              {!canPlaceOrder && missingFields.length > 0 && (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
                  <h4 className="font-medium text-red-800 dark:text-red-200 mb-2">
                    Please complete the following required fields:
                  </h4>
                  <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                    {missingFields.map((field, index) => (
                      <li key={index}>• {field}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Order button now handled by CreditCardForm */}
            </CardContent>
          </Card>
        </div>
      </div>
      </div>
    </div>
  );
}