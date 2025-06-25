import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, ChevronDown, ChevronRight, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";

interface Country {
  code: string;
  name: string;
  flag: string;
  regions?: Region[];
}

interface Region {
  id: number;
  name: string;
  zoneId: number;
  countryCode?: string;
}

interface RegionSelectorProps {
  selectedRegions: Region[];
  onRegionsChange: (regions: Region[]) => void;
  zoneId: string;
  onClose?: () => void;
}

export default function RegionSelector({ selectedRegions, onRegionsChange, zoneId, onClose }: RegionSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedCountries, setExpandedCountries] = useState<Set<string>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [pendingRegions, setPendingRegions] = useState<Region[]>(selectedRegions);
  const { user } = useAuth();

  // Fetch all available countries and existing regions
  const { data: countries = [] } = useQuery<Country[]>({
    queryKey: ['/api/countries'],
  });

  // Fetch all existing regions from all zones
  const { data: allExistingRegions = [] } = useQuery<Region[]>({
    queryKey: ['/api/all-regions'],
  });

  // Filter countries based on search term
  const filteredCountries = countries.filter(country => 
    country.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    country.regions?.some(region => 
      region.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  );

  // Check if all regions are selected
  useEffect(() => {
    const allRegions = countries.flatMap(country => country.regions || []);
    setSelectAll(allRegions.length > 0 && allRegions.every(region => 
      pendingRegions.some(selected => selected.id === region.id)
    ));
  }, [pendingRegions, countries]);

  const toggleCountryExpansion = (countryCode: string) => {
    const newExpanded = new Set(expandedCountries);
    if (newExpanded.has(countryCode)) {
      newExpanded.delete(countryCode);
    } else {
      newExpanded.add(countryCode);
    }
    setExpandedCountries(newExpanded);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setPendingRegions([]);
    } else {
      const allRegions = countries.flatMap(country => country.regions || []);
      setPendingRegions(allRegions);
    }
  };

  const toggleCountrySelection = (country: Country) => {
    const countryRegions = country.regions || [];
    const isCountrySelected = countryRegions.every(region =>
      pendingRegions.some(selected => selected.id === region.id)
    );

    if (isCountrySelected) {
      // Deselect all regions from this country
      const newSelection = pendingRegions.filter(selected =>
        !countryRegions.some(region => region.id === selected.id)
      );
      setPendingRegions(newSelection);
    } else {
      // Select all regions from this country
      const newSelection = [...pendingRegions];
      countryRegions.forEach(region => {
        if (!newSelection.some(selected => selected.id === region.id)) {
          newSelection.push(region);
        }
      });
      setPendingRegions(newSelection);
    }
  };

  const toggleRegionSelection = (region: Region) => {
    const isSelected = pendingRegions.some(selected => selected.id === region.id);
    
    if (isSelected) {
      setPendingRegions(pendingRegions.filter(selected => selected.id !== region.id));
    } else {
      setPendingRegions([...pendingRegions, region]);
    }
  };

  const removeSelectedRegion = (regionId: number) => {
    setPendingRegions(pendingRegions.filter(region => region.id !== regionId));
  };

  const isRegionSelected = (region: Region) => {
    return pendingRegions.some(selected => selected.id === region.id);
  };

  const isCountrySelected = (country: Country) => {
    const countryRegions = country.regions || [];
    return countryRegions.length > 0 && countryRegions.every(region =>
      pendingRegions.some(selected => selected.id === region.id)
    );
  };

  const isCountryPartiallySelected = (country: Country) => {
    const countryRegions = country.regions || [];
    return countryRegions.some(region =>
      pendingRegions.some(selected => selected.id === region.id)
    ) && !isCountrySelected(country);
  };

  const handleSaveChanges = async () => {
    try {
      // Filter existing and new regions
      const existingRegions = pendingRegions.filter(r => r.id > 0);
      const newRegions = pendingRegions.filter(r => r.id < 0);
      
      // Create new regions first
      const createdRegions = [];
      for (const newRegion of newRegions) {
        try {
          const token = await user?.getSession();
          const response = await fetch(`/api/shipping-zones/${zoneId}/regions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${token?.access_token}`,
            },
            body: JSON.stringify({
              name: newRegion.name,
              countries: [newRegion.countryCode || 'Unknown'],
              currency: 'USD',
              isActive: true
            }),
          });
          
          if (response.ok) {
            const createdRegion = await response.json();
            createdRegions.push({
              id: createdRegion.id,
              name: createdRegion.name,
              zoneId: parseInt(zoneId),
              countryCode: newRegion.countryCode
            });
          } else {
            console.error('Failed to create region:', await response.text());
          }
        } catch (error) {
          console.error('Failed to create region:', newRegion.name, error);
        }
      }
      
      // Combine existing and newly created regions
      const allRegions = [...existingRegions, ...createdRegions];
      onRegionsChange(allRegions);
      
      if (onClose) {
        onClose();
      }
    } catch (error) {
      console.error('Error saving regions:', error);
    }
  };

  const handleCancel = () => {
    setPendingRegions(selectedRegions);
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="space-y-4">
      {/* Selected Regions Tags */}
      {pendingRegions.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-gray-50 rounded-lg border">
          {pendingRegions.map((region) => (
            <Badge key={region.id} variant="secondary" className="px-3 py-1">
              {region.name}
              <button
                onClick={() => removeSelectedRegion(region.id)}
                className="ml-2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}

      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <Input
          placeholder="Search countries and regions..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Region Selection */}
      <Card>
        <CardContent className="p-4">
          {/* Select All Option */}
          <div className="flex items-center space-x-3 py-2 border-b">
            <Checkbox
              id="select-all"
              checked={selectAll}
              onCheckedChange={toggleSelectAll}
            />
            <label htmlFor="select-all" className="font-medium text-sm cursor-pointer">
              Select all countries
            </label>
          </div>

          {/* Countries List */}
          <div className="space-y-1 mt-3 max-h-80 overflow-y-auto">
            {filteredCountries.map((country) => (
              <div key={country.code} className="space-y-1">
                {/* Country Header */}
                <div className="flex items-center space-x-2 py-2 hover:bg-gray-50 rounded">
                  <div className="flex items-center space-x-1 flex-1">
                    <button
                      onClick={() => toggleCountryExpansion(country.code)}
                      className="flex items-center hover:bg-gray-100 p-1 rounded"
                    >
                      {country.regions && country.regions.length > 0 ? (
                        expandedCountries.has(country.code) ? (
                          <ChevronDown className="w-4 h-4 text-gray-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-gray-400" />
                        )
                      ) : (
                        <div className="w-4 h-4" />
                      )}
                    </button>
                    
                    <div className="flex items-center space-x-2 flex-1">
                      <Checkbox
                        checked={isCountrySelected(country)}
                        ref={(el) => {
                          if (el && isCountryPartiallySelected(country)) {
                            el.indeterminate = true;
                          }
                        }}
                        onCheckedChange={() => toggleCountrySelection(country)}
                      />
                      <span className="text-lg mr-2">{country.flag}</span>
                      <span className="text-sm font-medium">{country.name}</span>
                    </div>
                  </div>
                </div>

                {/* Regions (when expanded) */}
                {expandedCountries.has(country.code) && country.regions && (
                  <div className="ml-6 space-y-1">
                    {country.regions.map((region) => (
                      <div key={region.id} className="flex items-center space-x-2 py-1 hover:bg-gray-50 rounded">
                        <Checkbox
                          id={`region-${region.id}`}
                          checked={isRegionSelected(region)}
                          onCheckedChange={() => toggleRegionSelection(region)}
                        />
                        <label 
                          htmlFor={`region-${region.id}`}
                          className="text-sm cursor-pointer flex-1"
                        >
                          {region.name}
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {filteredCountries.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <p>No countries or regions found</p>
              <p className="text-sm">Try adjusting your search terms</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex justify-between items-center pt-4 border-t">
        <div className="text-sm text-gray-600">
          {pendingRegions.length > 0 ? (
            <p>{pendingRegions.length} region{pendingRegions.length !== 1 ? 's' : ''} selected</p>
          ) : (
            <p>No regions selected. Customers will be matched against these regions.</p>
          )}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button onClick={handleSaveChanges}>
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}