import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { ArrowLeft, Globe, Edit, Plus, ChevronRight, MoreVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface Market {
  id: number;
  name: string;
  countries: string[];
  createdAt: string;
}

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

const getCountryName = (code: string) => {
  const country = countryData.find(c => c.code === code);
  return country ? country.name : code;
};

const getCountryFlag = (code: string) => {
  const country = countryData.find(c => c.code === code);
  return country ? country.flag : "🌍";
};

export default function MarketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [marketName, setMarketName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isEditingName, setIsEditingName] = useState(false);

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
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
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
              <CardTitle>Customized</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="text-lg">💲</div>
                  <span className="font-medium">Currency</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">Use local currencies</span>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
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
    </div>
  );
}