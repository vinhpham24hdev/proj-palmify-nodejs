import { useState } from "react";
import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Globe } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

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
  Africa: [
    { code: "DZ", name: "Algeria", flag: "🇩🇿", continent: "Africa" },
    { code: "AO", name: "Angola", flag: "🇦🇴", continent: "Africa" },
    { code: "BJ", name: "Benin", flag: "🇧🇯", continent: "Africa" },
    { code: "BW", name: "Botswana", flag: "🇧🇼", continent: "Africa" },
    { code: "BF", name: "Burkina Faso", flag: "🇧🇫", continent: "Africa" },
    { code: "BI", name: "Burundi", flag: "🇧🇮", continent: "Africa" },
    { code: "CM", name: "Cameroon", flag: "🇨🇲", continent: "Africa" },
    { code: "CV", name: "Cape Verde", flag: "🇨🇻", continent: "Africa" },
    { code: "CF", name: "Central African Republic", flag: "🇨🇫", continent: "Africa" },
    { code: "TD", name: "Chad", flag: "🇹🇩", continent: "Africa" },
    { code: "KM", name: "Comoros", flag: "🇰🇲", continent: "Africa" },
    { code: "CG", name: "Congo", flag: "🇨🇬", continent: "Africa" },
    { code: "CD", name: "Congo (Democratic Republic)", flag: "🇨🇩", continent: "Africa" },
    { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮", continent: "Africa" },
    { code: "DJ", name: "Djibouti", flag: "🇩🇯", continent: "Africa" },
    { code: "EG", name: "Egypt", flag: "🇪🇬", continent: "Africa" },
    { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶", continent: "Africa" },
    { code: "ER", name: "Eritrea", flag: "🇪🇷", continent: "Africa" },
    { code: "ET", name: "Ethiopia", flag: "🇪🇹", continent: "Africa" },
    { code: "GA", name: "Gabon", flag: "🇬🇦", continent: "Africa" },
    { code: "GM", name: "Gambia", flag: "🇬🇲", continent: "Africa" },
    { code: "GH", name: "Ghana", flag: "🇬🇭", continent: "Africa" },
    { code: "GN", name: "Guinea", flag: "🇬🇳", continent: "Africa" },
    { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼", continent: "Africa" },
    { code: "KE", name: "Kenya", flag: "🇰🇪", continent: "Africa" },
    { code: "LS", name: "Lesotho", flag: "🇱🇸", continent: "Africa" },
    { code: "LR", name: "Liberia", flag: "🇱🇷", continent: "Africa" },
    { code: "LY", name: "Libya", flag: "🇱🇾", continent: "Africa" },
    { code: "MG", name: "Madagascar", flag: "🇲🇬", continent: "Africa" },
    { code: "MW", name: "Malawi", flag: "🇲🇼", continent: "Africa" },
    { code: "ML", name: "Mali", flag: "🇲🇱", continent: "Africa" },
    { code: "MR", name: "Mauritania", flag: "🇲🇷", continent: "Africa" },
    { code: "MU", name: "Mauritius", flag: "🇲🇺", continent: "Africa" },
    { code: "MA", name: "Morocco", flag: "🇲🇦", continent: "Africa" },
    { code: "MZ", name: "Mozambique", flag: "🇲🇿", continent: "Africa" },
    { code: "NA", name: "Namibia", flag: "🇳🇦", continent: "Africa" },
    { code: "NE", name: "Niger", flag: "🇳🇪", continent: "Africa" },
    { code: "NG", name: "Nigeria", flag: "🇳🇬", continent: "Africa" },
    { code: "RW", name: "Rwanda", flag: "🇷🇼", continent: "Africa" },
    { code: "ST", name: "São Tomé and Príncipe", flag: "🇸🇹", continent: "Africa" },
    { code: "SN", name: "Senegal", flag: "🇸🇳", continent: "Africa" },
    { code: "SC", name: "Seychelles", flag: "🇸🇨", continent: "Africa" },
    { code: "SL", name: "Sierra Leone", flag: "🇸🇱", continent: "Africa" },
    { code: "SO", name: "Somalia", flag: "🇸🇴", continent: "Africa" },
    { code: "ZA", name: "South Africa", flag: "🇿🇦", continent: "Africa" },
    { code: "SS", name: "South Sudan", flag: "🇸🇸", continent: "Africa" },
    { code: "SD", name: "Sudan", flag: "🇸🇩", continent: "Africa" },
    { code: "SZ", name: "Eswatini", flag: "🇸🇿", continent: "Africa" },
    { code: "TZ", name: "Tanzania", flag: "🇹🇿", continent: "Africa" },
    { code: "TG", name: "Togo", flag: "🇹🇬", continent: "Africa" },
    { code: "TN", name: "Tunisia", flag: "🇹🇳", continent: "Africa" },
    { code: "UG", name: "Uganda", flag: "🇺🇬", continent: "Africa" },
    { code: "ZM", name: "Zambia", flag: "🇿🇲", continent: "Africa" },
    { code: "ZW", name: "Zimbabwe", flag: "🇿🇼", continent: "Africa" }
  ],
  Asia: [
    { code: "AF", name: "Afghanistan", flag: "🇦🇫", continent: "Asia" },
    { code: "AM", name: "Armenia", flag: "🇦🇲", continent: "Asia" },
    { code: "AZ", name: "Azerbaijan", flag: "🇦🇿", continent: "Asia" },
    { code: "BH", name: "Bahrain", flag: "🇧🇭", continent: "Asia" },
    { code: "BD", name: "Bangladesh", flag: "🇧🇩", continent: "Asia" },
    { code: "BT", name: "Bhutan", flag: "🇧🇹", continent: "Asia" },
    { code: "BN", name: "Brunei", flag: "🇧🇳", continent: "Asia" },
    { code: "KH", name: "Cambodia", flag: "🇰🇭", continent: "Asia" },
    { code: "CN", name: "China", flag: "🇨🇳", continent: "Asia" },
    { code: "CY", name: "Cyprus", flag: "🇨🇾", continent: "Asia" },
    { code: "GE", name: "Georgia", flag: "🇬🇪", continent: "Asia" },
    { code: "HK", name: "Hong Kong SAR", flag: "🇭🇰", continent: "Asia" },
    { code: "IN", name: "India", flag: "🇮🇳", continent: "Asia" },
    { code: "ID", name: "Indonesia", flag: "🇮🇩", continent: "Asia" },
    { code: "IR", name: "Iran", flag: "🇮🇷", continent: "Asia" },
    { code: "IQ", name: "Iraq", flag: "🇮🇶", continent: "Asia" },
    { code: "IL", name: "Israel", flag: "🇮🇱", continent: "Asia" },
    { code: "JP", name: "Japan", flag: "🇯🇵", continent: "Asia" },
    { code: "JO", name: "Jordan", flag: "🇯🇴", continent: "Asia" },
    { code: "KZ", name: "Kazakhstan", flag: "🇰🇿", continent: "Asia" },
    { code: "KW", name: "Kuwait", flag: "🇰🇼", continent: "Asia" },
    { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬", continent: "Asia" },
    { code: "LA", name: "Laos", flag: "🇱🇦", continent: "Asia" },
    { code: "LB", name: "Lebanon", flag: "🇱🇧", continent: "Asia" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾", continent: "Asia" },
    { code: "MV", name: "Maldives", flag: "🇲🇻", continent: "Asia" },
    { code: "MN", name: "Mongolia", flag: "🇲🇳", continent: "Asia" },
    { code: "MM", name: "Myanmar", flag: "🇲🇲", continent: "Asia" },
    { code: "NP", name: "Nepal", flag: "🇳🇵", continent: "Asia" },
    { code: "KP", name: "North Korea", flag: "🇰🇵", continent: "Asia" },
    { code: "OM", name: "Oman", flag: "🇴🇲", continent: "Asia" },
    { code: "PK", name: "Pakistan", flag: "🇵🇰", continent: "Asia" },
    { code: "PS", name: "Palestine", flag: "🇵🇸", continent: "Asia" },
    { code: "PH", name: "Philippines", flag: "🇵🇭", continent: "Asia" },
    { code: "QA", name: "Qatar", flag: "🇶🇦", continent: "Asia" },
    { code: "SA", name: "Saudi Arabia", flag: "🇸🇦", continent: "Asia" },
    { code: "SG", name: "Singapore", flag: "🇸🇬", continent: "Asia" },
    { code: "KR", name: "South Korea", flag: "🇰🇷", continent: "Asia" },
    { code: "LK", name: "Sri Lanka", flag: "🇱🇰", continent: "Asia" },
    { code: "MO", name: "Macau SAR", flag: "🇲🇴", continent: "Asia" },
    { code: "SY", name: "Syria", flag: "🇸🇾", continent: "Asia" },
    { code: "TW", name: "Taiwan", flag: "🇹🇼", continent: "Asia" },
    { code: "TJ", name: "Tajikistan", flag: "🇹🇯", continent: "Asia" },
    { code: "TH", name: "Thailand", flag: "🇹🇭", continent: "Asia" },
    { code: "TL", name: "Timor-Leste", flag: "🇹🇱", continent: "Asia" },
    { code: "TR", name: "Turkey", flag: "🇹🇷", continent: "Asia" },
    { code: "TM", name: "Turkmenistan", flag: "🇹🇲", continent: "Asia" },
    { code: "AE", name: "United Arab Emirates", flag: "🇦🇪", continent: "Asia" },
    { code: "UZ", name: "Uzbekistan", flag: "🇺🇿", continent: "Asia" },
    { code: "VN", name: "Vietnam", flag: "🇻🇳", continent: "Asia" },
    { code: "YE", name: "Yemen", flag: "🇾🇪", continent: "Asia" }
  ],
  Europe: [
    { code: "AL", name: "Albania", flag: "🇦🇱", continent: "Europe" },
    { code: "AD", name: "Andorra", flag: "🇦🇩", continent: "Europe" },
    { code: "AT", name: "Austria", flag: "🇦🇹", continent: "Europe" },
    { code: "BY", name: "Belarus", flag: "🇧🇾", continent: "Europe" },
    { code: "BE", name: "Belgium", flag: "🇧🇪", continent: "Europe" },
    { code: "BA", name: "Bosnia and Herzegovina", flag: "🇧🇦", continent: "Europe" },
    { code: "BG", name: "Bulgaria", flag: "🇧🇬", continent: "Europe" },
    { code: "HR", name: "Croatia", flag: "🇭🇷", continent: "Europe" },
    { code: "CZ", name: "Czech Republic", flag: "🇨🇿", continent: "Europe" },
    { code: "DK", name: "Denmark", flag: "🇩🇰", continent: "Europe" },
    { code: "EE", name: "Estonia", flag: "🇪🇪", continent: "Europe" },
    { code: "FI", name: "Finland", flag: "🇫🇮", continent: "Europe" },
    { code: "FR", name: "France", flag: "🇫🇷", continent: "Europe" },
    { code: "DE", name: "Germany", flag: "🇩🇪", continent: "Europe" },
    { code: "GR", name: "Greece", flag: "🇬🇷", continent: "Europe" },
    { code: "HU", name: "Hungary", flag: "🇭🇺", continent: "Europe" },
    { code: "IS", name: "Iceland", flag: "🇮🇸", continent: "Europe" },
    { code: "IE", name: "Ireland", flag: "🇮🇪", continent: "Europe" },
    { code: "IT", name: "Italy", flag: "🇮🇹", continent: "Europe" },
    { code: "XK", name: "Kosovo", flag: "🇽🇰", continent: "Europe" },
    { code: "LV", name: "Latvia", flag: "🇱🇻", continent: "Europe" },
    { code: "LI", name: "Liechtenstein", flag: "🇱🇮", continent: "Europe" },
    { code: "LT", name: "Lithuania", flag: "🇱🇹", continent: "Europe" },
    { code: "LU", name: "Luxembourg", flag: "🇱🇺", continent: "Europe" },
    { code: "MT", name: "Malta", flag: "🇲🇹", continent: "Europe" },
    { code: "MD", name: "Moldova", flag: "🇲🇩", continent: "Europe" },
    { code: "MC", name: "Monaco", flag: "🇲🇨", continent: "Europe" },
    { code: "ME", name: "Montenegro", flag: "🇲🇪", continent: "Europe" },
    { code: "NL", name: "Netherlands", flag: "🇳🇱", continent: "Europe" },
    { code: "MK", name: "North Macedonia", flag: "🇲🇰", continent: "Europe" },
    { code: "NO", name: "Norway", flag: "🇳🇴", continent: "Europe" },
    { code: "PL", name: "Poland", flag: "🇵🇱", continent: "Europe" },
    { code: "PT", name: "Portugal", flag: "🇵🇹", continent: "Europe" },
    { code: "RO", name: "Romania", flag: "🇷🇴", continent: "Europe" },
    { code: "RU", name: "Russia", flag: "🇷🇺", continent: "Europe" },
    { code: "SM", name: "San Marino", flag: "🇸🇲", continent: "Europe" },
    { code: "RS", name: "Serbia", flag: "🇷🇸", continent: "Europe" },
    { code: "SK", name: "Slovakia", flag: "🇸🇰", continent: "Europe" },
    { code: "SI", name: "Slovenia", flag: "🇸🇮", continent: "Europe" },
    { code: "ES", name: "Spain", flag: "🇪🇸", continent: "Europe" },
    { code: "SE", name: "Sweden", flag: "🇸🇪", continent: "Europe" },
    { code: "CH", name: "Switzerland", flag: "🇨🇭", continent: "Europe" },
    { code: "UA", name: "Ukraine", flag: "🇺🇦", continent: "Europe" },
    { code: "GB", name: "United Kingdom", flag: "🇬🇧", continent: "Europe" },
    { code: "VA", name: "Vatican City", flag: "🇻🇦", continent: "Europe" }
  ],
  "North America": [
    { code: "AG", name: "Antigua and Barbuda", flag: "🇦🇬", continent: "North America" },
    { code: "BS", name: "Bahamas", flag: "🇧🇸", continent: "North America" },
    { code: "BB", name: "Barbados", flag: "🇧🇧", continent: "North America" },
    { code: "BZ", name: "Belize", flag: "🇧🇿", continent: "North America" },
    { code: "CA", name: "Canada", flag: "🇨🇦", continent: "North America" },
    { code: "CR", name: "Costa Rica", flag: "🇨🇷", continent: "North America" },
    { code: "CU", name: "Cuba", flag: "🇨🇺", continent: "North America" },
    { code: "DM", name: "Dominica", flag: "🇩🇲", continent: "North America" },
    { code: "DO", name: "Dominican Republic", flag: "🇩🇴", continent: "North America" },
    { code: "SV", name: "El Salvador", flag: "🇸🇻", continent: "North America" },
    { code: "GD", name: "Grenada", flag: "🇬🇩", continent: "North America" },
    { code: "GT", name: "Guatemala", flag: "🇬🇹", continent: "North America" },
    { code: "HT", name: "Haiti", flag: "🇭🇹", continent: "North America" },
    { code: "HN", name: "Honduras", flag: "🇭🇳", continent: "North America" },
    { code: "JM", name: "Jamaica", flag: "🇯🇲", continent: "North America" },
    { code: "MX", name: "Mexico", flag: "🇲🇽", continent: "North America" },
    { code: "NI", name: "Nicaragua", flag: "🇳🇮", continent: "North America" },
    { code: "PA", name: "Panama", flag: "🇵🇦", continent: "North America" },
    { code: "KN", name: "Saint Kitts and Nevis", flag: "🇰🇳", continent: "North America" },
    { code: "LC", name: "Saint Lucia", flag: "🇱🇨", continent: "North America" },
    { code: "VC", name: "Saint Vincent and the Grenadines", flag: "🇻🇨", continent: "North America" },
    { code: "TT", name: "Trinidad and Tobago", flag: "🇹🇹", continent: "North America" },
    { code: "US", name: "United States", flag: "🇺🇸", continent: "North America" }
  ],
  "South America": [
    { code: "AR", name: "Argentina", flag: "🇦🇷", continent: "South America" },
    { code: "BO", name: "Bolivia", flag: "🇧🇴", continent: "South America" },
    { code: "BR", name: "Brazil", flag: "🇧🇷", continent: "South America" },
    { code: "CL", name: "Chile", flag: "🇨🇱", continent: "South America" },
    { code: "CO", name: "Colombia", flag: "🇨🇴", continent: "South America" },
    { code: "EC", name: "Ecuador", flag: "🇪🇨", continent: "South America" },
    { code: "GY", name: "Guyana", flag: "🇬🇾", continent: "South America" },
    { code: "PY", name: "Paraguay", flag: "🇵🇾", continent: "South America" },
    { code: "PE", name: "Peru", flag: "🇵🇪", continent: "South America" },
    { code: "SR", name: "Suriname", flag: "🇸🇷", continent: "South America" },
    { code: "UY", name: "Uruguay", flag: "🇺🇾", continent: "South America" },
    { code: "VE", name: "Venezuela", flag: "🇻🇪", continent: "South America" }
  ],
  Oceania: [
    { code: "AU", name: "Australia", flag: "🇦🇺", continent: "Oceania" },
    { code: "FJ", name: "Fiji", flag: "🇫🇯", continent: "Oceania" },
    { code: "KI", name: "Kiribati", flag: "🇰🇮", continent: "Oceania" },
    { code: "MH", name: "Marshall Islands", flag: "🇲🇭", continent: "Oceania" },
    { code: "FM", name: "Micronesia", flag: "🇫🇲", continent: "Oceania" },
    { code: "NR", name: "Nauru", flag: "🇳🇷", continent: "Oceania" },
    { code: "NZ", name: "New Zealand", flag: "🇳🇿", continent: "Oceania" },
    { code: "PW", name: "Palau", flag: "🇵🇼", continent: "Oceania" },
    { code: "PG", name: "Papua New Guinea", flag: "🇵🇬", continent: "Oceania" },
    { code: "WS", name: "Samoa", flag: "🇼🇸", continent: "Oceania" },
    { code: "SB", name: "Solomon Islands", flag: "🇸🇧", continent: "Oceania" },
    { code: "TO", name: "Tonga", flag: "🇹🇴", continent: "Oceania" },
    { code: "TV", name: "Tuvalu", flag: "🇹🇻", continent: "Oceania" },
    { code: "VU", name: "Vanuatu", flag: "🇻🇺", continent: "Oceania" }
  ]
};

interface MarketDialogProps {
  market?: Market;
  isOpen: boolean;
  onClose: () => void;
  onSave: (marketData: { name: string; countries: string[] }) => void;
}

function MarketDialog({ market, isOpen, onClose, onSave }: MarketDialogProps) {
  const [marketName, setMarketName] = useState("");
  const [selectedCountries, setSelectedCountries] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedContinents, setExpandedContinents] = useState<Set<string>>(
    new Set(Object.keys(COUNTRIES_BY_CONTINENT))
  );

  // Reset form when dialog opens/closes or market changes
  React.useEffect(() => {
    if (isOpen) {
      if (market) {
        // Editing existing market - populate with current data
        setMarketName(market.name);
        setSelectedCountries(new Set(market.countries || []));
      } else {
        // Creating new market - reset form
        setMarketName("");
        setSelectedCountries(new Set());
      }
      setSearchQuery("");
    }
  }, [isOpen, market]);

  const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
  const filteredCountries = searchQuery
    ? allCountries.filter(country =>
        country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        country.code.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : null;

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
    const allSelected = continentCountries.every(country => selectedCountries.has(country.code));
    
    const newSelected = new Set(selectedCountries);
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

  const handleSave = () => {
    if (!marketName.trim()) return;
    onSave({
      name: marketName.trim(),
      countries: Array.from(selectedCountries)
    });
    onClose();
  };

  const handleCancel = () => {
    setMarketName(market?.name || "");
    setSelectedCountries(new Set(market?.countries || []));
    setSearchQuery("");
    onClose();
  };

  const getSelectedCountForContinent = (continent: string) => {
    const continentCountries = COUNTRIES_BY_CONTINENT[continent];
    return continentCountries.filter(country => selectedCountries.has(country.code)).length;
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{market ? "Edit market" : "Create market"}</DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto space-y-6">
          <div>
            <label className="text-sm font-medium text-gray-900">Market name</label>
            <p className="text-sm text-gray-500 mb-2">Customers won't see this.</p>
            <Input
              value={marketName}
              onChange={(e) => setMarketName(e.target.value)}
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
                <div className="p-4 space-y-3">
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
                </div>
              ) : (
                // Continent view
                <div className="divide-y">
                  {Object.entries(COUNTRIES_BY_CONTINENT).map(([continent, countries]) => (
                    <Collapsible
                      key={continent}
                      open={expandedContinents.has(continent)}
                      onOpenChange={() => toggleContinentExpansion(continent)}
                    >
                      <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-gray-50">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={countries.every(country => selectedCountries.has(country.code))}
                            onCheckedChange={() => handleContinentToggle(continent)}
                            onClick={(e) => e.stopPropagation()}
                          />
                          <span className="font-medium">{continent}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm text-gray-500">
                            {getSelectedCountForContinent(continent)}/{countries.length}
                          </span>
                          {expandedContinents.has(continent) ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </div>
                      </CollapsibleTrigger>
                      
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
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!marketName.trim()}>
            Save
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MarketsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingMarket, setEditingMarket] = useState<Market | undefined>();
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState("");

  const { data: markets = [], isLoading } = useQuery({
    queryKey: ['/api/markets'],
  });

  // Filter markets based on search term
  const filteredMarkets = markets.filter((market: Market) =>
    market.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getCountryNames(market.countries).some(country =>
      country.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  // Calculate pagination
  const totalPages = Math.ceil(filteredMarkets.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedMarkets = filteredMarkets.slice(startIndex, endIndex);

  // Reset to first page when search term changes
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  // Handle page size change
  const handlePageSizeChange = (value: string) => {
    setPageSize(parseInt(value));
    setCurrentPage(1);
  };

  const createMarketMutation = useMutation({
    mutationFn: (marketData: { name: string; countries: string[] }) =>
      apiRequest('/api/markets', 'POST', marketData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/markets'] });
      toast({
        title: "Success",
        description: "Market created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create market",
        variant: "destructive",
      });
    },
  });

  const updateMarketMutation = useMutation({
    mutationFn: ({ id, ...marketData }: { id: number; name: string; countries: string[] }) =>
      apiRequest(`/api/markets/${id}`, 'PUT', marketData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/markets'] });
      toast({
        title: "Success",
        description: "Market updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update market",
        variant: "destructive",
      });
    },
  });

  const deleteMarketMutation = useMutation({
    mutationFn: (id: number) =>
      apiRequest(`/api/markets/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/markets'] });
      toast({
        title: "Success",
        description: "Market deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete market",
        variant: "destructive",
      });
    },
  });

  const handleCreateMarket = () => {
    setEditingMarket(undefined);
    setIsDialogOpen(true);
  };

  const handleEditMarket = (market: Market) => {
    setEditingMarket(market);
    setIsDialogOpen(true);
  };

  const handleSaveMarket = (marketData: { name: string; countries: string[] }) => {
    if (editingMarket) {
      updateMarketMutation.mutate({ id: editingMarket.id, ...marketData });
    } else {
      createMarketMutation.mutate(marketData);
    }
  };

  const handleDeleteMarket = (id: number) => {
    if (confirm("Are you sure you want to delete this market?")) {
      deleteMarketMutation.mutate(id);
    }
  };

  const getCountryNames = (countryCodes: string[]) => {
    const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
    return countryCodes
      .map(code => allCountries.find(country => country.code === code))
      .filter(Boolean)
      .map(country => country!.name);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Markets</h1>
          <p className="text-gray-600">Manage shipping countries and regions for your markets</p>
        </div>
        <Button onClick={handleCreateMarket}>
          <Plus className="h-4 w-4 mr-2" />
          Create market
        </Button>
      </div>

      {/* Search and filters */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search markets or countries..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10 w-80"
            />
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-600">Show:</span>
          <Select value={pageSize.toString()} onValueChange={handlePageSizeChange}>
            <SelectTrigger className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="5">5</SelectItem>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
            </SelectContent>
          </Select>
          <span className="text-sm text-gray-600">per page</span>
        </div>
      </div>

      {filteredMarkets.length === 0 ? (
        searchTerm ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Search className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No markets found</h3>
              <p className="text-gray-500 text-center mb-4">
                No markets match your search "{searchTerm}". Try adjusting your search terms.
              </p>
              <Button variant="outline" onClick={() => setSearchTerm("")}>
                Clear search
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Globe className="h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No markets created</h3>
              <p className="text-gray-500 text-center mb-4">
                Create your first market to define which countries and regions you sell to.
              </p>
              <Button onClick={handleCreateMarket}>
                <Plus className="h-4 w-4 mr-2" />
                Create market
              </Button>
            </CardContent>
          </Card>
        )
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Market Name</TableHead>
                <TableHead>Countries/Regions</TableHead>
                <TableHead>Total Countries</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedMarkets.map((market: Market) => (
                <TableRow key={market.id}>
                  <TableCell className="font-medium">
                    <Link href={`/admin/markets/${market.id}`}>
                      <span className="text-blue-600 hover:text-blue-800 cursor-pointer hover:underline">
                        {market.name}
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1 max-w-md">
                      {getCountryNames(market.countries).slice(0, 5).map((countryName, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {countryName}
                        </Badge>
                      ))}
                      {market.countries.length > 5 && (
                        <Badge variant="outline" className="text-xs">
                          +{market.countries.length - 5} more
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {market.countries.length} countries
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex space-x-2 justify-end">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleEditMarket(market)}
                      >
                        Edit
                      </Button>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => handleDeleteMarket(market.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-6 py-4 border-t">
              <div className="text-sm text-gray-600">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredMarkets.length)} of {filteredMarkets.length} markets
              </div>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNumber;
                    if (totalPages <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNumber}
                        variant={currentPage === pageNumber ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(pageNumber)}
                        className="w-8 h-8 p-0"
                      >
                        {pageNumber}
                      </Button>
                    );
                  })}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <MarketDialog
        market={editingMarket}
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        onSave={handleSaveMarket}
      />
    </div>
  );
}

export default MarketsPage;