import { useQuery } from "@tanstack/react-query";

interface ShippingRegion {
  id: number;
  name: string;
  countries: string[] | null;
  zoneId: number;
  isActive: boolean;
}

/**
 * Hook to map region names to shipping region IDs for enhanced API calls
 */
export function useRegionMapping() {
  // Fetch all shipping regions from admin system
  const { data: shippingRegions = [] } = useQuery<ShippingRegion[]>({
    queryKey: ["/api/all-regions"],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  /**
   * Get regionId by region name (case-insensitive)
   */
  const getRegionId = (regionName: string): string | undefined => {
    if (!regionName) return undefined;
    
    const region = shippingRegions.find(r => 
      r.name.toLowerCase() === regionName.toLowerCase()
    );
    
    return region ? region.id.toString() : undefined;
  };

  /**
   * Get regionId by country code
   */
  const getRegionIdByCountry = (countryCode: string): string | undefined => {
    if (!countryCode) return undefined;
    
    const region = shippingRegions.find(r => {
      if (!r.countries) return false;
      const countries = Array.isArray(r.countries) ? r.countries : JSON.parse(r.countries);
      return countries.includes(countryCode.toUpperCase());
    });
    
    return region ? region.id.toString() : undefined;
  };

  /**
   * Get best regionId match using priority system:
   * 1. Direct region name match
   * 2. Country code match
   */
  const getBestRegionId = (regionName?: string, countryCode?: string): string | undefined => {
    // First try direct region name match
    if (regionName) {
      const regionId = getRegionId(regionName);
      if (regionId) return regionId;
    }
    
    // Fallback to country code match
    if (countryCode) {
      return getRegionIdByCountry(countryCode);
    }
    
    return undefined;
  };

  return {
    shippingRegions,
    getRegionId,
    getRegionIdByCountry,
    getBestRegionId,
    isLoading: shippingRegions.length === 0
  };
}