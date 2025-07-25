import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Globe, Truck, Edit, Trash2, ToggleLeft, ToggleRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Market {
  id: number;
  name: string;
  countries: string[];
  createdAt: string;
}

interface MarketShippingMethod {
  id: number;
  marketId: number;
  name: string;
  type: 'flat_rate' | 'free_shipping' | 'pickup';
  price: number;
  minAmount?: number | null;
  description?: string | null;
  isActive: boolean;
}

// Comprehensive country mapping for proper name display
const COUNTRIES_BY_CONTINENT: Record<string, any[]> = {
  Asia: [
    { code: "HK", name: "Hong Kong SAR", flag: "🇭🇰" },
    { code: "MO", name: "Macau SAR", flag: "🇲🇴" },
    { code: "CN", name: "China", flag: "🇨🇳" },
    { code: "JP", name: "Japan", flag: "🇯🇵" },
    { code: "SG", name: "Singapore", flag: "🇸🇬" },
    { code: "KR", name: "South Korea", flag: "🇰🇷" },
    { code: "TW", name: "Taiwan", flag: "🇹🇼" },
    { code: "TH", name: "Thailand", flag: "🇹🇭" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾" },
    { code: "PH", name: "Philippines", flag: "🇵🇭" },
    { code: "VN", name: "Vietnam", flag: "🇻🇳" },
    { code: "ID", name: "Indonesia", flag: "🇮🇩" },
    { code: "IN", name: "India", flag: "🇮🇳" },
    { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
    { code: "AM", name: "Armenia", flag: "🇦🇲" },
    { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
    { code: "BH", name: "Bahrain", flag: "🇧🇭" },
    { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
    { code: "BT", name: "Bhutan", flag: "🇧🇹" },
    { code: "BN", name: "Brunei", flag: "🇧🇳" },
    { code: "KH", name: "Cambodia", flag: "🇰🇭" },
    { code: "CY", name: "Cyprus", flag: "🇨🇾" },
    { code: "GE", name: "Georgia", flag: "🇬🇪" },
    { code: "IR", name: "Iran", flag: "🇮🇷" },
    { code: "IQ", name: "Iraq", flag: "🇮🇶" },
    { code: "IL", name: "Israel", flag: "🇮🇱" },
    { code: "JO", name: "Jordan", flag: "🇯🇴" },
    { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
    { code: "KW", name: "Kuwait", flag: "🇰🇼" },
    { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬" },
    { code: "LA", name: "Laos", flag: "🇱🇦" },
    { code: "LB", name: "Lebanon", flag: "🇱🇧" },
    { code: "MV", name: "Maldives", flag: "🇲🇻" },
    { code: "MN", name: "Mongolia", flag: "🇲🇳" },
    { code: "MM", name: "Myanmar", flag: "🇲🇲" },
    { code: "NP", name: "Nepal", flag: "🇳🇵" },
    { code: "KP", name: "North Korea", flag: "🇰🇵" },
    { code: "OM", name: "Oman", flag: "🇴🇲" },
    { code: "PK", name: "Pakistan", flag: "🇵🇰" },
    { code: "PS", name: "Palestine", flag: "🇵🇸" },
    { code: "QA", name: "Qatar", flag: "🇶🇦" },
    { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
    { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
    { code: "SY", name: "Syria", flag: "🇸🇾" },
    { code: "TJ", name: "Tajikistan", flag: "🇹🇯" },
    { code: "TL", name: "Timor-Leste", flag: "🇹🇱" },
    { code: "TR", name: "Turkey", flag: "🇹🇷" },
    { code: "TM", name: "Turkmenistan", flag: "🇹🇲" },
    { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
    { code: "UZ", name: "Uzbekistan", flag: "🇺🇿" },
    { code: "YE", name: "Yemen", flag: "🇾🇪" }
  ],
  Europe: [
    { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
    { code: "DE", name: "Germany", flag: "🇩🇪" },
    { code: "FR", name: "France", flag: "🇫🇷" },
    { code: "IT", name: "Italy", flag: "🇮🇹" },
    { code: "ES", name: "Spain", flag: "🇪🇸" },
    { code: "NL", name: "Netherlands", flag: "🇳🇱" },
    { code: "BE", name: "Belgium", flag: "🇧🇪" },
    { code: "CH", name: "Switzerland", flag: "🇨🇭" },
    { code: "AT", name: "Austria", flag: "🇦🇹" },
    { code: "SE", name: "Sweden", flag: "🇸🇪" },
    { code: "NO", name: "Norway", flag: "🇳🇴" },
    { code: "DK", name: "Denmark", flag: "🇩🇰" },
    { code: "AL", name: "Albania", flag: "🇦🇱" },
    { code: "AD", name: "Andorra", flag: "🇦🇩" },
    { code: "BY", name: "Belarus", flag: "🇧🇾" },
    { code: "BA", name: "Bosnia and Herzegovina", flag: "🇧🇦" },
    { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
    { code: "HR", name: "Croatia", flag: "🇭🇷" },
    { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
    { code: "EE", name: "Estonia", flag: "🇪🇪" },
    { code: "FI", name: "Finland", flag: "🇫🇮" },
    { code: "GR", name: "Greece", flag: "🇬🇷" },
    { code: "HU", name: "Hungary", flag: "🇭🇺" },
    { code: "IS", name: "Iceland", flag: "🇮🇸" },
    { code: "IE", name: "Ireland", flag: "🇮🇪" },
    { code: "XK", name: "Kosovo", flag: "🇽🇰" },
    { code: "LV", name: "Latvia", flag: "🇱🇻" },
    { code: "LI", name: "Liechtenstein", flag: "🇱🇮" },
    { code: "LT", name: "Lithuania", flag: "🇱🇹" },
    { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
    { code: "MT", name: "Malta", flag: "🇲🇹" },
    { code: "MD", name: "Moldova", flag: "🇲🇩" },
    { code: "MC", name: "Monaco", flag: "🇲🇨" },
    { code: "ME", name: "Montenegro", flag: "🇲🇪" },
    { code: "MK", name: "North Macedonia", flag: "🇲🇰" },
    { code: "PL", name: "Poland", flag: "🇵🇱" },
    { code: "PT", name: "Portugal", flag: "🇵🇹" },
    { code: "RO", name: "Romania", flag: "🇷🇴" },
    { code: "RU", name: "Russia", flag: "🇷🇺" },
    { code: "SM", name: "San Marino", flag: "🇸🇲" },
    { code: "RS", name: "Serbia", flag: "🇷🇸" },
    { code: "SK", name: "Slovakia", flag: "🇸🇰" },
    { code: "SI", name: "Slovenia", flag: "🇸🇮" },
    { code: "UA", name: "Ukraine", flag: "🇺🇦" },
    { code: "VA", name: "Vatican City", flag: "🇻🇦" }
  ],
  "North America": [
    { code: "US", name: "United States", flag: "🇺🇸" },
    { code: "CA", name: "Canada", flag: "🇨🇦" },
    { code: "MX", name: "Mexico", flag: "🇲🇽" },
    { code: "AG", name: "Antigua and Barbuda", flag: "🇦🇬" },
    { code: "BS", name: "Bahamas", flag: "🇧🇸" },
    { code: "BB", name: "Barbados", flag: "🇧🇧" },
    { code: "BZ", name: "Belize", flag: "🇧🇿" },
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
    { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
    { code: "PA", name: "Panama", flag: "🇵🇦" },
    { code: "KN", name: "Saint Kitts and Nevis", flag: "🇰🇳" },
    { code: "LC", name: "Saint Lucia", flag: "🇱🇨" },
    { code: "VC", name: "Saint Vincent and the Grenadines", flag: "🇻🇨" },
    { code: "TT", name: "Trinidad and Tobago", flag: "🇹🇹" }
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
    { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
    { code: "FJ", name: "Fiji", flag: "🇫🇯" },
    { code: "KI", name: "Kiribati", flag: "🇰🇮" },
    { code: "MH", name: "Marshall Islands", flag: "🇲🇭" },
    { code: "FM", name: "Micronesia", flag: "🇫🇲" },
    { code: "NR", name: "Nauru", flag: "🇳🇷" },
    { code: "PW", name: "Palau", flag: "🇵🇼" },
    { code: "PG", name: "Papua New Guinea", flag: "🇵🇬" },
    { code: "WS", name: "Samoa", flag: "🇼🇸" },
    { code: "SB", name: "Solomon Islands", flag: "🇸🇧" },
    { code: "TO", name: "Tonga", flag: "🇹🇴" },
    { code: "TV", name: "Tuvalu", flag: "🇹🇻" },
    { code: "VU", name: "Vanuatu", flag: "🇻🇺" }
  ],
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
  ]
};

const getCountryNames = (countryCodes: string[]) => {
  const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
  return countryCodes
    .map(code => allCountries.find(country => country.code === code))
    .filter(Boolean)
    .map(country => country!.name);
};

function AddMethodDialog({ 
  isOpen, 
  onClose, 
  marketId 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  marketId: number; 
}) {
  const [methodType, setMethodType] = useState<'flat_rate' | 'free_shipping' | 'pickup'>('flat_rate');
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    minAmount: '',
    description: '',
    estimatedDays: '',
    taxStatus: 'taxable',
    shippingClass: ''
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMethodMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/market-shipping-methods", "POST", data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Shipping method added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      onClose();
      resetForm();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add shipping method",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      price: '',
      minAmount: '',
      description: '',
      estimatedDays: '',
      taxStatus: 'taxable',
      shippingClass: ''
    });
    setMethodType('flat_rate');
  };

  const handleSubmit = () => {
    const methodData = {
      marketId,
      name: formData.name,
      type: methodType,
      price: methodType === 'free_shipping' ? 0 : parseFloat(formData.price) || 0,
      minAmount: formData.minAmount ? parseFloat(formData.minAmount) : null,
      description: formData.description || null,
      isActive: true
    };

    createMethodMutation.mutate(methodData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Shipping Method</DialogTitle>
          <DialogDescription>
            Create a new shipping method for this market.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Method Type Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Method Type</Label>
            <div className="grid grid-cols-3 gap-3">
              <div
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  methodType === 'flat_rate' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setMethodType('flat_rate')}
              >
                <div className="text-center">
                  <Truck className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                  <div className="font-medium">Flat Rate</div>
                  <div className="text-xs text-gray-500">Fixed shipping cost</div>
                </div>
              </div>
              
              <div
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  methodType === 'free_shipping' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setMethodType('free_shipping')}
              >
                <div className="text-center">
                  <Globe className="w-6 h-6 mx-auto mb-2 text-green-600" />
                  <div className="font-medium">Free Shipping</div>
                  <div className="text-xs text-gray-500">No shipping charge</div>
                </div>
              </div>
              
              <div
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  methodType === 'pickup' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setMethodType('pickup')}
              >
                <div className="text-center">
                  <div className="w-6 h-6 mx-auto mb-2 text-purple-600 flex items-center justify-center">📦</div>
                  <div className="font-medium">Local Pickup</div>
                  <div className="text-xs text-gray-500">Customer collects</div>
                </div>
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="method-name">Method Name *</Label>
              <Input
                id="method-name"
                placeholder="e.g., Standard Shipping"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            {methodType !== 'free_shipping' && (
              <div className="space-y-2">
                <Label htmlFor="price">Price (HK$) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                />
              </div>
            )}

            {methodType === 'free_shipping' && (
              <div className="space-y-2">
                <Label htmlFor="min-amount">Minimum Order Amount (HK$)</Label>
                <Input
                  id="min-amount"
                  type="number"
                  step="0.01"
                  placeholder="e.g., 500.00"
                  value={formData.minAmount}
                  onChange={(e) => setFormData({ ...formData, minAmount: e.target.value })}
                />
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Optional description of the shipping method"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tax-status">Tax Status</Label>
              <Select value={formData.taxStatus} onValueChange={(value) => setFormData({ ...formData, taxStatus: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="taxable">Taxable</SelectItem>
                  <SelectItem value="none">None</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="estimated-days">Estimated Delivery (days)</Label>
              <Input
                id="estimated-days"
                placeholder="e.g., 3-5"
                value={formData.estimatedDays}
                onChange={(e) => setFormData({ ...formData, estimatedDays: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button 
              onClick={handleSubmit}
              disabled={!formData.name || (methodType !== 'free_shipping' && !formData.price)}
            >
              Add Method
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MarketMethodsDialog({ market }: { market: Market }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<MarketShippingMethod | null>(null);

  // Fetch shipping methods for this market
  const { data: methods = [], isLoading: methodsLoading } = useQuery<MarketShippingMethod[]>({
    queryKey: ["/api/market-shipping-methods", { marketId: market.id }],
    queryFn: () => apiRequest(`/api/market-shipping-methods?marketId=${market.id}`, "GET"),
    enabled: isOpen,
  });

  const toggleMethodMutation = useMutation({
    mutationFn: ({ methodId, isActive }: { methodId: number; isActive: boolean }) =>
      apiRequest(`/api/market-shipping-methods/${methodId}`, "PATCH", { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update shipping method",
        variant: "destructive",
      });
    },
  });

  const deleteMethodMutation = useMutation({
    mutationFn: (methodId: number) => apiRequest(`/api/market-shipping-methods/${methodId}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/market-shipping-methods"] });
      toast({
        title: "Success",
        description: "Shipping method deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete shipping method",
        variant: "destructive",
      });
    },
  });

  const handleToggleActive = (method: MarketShippingMethod) => {
    toggleMethodMutation.mutate({
      methodId: method.id,
      isActive: !method.isActive
    });
  };

  const handleDelete = (methodId: number) => {
    if (confirm("Are you sure you want to delete this shipping method?")) {
      deleteMethodMutation.mutate(methodId);
    }
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            Manage Methods
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Shipping Methods for {market.name}</DialogTitle>
            <DialogDescription>
              Countries: {getCountryNames(market.countries).join(', ')}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-600">
                {methods.length} shipping method(s) configured
              </div>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Add Method
              </Button>
            </div>

            {methodsLoading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => (
                  <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : methods.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Truck className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No shipping methods configured</p>
                <p className="text-sm">Add a method to start shipping to this market</p>
              </div>
            ) : (
              <div className="space-y-2">
                {methods.map((method) => (
                  <div key={method.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h4 className="font-medium">{method.name}</h4>
                        <Badge variant={method.type === 'free_shipping' ? 'secondary' : 'outline'}>
                          {method.type.replace('_', ' ')}
                        </Badge>
                        <Badge variant={method.isActive ? 'default' : 'secondary'}>
                          {method.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">
                        {method.type === 'free_shipping' ? (
                          method.minAmount ? `Free shipping on orders over HK$${method.minAmount}` : 'Free shipping'
                        ) : (
                          `HK$${method.price}`
                        )}
                        {method.description && ` • ${method.description}`}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleActive(method)}
                        className="p-1 hover:bg-gray-100 rounded"
                      >
                        {method.isActive ? (
                          <ToggleRight className="w-5 h-5 text-blue-600" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-gray-400" />
                        )}
                      </button>
                      <button
                        onClick={() => handleDelete(method.id)}
                        className="p-1 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <AddMethodDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        marketId={market.id}
      />
    </>
  );
}

function ShippingMarketsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Fetch markets
  const { data: markets = [], isLoading: marketsLoading } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Fetch all shipping methods with refresh enabled
  const { data: allMethods = [], isLoading: methodsLoading } = useQuery({
    queryKey: ["/api/market-shipping-methods"],
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0, // Always consider data stale to force refresh
  });

  // Group methods by market
  const methodsByMarket = allMethods.reduce((acc: any, method: any) => {
    if (!acc[method.marketId]) {
      acc[method.marketId] = [];
    }
    acc[method.marketId].push(method);
    return acc;
  }, {});

  // Filter and paginate data
  const filteredMarkets = markets.filter((market: Market) => {
    const searchLower = searchTerm.toLowerCase();
    const marketName = market.name.toLowerCase();
    const countries = getCountryNames(market.countries).join(' ').toLowerCase();
    return marketName.includes(searchLower) || countries.includes(searchLower);
  });

  const totalPages = Math.ceil(filteredMarkets.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedMarkets = filteredMarkets.slice(startIndex, startIndex + pageSize);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handlePageSizeChange = (value: string) => {
    setPageSize(parseInt(value));
    setCurrentPage(1);
  };

  if (marketsLoading || methodsLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-96 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Shipping by Markets</h1>
          <p className="text-gray-600">Manage shipping methods for each market you sell to</p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild>
            <a href="/admin/settings/markets">
              <Globe className="w-4 h-4 mr-2" />
              Manage Markets
            </a>
          </Button>
        </div>
      </div>

      {markets.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Globe className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-medium mb-2">No Markets Configured</h3>
            <p className="text-gray-600 mb-4">
              You need to set up markets before you can configure shipping methods.
            </p>
            <Button asChild>
              <a href="/admin/settings/markets">
                <Plus className="w-4 h-4 mr-2" />
                Add Markets
              </a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Markets & Shipping Methods</CardTitle>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="Search markets or countries..."
                    value={searchTerm}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
                <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="5">5 per page</SelectItem>
                    <SelectItem value="10">10 per page</SelectItem>
                    <SelectItem value="25">25 per page</SelectItem>
                    <SelectItem value="50">50 per page</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {filteredMarkets.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No markets found matching your search</p>
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Market Name</TableHead>
                      <TableHead>Countries/Regions</TableHead>
                      <TableHead>Shipping Methods</TableHead>
                      <TableHead>Active Methods</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedMarkets.map((market: Market) => {
                      const methods = methodsByMarket[market.id] || [];
                      const activeMethods = methods.filter((m: any) => m.isActive);
                      
                      return (
                        <TableRow key={market.id}>
                          <TableCell className="font-medium">{market.name}</TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-md">
                              {getCountryNames(market.countries).slice(0, 3).map((countryName, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {countryName}
                                </Badge>
                              ))}
                              {market.countries.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{market.countries.length - 3} more
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1">
                              {methods.slice(0, 2).map((method: any) => (
                                <Badge key={method.id} variant="outline" className="text-xs">
                                  {method.name}
                                </Badge>
                              ))}
                              {methods.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{methods.length - 2} more
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={activeMethods.length > 0 ? "default" : "secondary"}>
                              {activeMethods.length} of {methods.length} active
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <MarketMethodsDialog market={market} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <div className="text-sm text-gray-600">
                      Showing {startIndex + 1}-{Math.min(startIndex + pageSize, filteredMarkets.length)} of {filteredMarkets.length} markets
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const pageNum = i + 1;
                        const isCurrentPage = pageNum === currentPage;
                        
                        return (
                          <Button
                            key={pageNum}
                            variant={isCurrentPage ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default ShippingMarketsPage;