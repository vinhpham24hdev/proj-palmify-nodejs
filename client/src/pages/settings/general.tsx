import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { InfoIcon, X, Search, Plus } from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface StoreSettings {
  addressLine1: string;
  addressLine2: string;
  city: string;
  countryState: string;
  postcode: string;
  sellingLocation: string;
  sellingCountries: string[];
  shippingLocation: string;
  shippingCountries: string[];
  currency: string;
  currencyPosition: string;
  thousandSeparator: string;
  decimalSeparator: string;
  numberOfDecimals: number;
}

const countries = [
  "Hong Kong",
  "United States", 
  "United Kingdom",
  "Australia",
  "Canada",
  "Singapore",
  "Japan",
  "Germany",
  "France",
  "Netherlands",
  "South Korea",
  "Taiwan",
  "Thailand",
  "Malaysia",
  "Philippines",
  "Indonesia",
  "Vietnam",
  "India",
  "China"
];

const currencies = [
  { code: "HKD", name: "Hong Kong dollar ($)", symbol: "$" },
  { code: "USD", name: "United States dollar ($)", symbol: "$" },
  { code: "GBP", name: "British pound (£)", symbol: "£" },
  { code: "EUR", name: "Euro (€)", symbol: "€" },
  { code: "AUD", name: "Australian dollar (A$)", symbol: "A$" },
  { code: "CAD", name: "Canadian dollar (C$)", symbol: "C$" },
  { code: "SGD", name: "Singapore dollar (S$)", symbol: "S$" },
  { code: "JPY", name: "Japanese yen (¥)", symbol: "¥" },
];

const hongKongStates = [
  "Hong Kong — Central and Western",
  "Hong Kong — Eastern", 
  "Hong Kong — Islands",
  "Hong Kong — Kowloon",
  "Hong Kong — Kwai Tsing",
  "Hong Kong — Kwun Tong",
  "Hong Kong — North",
  "Hong Kong — Sai Kung",
  "Hong Kong — Sha Tin",
  "Hong Kong — Sham Shui Po",
  "Hong Kong — Southern",
  "Hong Kong — Tai Po",
  "Hong Kong — Tsuen Wan",
  "Hong Kong — Tuen Mun",
  "Hong Kong — Wan Chai",
  "Hong Kong — Wong Tai Sin",
  "Hong Kong — Yau Tsim Mong",
  "Hong Kong — Yuen Long"
];

export default function GeneralSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [settings, setSettings] = useState<StoreSettings>({
    addressLine1: "九龍九龍灣宏開道",
    addressLine2: "13號9樓01室",
    city: "Hong Kong",
    countryState: "Hong Kong — Kowloon",
    postcode: "0000000",
    sellingLocation: "specific",
    sellingCountries: ["Hong Kong"],
    shippingLocation: "specific", 
    shippingCountries: ["Hong Kong"],
    currency: "HKD",
    currencyPosition: "left",
    thousandSeparator: ",",
    decimalSeparator: ".",
    numberOfDecimals: 0
  });

  const [isSaving, setIsSaving] = useState(false);
  const [openSellingCountries, setOpenSellingCountries] = useState(false);
  const [openShippingCountries, setOpenShippingCountries] = useState(false);

  const updateSetting = (key: keyof StoreSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const addCountry = (type: 'selling' | 'shipping', country: string) => {
    const key = type === 'selling' ? 'sellingCountries' : 'shippingCountries';
    const current = settings[key];
    if (!current.includes(country)) {
      updateSetting(key, [...current, country]);
    }
  };

  const removeCountry = (type: 'selling' | 'shipping', country: string) => {
    const key = type === 'selling' ? 'sellingCountries' : 'shippingCountries';
    const current = settings[key];
    updateSetting(key, current.filter(c => c !== country));
  };

  const selectAllCountries = (type: 'selling' | 'shipping') => {
    const key = type === 'selling' ? 'sellingCountries' : 'shippingCountries';
    updateSetting(key, [...countries]);
  };

  const selectNoCountries = (type: 'selling' | 'shipping') => {
    const key = type === 'selling' ? 'sellingCountries' : 'shippingCountries';
    updateSetting(key, []);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // In a real implementation, this would save to the backend
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: "Settings saved",
        description: "Your store settings have been updated successfully.",
      });
    } catch (error) {
      toast({
        title: "Save failed",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">General Settings</h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Manage your store location and currency settings
        </p>
      </div>

      {/* Store Address */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Store Address</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            This is where your business is located. Tax rates and shipping rates will use this address.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="addressLine1">Address line 1</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="addressLine1"
              value={settings.addressLine1}
              onChange={(e) => updateSetting("addressLine1", e.target.value)}
              placeholder="Enter address line 1"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="addressLine2">Address line 2</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="addressLine2"
              value={settings.addressLine2}
              onChange={(e) => updateSetting("addressLine2", e.target.value)}
              placeholder="Enter address line 2"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="city">City</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="city"
              value={settings.city}
              onChange={(e) => updateSetting("city", e.target.value)}
              placeholder="Enter city"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="countryState">Country / State</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Select value={settings.countryState} onValueChange={(value) => updateSetting("countryState", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Select country / state" />
              </SelectTrigger>
              <SelectContent>
                {hongKongStates.map((state) => (
                  <SelectItem key={state} value={state}>{state}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="postcode">Postcode / ZIP</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="postcode"
              value={settings.postcode}
              onChange={(e) => updateSetting("postcode", e.target.value)}
              placeholder="Enter postcode"
            />
          </div>
        </CardContent>
      </Card>

      {/* General Options */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">General options</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Selling location(s)</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Select value={settings.sellingLocation} onValueChange={(value) => updateSetting("sellingLocation", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Sell to all countries</SelectItem>
                <SelectItem value="specific">Sell to specific countries</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.sellingLocation === "specific" && (
            <div className="space-y-2">
              <Label>Sell to specific countries</Label>
              <div className="min-h-[60px] p-3 border rounded-md">
                <div className="flex flex-wrap gap-2 mb-2">
                  {settings.sellingCountries.map((country) => (
                    <Badge key={country} variant="secondary" className="flex items-center gap-1">
                      {country}
                      <button onClick={() => removeCountry('selling', country)}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Popover open={openSellingCountries} onOpenChange={setOpenSellingCountries}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex items-center gap-1">
                      <Plus className="h-3 w-3" />
                      Add country
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search countries..." />
                      <CommandList>
                        <CommandEmpty>No country found.</CommandEmpty>
                        <CommandGroup>
                          {countries
                            .filter(country => !settings.sellingCountries.includes(country))
                            .map((country) => (
                            <CommandItem
                              key={country}
                              onSelect={() => {
                                addCountry('selling', country);
                                setOpenSellingCountries(false);
                              }}
                            >
                              {country}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Button variant="outline" size="sm" onClick={() => selectAllCountries('selling')}>
                  Select all
                </Button>
                <Button variant="outline" size="sm" onClick={() => selectNoCountries('selling')}>
                  Select none
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Shipping location(s)</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Select value={settings.shippingLocation} onValueChange={(value) => updateSetting("shippingLocation", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="selling">Ship to all countries you sell to</SelectItem>
                <SelectItem value="specific">Ship to specific countries only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.shippingLocation === "specific" && (
            <div className="space-y-2">
              <Label>Ship to specific countries</Label>
              <div className="min-h-[60px] p-3 border rounded-md">
                <div className="flex flex-wrap gap-2 mb-2">
                  {settings.shippingCountries.map((country) => (
                    <Badge key={country} variant="secondary" className="flex items-center gap-1">
                      {country}
                      <button onClick={() => removeCountry('shipping', country)}>
                        <X className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 flex-wrap">
                <Popover open={openShippingCountries} onOpenChange={setOpenShippingCountries}>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="flex items-center gap-1">
                      <Plus className="h-3 w-3" />
                      Add country
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[300px] p-0" align="start">
                    <Command>
                      <CommandInput placeholder="Search countries..." />
                      <CommandList>
                        <CommandEmpty>No country found.</CommandEmpty>
                        <CommandGroup>
                          {countries
                            .filter(country => !settings.shippingCountries.includes(country))
                            .map((country) => (
                            <CommandItem
                              key={country}
                              onSelect={() => {
                                addCountry('shipping', country);
                                setOpenShippingCountries(false);
                              }}
                            >
                              {country}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                <Button variant="outline" size="sm" onClick={() => selectAllCountries('shipping')}>
                  Select all
                </Button>
                <Button variant="outline" size="sm" onClick={() => selectNoCountries('shipping')}>
                  Select none
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Currency Options */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Currency options</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            The following options affect how prices are displayed on the frontend.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Currency</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Select value={settings.currency} onValueChange={(value) => updateSetting("currency", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {currencies.map((currency) => (
                  <SelectItem key={currency.code} value={currency.code}>
                    {currency.name} — {currency.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label>Currency position</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Select value={settings.currencyPosition} onValueChange={(value) => updateSetting("currencyPosition", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="left">Left</SelectItem>
                <SelectItem value="right">Right</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="thousandSeparator">Thousand separator</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="thousandSeparator"
              value={settings.thousandSeparator}
              onChange={(e) => updateSetting("thousandSeparator", e.target.value)}
              className="w-20"
              maxLength={1}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="decimalSeparator">Decimal separator</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="decimalSeparator"
              value={settings.decimalSeparator}
              onChange={(e) => updateSetting("decimalSeparator", e.target.value)}
              className="w-20"
              maxLength={1}
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="numberOfDecimals">Number of decimals</Label>
              <InfoIcon className="h-4 w-4 text-gray-400" />
            </div>
            <Input
              id="numberOfDecimals"
              type="number"
              min="0"
              max="10"
              value={settings.numberOfDecimals}
              onChange={(e) => updateSetting("numberOfDecimals", parseInt(e.target.value))}
              className="w-20"
            />
          </div>

          <Button onClick={handleSave} disabled={isSaving} className="bg-blue-600 hover:bg-blue-700">
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}