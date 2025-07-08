import { useQuery } from "@tanstack/react-query";

interface Market {
  id: number;
  name: string;
  countries: string[] | null;
  countriesWithNames: Array<{
    code: string;
    name: string;
  }>;
}

/**
 * Hook to map region names to market IDs for enhanced API calls
 */
export function useRegionMapping() {
  // Fetch all markets from admin system
  const { data: markets = [] } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  /**
   * Get marketId by market name (case-insensitive)
   */
  const getMarketId = (marketName: string): string | undefined => {
    if (!marketName) return undefined;
    
    const market = markets.find(m => 
      m.name.toLowerCase() === marketName.toLowerCase()
    );
    
    return market ? market.id.toString() : undefined;
  };

  /**
   * Get marketId by country code
   */
  const getMarketIdByCountry = (countryCode: string): string | undefined => {
    if (!countryCode) return undefined;
    
    const market = markets.find(m => {
      if (!m.countries) return false;
      const countries = Array.isArray(m.countries) ? m.countries : JSON.parse(m.countries);
      return countries.includes(countryCode.toUpperCase());
    });
    
    return market ? market.id.toString() : undefined;
  };

  /**
   * Get best marketId match using priority system:
   * 1. Direct market name match
   * 2. Country code match
   */
  const getBestRegionId = (marketName?: string, countryCode?: string): string | undefined => {
    // First try direct market name match
    if (marketName) {
      const marketId = getMarketId(marketName);
      if (marketId) return marketId;
    }
    
    // Fallback to country code match
    if (countryCode) {
      return getMarketIdByCountry(countryCode);
    }
    
    return undefined;
  };

  return {
    markets,
    getMarketId,
    getMarketIdByCountry,
    getBestRegionId,
    isLoading: markets.length === 0
  };
}