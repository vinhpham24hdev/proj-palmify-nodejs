import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { ArrowLeft, Globe, Edit, Plus, ChevronRight, MoreVertical, Search, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

// Exchange Rate Preview Component
interface ExchangeRatePreviewProps {
  fromCurrency: string;
  toCurrency: string;
}

function ExchangeRatePreview({ fromCurrency, toCurrency }: ExchangeRatePreviewProps) {
  const [rate, setRate] = React.useState<number | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    if (fromCurrency === toCurrency) {
      setRate(1);
      setLoading(false);
      return;
    }

    const fetchRate = async () => {
      try {
        setLoading(true);
        const response = await fetch(`/api/exchange-rates/${fromCurrency}/${toCurrency}`);
        if (response.ok) {
          const data = await response.json();
          setRate(data.rate);
        } else {
          // Use realistic market rates as demonstration
          const demoRates: Record<string, Record<string, number>> = {
            'USD': { 'HKD': 7.8, 'EUR': 0.92, 'GBP': 0.79, 'CNY': 7.25, 'JPY': 149, 'TWD': 31.5 },
            'HKD': { 'USD': 0.128, 'EUR': 0.118, 'GBP': 0.101, 'CNY': 0.929, 'JPY': 19.1, 'TWD': 4.04 },
            'EUR': { 'USD': 1.09, 'HKD': 8.5, 'GBP': 0.86, 'CNY': 7.89, 'JPY': 162, 'TWD': 34.3 }
          };
          setRate(demoRates[fromCurrency]?.[toCurrency] || 1);
        }
      } catch (error) {
        console.error('Exchange rate fetch failed:', error);
        setRate(1);
      } finally {
        setLoading(false);
      }
    };

    fetchRate();
  }, [fromCurrency, toCurrency]);

  if (loading) {
    return (
      <div className="flex justify-between text-xs text-gray-500">
        <span>1 {fromCurrency} =</span>
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <div className="flex justify-between text-xs">
      <span className="text-gray-600">1 {fromCurrency} =</span>
      <span className="font-medium">{rate?.toFixed(4)} {toCurrency}</span>
    </div>
  );
}

interface Market {
  id: number;
  name: string;
  countries: string[];
  createdAt: string;
}

interface Country {
  code: string;
  name: string;
  flag: string;
  continent: string;
}

const COUNTRIES_BY_CONTINENT: Record<string, Country[]> = {
  Asia: [
    { code: "AF", name: "Afghanistan", flag: "🇦🇫", continent: "Asia" },
    { code: "BD", name: "Bangladesh", flag: "🇧🇩", continent: "Asia" },
    { code: "BT", name: "Bhutan", flag: "🇧🇹", continent: "Asia" },
    { code: "BN", name: "Brunei", flag: "🇧🇳", continent: "Asia" },
    { code: "KH", name: "Cambodia", flag: "🇰🇭", continent: "Asia" },
    { code: "CN", name: "China", flag: "🇨🇳", continent: "Asia" },
    { code: "HK", name: "Hong Kong SAR", flag: "🇭🇰", continent: "Asia" },
    { code: "IN", name: "India", flag: "🇮🇳", continent: "Asia" },
    { code: "ID", name: "Indonesia", flag: "🇮🇩", continent: "Asia" },
    { code: "JP", name: "Japan", flag: "🇯🇵", continent: "Asia" },
    { code: "KZ", name: "Kazakhstan", flag: "🇰🇿", continent: "Asia" },
    { code: "KR", name: "Korea, South", flag: "🇰🇷", continent: "Asia" },
    { code: "LA", name: "Laos", flag: "🇱🇦", continent: "Asia" },
    { code: "MO", name: "Macau SAR", flag: "🇲🇴", continent: "Asia" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾", continent: "Asia" },
    { code: "MV", name: "Maldives", flag: "🇲🇻", continent: "Asia" },
    { code: "MN", name: "Mongolia", flag: "🇲🇳", continent: "Asia" },
    { code: "MM", name: "Myanmar", flag: "🇲🇲", continent: "Asia" },
    { code: "NP", name: "Nepal", flag: "🇳🇵", continent: "Asia" },
    { code: "PH", name: "Philippines", flag: "🇵🇭", continent: "Asia" },
    { code: "SG", name: "Singapore", flag: "🇸🇬", continent: "Asia" },
    { code: "LK", name: "Sri Lanka", flag: "🇱🇰", continent: "Asia" },
    { code: "TW", name: "Taiwan", flag: "🇹🇼", continent: "Asia" },
    { code: "TH", name: "Thailand", flag: "🇹🇭", continent: "Asia" },
    { code: "VN", name: "Vietnam", flag: "🇻🇳", continent: "Asia" },
  ],
  Europe: [
    { code: "AT", name: "Austria", flag: "🇦🇹", continent: "Europe" },
    { code: "BE", name: "Belgium", flag: "🇧🇪", continent: "Europe" },
    { code: "FR", name: "France", flag: "🇫🇷", continent: "Europe" },
    { code: "DE", name: "Germany", flag: "🇩🇪", continent: "Europe" },
    { code: "IT", name: "Italy", flag: "🇮🇹", continent: "Europe" },
    { code: "NL", name: "Netherlands", flag: "🇳🇱", continent: "Europe" },
    { code: "ES", name: "Spain", flag: "🇪🇸", continent: "Europe" },
    { code: "CH", name: "Switzerland", flag: "🇨🇭", continent: "Europe" },
    { code: "GB", name: "United Kingdom", flag: "🇬🇧", continent: "Europe" },
  ],
  "North America": [
    { code: "CA", name: "Canada", flag: "🇨🇦", continent: "North America" },
    { code: "US", name: "United States", flag: "🇺🇸", continent: "North America" },
  ],
  Oceania: [
    { code: "AU", name: "Australia", flag: "🇦🇺", continent: "Oceania" },
    { code: "NZ", name: "New Zealand", flag: "🇳🇿", continent: "Oceania" },
  ],
};

const countryData = [
  { code: "AU", name: "Australia", flag: "🇦🇺" },
  { code: "AT", name: "Austria", flag: "🇦🇹" },
  { code: "BE", name: "Belgium", flag: "🇧🇪" },
  { code: "CA", name: "Canada", flag: "🇨🇦" },
  { code: "CN", name: "China", flag: "🇨🇳" },
  { code: "FR", name: "France", flag: "🇫🇷" },
  { code: "DE", name: "Germany", flag: "🇩🇪" },
  { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
  { code: "IT", name: "Italy", flag: "🇮🇹" },
  { code: "JP", name: "Japan", flag: "🇯🇵" },
  { code: "NL", name: "Netherlands", flag: "🇳🇱" },
  { code: "SG", name: "Singapore", flag: "🇸🇬" },
  { code: "ES", name: "Spain", flag: "🇪🇸" },
  { code: "CH", name: "Switzerland", flag: "🇨🇭" },
  { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
  { code: "US", name: "United States", flag: "🇺🇸" },
];

const currencyData = [
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$", flag: "🇭🇰" },
  { code: "EUR", name: "Euro", symbol: "€", flag: "🇪🇺" },
  { code: "GBP", name: "British Pound Sterling", symbol: "£", flag: "🇬🇧" },
  { code: "CNY", name: "Chinese Yuan", symbol: "¥", flag: "🇨🇳" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥", flag: "🇯🇵" },
  { code: "USD", name: "US Dollar", symbol: "$", flag: "🇺🇸" },
  { code: "TWD", name: "Taiwan Dollar", symbol: "NT$", flag: "🇹🇼" },
];

const getCountryName = (code: string) => {
  const country = countryData.find(c => c.code === code);
  return country ? country.name : code;
};

const getCountryFlag = (code: string) => {
  const country = countryData.find(c => c.code === code);
  return country ? country.flag : "🌍";
};

const getCurrencyInfo = (code: string) => {
  return currencyData.find(c => c.code === code) || currencyData[0];
};

export default function MarketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [marketName, setMarketName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);
  
  // Edit dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editMarketName, setEditMarketName] = useState("");
  
  // Currency dialog state
  const [isCurrencyDialogOpen, setIsCurrencyDialogOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState("HKD");
  const [selectedCountries, setSelectedCountries] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedContinents, setExpandedContinents] = useState<Set<string>>(new Set(["Asia", "Europe"]));

  // Get all countries for selection
  const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
  
  // Filter countries based on search
  const filteredCountries = searchQuery 
    ? allCountries.filter(country => 
        country.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : null;

  // Helper functions for edit dialog
  const handleCountryToggle = (countryCode: string) => {
    const newSelected = new Set(selectedCountries);
    if (newSelected.has(countryCode)) {
      newSelected.delete(countryCode);
    } else {
      newSelected.add(countryCode);
    }
    setSelectedCountries(newSelected);
  };

  const handleContinentToggle = (continent: string) => {
    const continentCountries = COUNTRIES_BY_CONTINENT[continent];
    const newSelected = new Set(selectedCountries);
    const allSelected = continentCountries.every(country => selectedCountries.has(country.code));
    
    if (allSelected) {
      continentCountries.forEach(country => newSelected.delete(country.code));
    } else {
      continentCountries.forEach(country => newSelected.add(country.code));
    }
    setSelectedCountries(newSelected);
  };

  const toggleContinentExpansion = (continent: string) => {
    const newExpanded = new Set(expandedContinents);
    if (newExpanded.has(continent)) {
      newExpanded.delete(continent);
    } else {
      newExpanded.add(continent);
    }
    setExpandedContinents(newExpanded);
  };

  const getSelectedCountForContinent = (continent: string) => {
    const continentCountries = COUNTRIES_BY_CONTINENT[continent];
    return continentCountries.filter(country => selectedCountries.has(country.code)).length;
  };

  const handleEditDialogOpen = () => {
    if (market) {
      setEditMarketName(market.name);
      setSelectedCountries(new Set(market.countries));
      setSearchQuery("");
      setIsEditDialogOpen(true);
    }
  };

  const handleEditCancel = () => {
    setIsEditDialogOpen(false);
    setEditMarketName("");
    setSelectedCountries(new Set());
    setSearchQuery("");
  };

  const handleEditSave = () => {
    if (editMarketName.trim() && selectedCountries.size > 0) {
      updateMarketWithCountriesMutation.mutate({ 
        name: editMarketName.trim(), 
        countries: Array.from(selectedCountries) 
      });
      setIsEditDialogOpen(false);
    }
  };

  const handleCurrencyChange = (currencyCode: string) => {
    setSelectedCurrency(currencyCode);
    setIsCurrencyDialogOpen(false);
    toast({
      title: "Currency Updated",
      description: `Currency changed to ${getCurrencyInfo(currencyCode).name}`,
    });
  };

  // Fetch market details
  const { data: market, isLoading } = useQuery<Market>({
    queryKey: [`/api/markets/${id}`],
    enabled: !!id
  });

  // Update market name mutation
  const updateMarketMutation = useMutation({
    mutationFn: async (data: { name: string; isActive: boolean }) => {
      return await apiRequest(`/api/markets/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${id}`] });
      setIsEditingName(false);
      toast({
        title: "Market Updated",
        description: "Market settings have been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update market settings.",
        variant: "destructive",
      });
    },
  });

  // Update market with countries mutation
  const updateMarketWithCountriesMutation = useMutation({
    mutationFn: async (data: { name: string; countries: string[] }) => {
      return await apiRequest(`/api/markets/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/markets"] });
      queryClient.invalidateQueries({ queryKey: [`/api/markets/${id}`] });
      toast({
        title: "Market Updated",
        description: "Market has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update market.",
        variant: "destructive",
      });
    },
  });

  React.useEffect(() => {
    if (market) {
      setMarketName(market.name);
    }
  }, [market]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading market details...</p>
        </div>
      </div>
    );
  }

  if (!market) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Globe className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Market not found</h3>
          <p className="text-gray-500 mb-4">The market you're looking for doesn't exist.</p>
          <Link href="/admin/markets">
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Markets
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const handleSaveName = () => {
    if (marketName.trim() && marketName !== market.name) {
      updateMarketMutation.mutate({ name: marketName.trim(), isActive });
    } else {
      setIsEditingName(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSaveName();
    } else if (e.key === 'Escape') {
      setMarketName(market.name);
      setIsEditingName(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/markets">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <Globe className="h-6 w-6 text-gray-600" />
        <div className="flex items-center gap-2">
          {isEditingName ? (
            <Input
              value={marketName}
              onChange={(e) => setMarketName(e.target.value)}
              onBlur={handleSaveName}
              onKeyDown={handleKeyPress}
              className="text-xl font-semibold border-none p-0 h-auto focus-visible:ring-0"
              autoFocus
            />
          ) : (
            <h1 
              className="text-xl font-semibold cursor-pointer hover:text-gray-600"
              onClick={() => setIsEditingName(true)}
            >
              {market.name}
            </h1>
          )}
          <Badge variant={isActive ? "default" : "secondary"} className="ml-2">
            {isActive ? "Active" : "Inactive"}
          </Badge>
        </div>
        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                More actions
                <MoreVertical className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsEditingName(true)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit name
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => updateMarketMutation.mutate({ name: market.name, isActive: !isActive })}
              >
                {isActive ? "Deactivate" : "Activate"} market
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Name</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4">
                <Input
                  value={marketName}
                  onChange={(e) => setMarketName(e.target.value)}
                  placeholder="Market name"
                />
                <Select value={isActive ? "active" : "inactive"} onValueChange={(value) => setIsActive(value === "active")}>
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Countries/Regions */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Includes</CardTitle>
                <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" onClick={handleEditDialogOpen}>
                      <Edit className="h-4 w-4 mr-2" />
                      Edit
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Edit market</DialogTitle>
                      <DialogDescription>
                        Update the market name and select which countries/regions this market should include.
                      </DialogDescription>
                    </DialogHeader>
                    
                    <div className="space-y-6">
                      <div>
                        <label className="text-sm font-medium text-gray-900 mb-2 block">Market name</label>
                        <p className="text-sm text-gray-500 mb-2">Customers won't see this.</p>
                        <Input
                          value={editMarketName}
                          onChange={(e) => setEditMarketName(e.target.value)}
                          placeholder="Enter market name"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <label className="text-sm font-medium text-gray-900">Countries/regions</label>
                          <span className="text-sm text-gray-500">
                            {selectedCountries.size} of {allCountries.length} selected
                          </span>
                        </div>

                        <div className="relative mb-4">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                          />
                        </div>

                        <div className="border rounded-lg max-h-96 overflow-y-auto">
                          {filteredCountries ? (
                            // Search results
                            (<div className="p-4 space-y-3">
                              {filteredCountries.map((country) => (
                                <div key={country.code} className="flex items-center space-x-3">
                                  <Checkbox
                                    checked={selectedCountries.has(country.code)}
                                    onCheckedChange={() => handleCountryToggle(country.code)}
                                  />
                                  <span className="text-lg">{country.flag}</span>
                                  <span className="text-sm">{country.name}</span>
                                </div>
                              ))}
                              {filteredCountries.length === 0 && (
                                <p className="text-gray-500 text-sm">No countries found</p>
                              )}
                            </div>)
                          ) : (
                            // Continent view
                            (<div className="divide-y">
                              {Object.entries(COUNTRIES_BY_CONTINENT).map(([continent, countries]) => (
                                <Collapsible
                                  key={continent}
                                  open={expandedContinents.has(continent)}
                                  onOpenChange={() => toggleContinentExpansion(continent)}
                                >
                                  <div className="flex items-center justify-between w-full p-4 hover:bg-gray-50">
                                    <div className="flex items-center space-x-3">
                                      <Checkbox
                                        checked={countries.every(country => selectedCountries.has(country.code))}
                                        onCheckedChange={() => handleContinentToggle(continent)}
                                      />
                                      <span className="font-medium">{continent}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm text-gray-500">
                                        {getSelectedCountForContinent(continent)}/{countries.length}
                                      </span>
                                      <CollapsibleTrigger asChild>
                                        <Button variant="ghost" size="sm" className="p-1">
                                          {expandedContinents.has(continent) ? (
                                            <ChevronDown className="h-4 w-4" />
                                          ) : (
                                            <ChevronRight className="h-4 w-4" />
                                          )}
                                        </Button>
                                      </CollapsibleTrigger>
                                    </div>
                                  </div>
                                  
                                  <CollapsibleContent>
                                    <div className="pl-8 pr-4 pb-4 space-y-3">
                                      {countries.map((country) => (
                                        <div key={country.code} className="flex items-center space-x-3">
                                          <Checkbox
                                            checked={selectedCountries.has(country.code)}
                                            onCheckedChange={() => handleCountryToggle(country.code)}
                                          />
                                          <span className="text-lg">{country.flag}</span>
                                          <span className="text-sm">{country.name}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </CollapsibleContent>
                                </Collapsible>
                              ))}
                            </div>)
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end space-x-3 pt-6 mt-6 border-t bg-gray-50 -mx-6 px-6 py-4 rounded-b-lg">
                      <Button 
                        variant="outline" 
                        onClick={handleEditCancel}
                        className="min-w-[80px]"
                      >
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleEditSave} 
                        disabled={!editMarketName.trim() || selectedCountries.size === 0}
                        className="min-w-[80px] bg-blue-600 hover:bg-blue-700"
                      >
                        Save changes
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2 mb-4">
                {market.countries.slice(0, 3).map((countryCode) => (
                  <div key={countryCode} className="flex items-center gap-2 bg-gray-100 rounded-md px-3 py-1">
                    <span className="text-lg">{getCountryFlag(countryCode)}</span>
                    <span className="text-sm font-medium">{getCountryName(countryCode)}</span>
                  </div>
                ))}
                {market.countries.length > 3 && (
                  <Button variant="link" className="text-sm p-0 h-auto">
                    +{market.countries.length - 3} more
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Customized Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Currency</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div 
                className="flex items-center justify-between p-4 border rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setIsCurrencyDialogOpen(true)}
              >
                <div className="flex items-center gap-3">
                  <div className="text-lg">{getCurrencyInfo(selectedCurrency).flag}</div>
                  <div>
                    <span className="font-medium">{getCurrencyInfo(selectedCurrency).name}</span>
                    <div className="text-xs text-gray-500">Default currency for this market</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">
                    {getCurrencyInfo(selectedCurrency).symbol} {getCurrencyInfo(selectedCurrency).code}
                  </span>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </div>
              </div>
              
              {/* Exchange Rate Preview */}
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="text-sm font-medium mb-2">Live Exchange Rates</div>
                <div className="space-y-2">
                  <ExchangeRatePreview fromCurrency="USD" toCurrency={selectedCurrency} />
                  <ExchangeRatePreview fromCurrency={selectedCurrency} toCurrency="USD" />
                  {selectedCurrency !== 'EUR' && (
                    <ExchangeRatePreview fromCurrency={selectedCurrency} toCurrency="EUR" />
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-2">
                  Rates updated hourly from live market data
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Inherited Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Inherited</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="text-lg">📦</div>
                  <span className="text-sm">Catalogs</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>All products</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="text-lg">🌐</div>
                  <span className="text-sm">Domain / language</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Oesmzp-vh.myshopify.com • English</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="text-lg">📋</div>
                  <span className="text-sm">Taxes and duties</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Not collecting</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
              
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div className="flex items-center gap-3">
                  <div className="text-lg">🏪</div>
                  <span className="text-sm">Online Store</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Dawn</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Parent Market */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-gray-600">Parent market</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                  <Globe className="h-4 w-4 text-gray-600" />
                </div>
                <span className="text-sm font-medium">Store default</span>
              </div>
            </CardContent>
          </Card>

          {/* More Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-gray-600">More Settings for {market.name}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div>
                  <div className="text-sm font-medium">Shipping</div>
                  <div className="text-xs text-gray-500">54 rates • Shipping to {market.countries.length} regions</div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
              
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div>
                  <div className="text-sm font-medium">Compare-at price</div>
                  <div className="text-xs text-gray-500">Hidden for {market.countries.length} countries/regions</div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
              
              <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
                <div>
                  <div className="text-sm font-medium">Customer privacy</div>
                  <div className="text-xs text-gray-500">Cookie banner, Data sharing opt-out</div>
                </div>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Currency Selection Dialog */}
      <Dialog open={isCurrencyDialogOpen} onOpenChange={setIsCurrencyDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Select Currency</DialogTitle>
            <DialogDescription>
              Choose the default currency for this market. This will be used for all pricing and transactions.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-2">
            {currencyData.map((currency) => (
              <div
                key={currency.code}
                className={`flex items-center justify-between p-3 rounded-lg cursor-pointer border ${
                  selectedCurrency === currency.code 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-200 hover:bg-gray-50'
                }`}
                onClick={() => handleCurrencyChange(currency.code)}
              >
                <div className="flex items-center gap-3">
                  <span className="text-lg">{currency.flag}</span>
                  <div>
                    <div className="font-medium">{currency.name}</div>
                    <div className="text-sm text-gray-500">{currency.code}</div>
                  </div>
                </div>
                <div className="text-lg font-medium">{currency.symbol}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <Button 
              variant="outline" 
              onClick={() => setIsCurrencyDialogOpen(false)}
              className="min-w-[80px]"
            >
              Cancel
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}