import { useState } from "react";
import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Globe, Package, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Market {
  id: number;
  name: string;
  countries: string[];
  createdAt: string;
  updatedAt: string;
}

// Country data with flags for display
const COUNTRIES_BY_CONTINENT = {
  "Asia": [
    { code: "HK", name: "Hong Kong SAR", flag: "🇭🇰", continent: "Asia" },
    { code: "MO", name: "Macau SAR", flag: "🇲🇴", continent: "Asia" },
    { code: "CN", name: "China", flag: "🇨🇳", continent: "Asia" },
    { code: "JP", name: "Japan", flag: "🇯🇵", continent: "Asia" },
    { code: "KR", name: "South Korea", flag: "🇰🇷", continent: "Asia" },
    { code: "SG", name: "Singapore", flag: "🇸🇬", continent: "Asia" },
    { code: "TH", name: "Thailand", flag: "🇹🇭", continent: "Asia" },
    { code: "MY", name: "Malaysia", flag: "🇲🇾", continent: "Asia" },
    { code: "PH", name: "Philippines", flag: "🇵🇭", continent: "Asia" },
    { code: "VN", name: "Vietnam", flag: "🇻🇳", continent: "Asia" },
    { code: "ID", name: "Indonesia", flag: "🇮🇩", continent: "Asia" },
    { code: "IN", name: "India", flag: "🇮🇳", continent: "Asia" },
    { code: "TW", name: "Taiwan", flag: "🇹🇼", continent: "Asia" }
  ],
  "Europe": [
    { code: "GB", name: "United Kingdom", flag: "🇬🇧", continent: "Europe" },
    { code: "DE", name: "Germany", flag: "🇩🇪", continent: "Europe" },
    { code: "FR", name: "France", flag: "🇫🇷", continent: "Europe" },
    { code: "IT", name: "Italy", flag: "🇮🇹", continent: "Europe" },
    { code: "ES", name: "Spain", flag: "🇪🇸", continent: "Europe" },
    { code: "NL", name: "Netherlands", flag: "🇳🇱", continent: "Europe" },
    { code: "BE", name: "Belgium", flag: "🇧🇪", continent: "Europe" },
    { code: "CH", name: "Switzerland", flag: "🇨🇭", continent: "Europe" },
    { code: "AT", name: "Austria", flag: "🇦🇹", continent: "Europe" },
    { code: "SE", name: "Sweden", flag: "🇸🇪", continent: "Europe" },
    { code: "NO", name: "Norway", flag: "🇳🇴", continent: "Europe" },
    { code: "DK", name: "Denmark", flag: "🇩🇰", continent: "Europe" },
    { code: "FI", name: "Finland", flag: "🇫🇮", continent: "Europe" }
  ],
  "North America": [
    { code: "US", name: "United States", flag: "🇺🇸", continent: "North America" },
    { code: "CA", name: "Canada", flag: "🇨🇦", continent: "North America" },
    { code: "MX", name: "Mexico", flag: "🇲🇽", continent: "North America" }
  ],
  "Oceania": [
    { code: "AU", name: "Australia", flag: "🇦🇺", continent: "Oceania" },
    { code: "NZ", name: "New Zealand", flag: "🇳🇿", continent: "Oceania" }
  ]
};

function ShippingPage() {
  const { toast } = useToast();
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

  const getCountryNames = (countryCodes: string[]) => {
    const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
    return countryCodes
      .map(code => allCountries.find(country => country.code === code))
      .filter(Boolean)
      .map(country => country!.name);
  };

  const getCountryFlags = (countryCodes: string[]) => {
    const allCountries = Object.values(COUNTRIES_BY_CONTINENT).flat();
    return countryCodes
      .map(code => allCountries.find(country => country.code === code))
      .filter(Boolean)
      .map(country => country!.flag);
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
          <h1 className="text-2xl font-bold text-gray-900">Shipping</h1>
          <p className="text-gray-600">Manage shipping zones and methods for your markets</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline">
            <Package className="h-4 w-4 mr-2" />
            Shipping Methods
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Create Shipping Zone
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Markets</CardTitle>
            <Globe className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{markets.length}</div>
            <p className="text-xs text-muted-foreground">
              Active shipping markets
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Countries</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {markets.reduce((total: number, market: Market) => total + market.countries.length, 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Total shipping destinations
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Methods</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              Configured shipping methods
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Markets Table Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Shipping Markets</CardTitle>
              <p className="text-sm text-gray-600">Markets define the countries and regions you ship to</p>
            </div>
            <Button variant="outline" size="sm">
              Manage Markets
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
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
              <div className="flex flex-col items-center justify-center py-12">
                <Search className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No markets found</h3>
                <p className="text-gray-500 text-center mb-4">
                  No markets match your search "{searchTerm}". Try adjusting your search terms.
                </p>
                <Button variant="outline" onClick={() => setSearchTerm("")}>
                  Clear search
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Globe className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No markets created</h3>
                <p className="text-gray-500 text-center mb-4">
                  Create your first market to define which countries and regions you ship to.
                </p>
                <Button onClick={() => window.location.href = '/admin/markets'}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create market
                </Button>
              </div>
            )
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Market Name</TableHead>
                    <TableHead>Countries/Regions</TableHead>
                    <TableHead>Total Countries</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedMarkets.map((market: Market) => (
                    <TableRow key={market.id}>
                      <TableCell className="font-medium">{market.name}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 max-w-md">
                          {/* Show flags first */}
                          <div className="flex gap-1 mb-1">
                            {getCountryFlags(market.countries).slice(0, 8).map((flag, index) => (
                              <span key={index} className="text-lg">{flag}</span>
                            ))}
                            {market.countries.length > 8 && (
                              <span className="text-xs text-gray-500 self-center ml-1">
                                +{market.countries.length - 8}
                              </span>
                            )}
                          </div>
                          {/* Show country names as badges */}
                          <div className="flex flex-wrap gap-1">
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
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {market.countries.length} countries
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">
                          Active
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex space-x-2 justify-end">
                          <Button variant="outline" size="sm">
                            Configure
                          </Button>
                          <Button variant="outline" size="sm">
                            Edit
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-2 py-4 border-t">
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default ShippingPage;