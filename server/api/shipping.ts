import { Express, Request, Response } from 'express';
import { ZodError } from 'zod';
import { insertShippingMethodSchema, insertShippingZoneSchema, insertShippingRegionSchema } from '../../shared/schema';
import { shippingStorage } from '../storage/shipping';

export function registerShippingRoutes(app: Express) {
  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors 
    });
  };

  // ===============================
  // SHIPPING METHODS ENDPOINTS
  // ===============================

  // Get all shipping methods
  app.get("/api/shipping-methods", async (req: Request, res: Response) => {
    try {
      const shippingMethods = await shippingStorage.getShippingMethods();
      res.json(shippingMethods);
    } catch (error) {
      console.error('Error fetching shipping methods:', error);
      res.status(500).json({ message: "Failed to get shipping methods" });
    }
  });

  // Get shipping method by ID
  app.get("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethod = await shippingStorage.getShippingMethod(id);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      console.error('Error fetching shipping method:', error);
      res.status(500).json({ message: "Failed to get shipping method" });
    }
  });

  // Create shipping method
  app.post("/api/shipping-methods", async (req: Request, res: Response) => {
    try {
      const shippingMethodData = insertShippingMethodSchema.parse(req.body);
      const shippingMethod = await shippingStorage.createShippingMethod(shippingMethodData);
      res.status(201).json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating shipping method:', error);
      res.status(500).json({ message: "Failed to create shipping method" });
    }
  });

  // Update shipping method (PATCH)
  app.patch("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethodData = insertShippingMethodSchema.partial().parse(req.body);
      const shippingMethod = await shippingStorage.updateShippingMethod(id, shippingMethodData);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating shipping method:', error);
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  // Update shipping method (PUT)
  app.put("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const shippingMethodData = insertShippingMethodSchema.parse(req.body);
      const shippingMethod = await shippingStorage.updateShippingMethod(id, shippingMethodData);
      if (!shippingMethod) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.json(shippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating shipping method:', error);
      res.status(500).json({ message: "Failed to update shipping method" });
    }
  });

  // Delete shipping method
  app.delete("/api/shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await shippingStorage.deleteShippingMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Shipping method not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error('Error deleting shipping method:', error);
      res.status(500).json({ message: "Failed to delete shipping method" });
    }
  });

  // ===============================
  // COUNTRIES AND REGIONS ENDPOINTS
  // ===============================

  // Countries endpoint with regions
  app.get("/api/countries", async (req: Request, res: Response) => {
    try {
      // Get all shipping zones and their regions to include in country data
      const shippingZones = await shippingStorage.getShippingZones();
      const allRegions: any[] = [];
      
      for (const zone of shippingZones) {
        const zoneRegions = await shippingStorage.getShippingRegions(zone.id);
        allRegions.push(...zoneRegions);
      }
      
      const countries = [
      { code: "AF", name: "Afghanistan", flag: "🇦🇫" },
      { code: "AL", name: "Albania", flag: "🇦🇱" },
      { code: "DZ", name: "Algeria", flag: "🇩🇿" },
      { code: "AD", name: "Andorra", flag: "🇦🇩" },
      { code: "AO", name: "Angola", flag: "🇦🇴" },
      { code: "AR", name: "Argentina", flag: "🇦🇷" },
      { code: "AM", name: "Armenia", flag: "🇦🇲" },
      { code: "AU", name: "Australia", flag: "🇦🇺" },
      { code: "AT", name: "Austria", flag: "🇦🇹" },
      { code: "AZ", name: "Azerbaijan", flag: "🇦🇿" },
      { code: "BS", name: "Bahamas", flag: "🇧🇸" },
      { code: "BH", name: "Bahrain", flag: "🇧🇭" },
      { code: "BD", name: "Bangladesh", flag: "🇧🇩" },
      { code: "BB", name: "Barbados", flag: "🇧🇧" },
      { code: "BY", name: "Belarus", flag: "🇧🇾" },
      { code: "BE", name: "Belgium", flag: "🇧🇪" },
      { code: "BZ", name: "Belize", flag: "🇧🇿" },
      { code: "BJ", name: "Benin", flag: "🇧🇯" },
      { code: "BT", name: "Bhutan", flag: "🇧🇹" },
      { code: "BO", name: "Bolivia", flag: "🇧🇴" },
      { code: "BA", name: "Bosnia and Herzegovina", flag: "🇧🇦" },
      { code: "BW", name: "Botswana", flag: "🇧🇼" },
      { code: "BR", name: "Brazil", flag: "🇧🇷" },
      { code: "BN", name: "Brunei", flag: "🇧🇳" },
      { code: "BG", name: "Bulgaria", flag: "🇧🇬" },
      { code: "BF", name: "Burkina Faso", flag: "🇧🇫" },
      { code: "BI", name: "Burundi", flag: "🇧🇮" },
      { code: "KH", name: "Cambodia", flag: "🇰🇭" },
      { code: "CM", name: "Cameroon", flag: "🇨🇲" },
      { code: "CA", name: "Canada", flag: "🇨🇦" },
      { code: "CV", name: "Cape Verde", flag: "🇨🇻" },
      { code: "CF", name: "Central African Republic", flag: "🇨🇫" },
      { code: "TD", name: "Chad", flag: "🇹🇩" },
      { code: "CL", name: "Chile", flag: "🇨🇱" },
      { code: "CN", name: "China", flag: "🇨🇳" },
      { code: "CO", name: "Colombia", flag: "🇨🇴" },
      { code: "KM", name: "Comoros", flag: "🇰🇲" },
      { code: "CG", name: "Congo", flag: "🇨🇬" },
      { code: "CD", name: "Congo (Democratic Republic)", flag: "🇨🇩" },
      { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
      { code: "CI", name: "Côte d'Ivoire", flag: "🇨🇮" },
      { code: "HR", name: "Croatia", flag: "🇭🇷" },
      { code: "CU", name: "Cuba", flag: "🇨🇺" },
      { code: "CY", name: "Cyprus", flag: "🇨🇾" },
      { code: "CZ", name: "Czech Republic", flag: "🇨🇿" },
      { code: "DK", name: "Denmark", flag: "🇩🇰" },
      { code: "DJ", name: "Djibouti", flag: "🇩🇯" },
      { code: "DM", name: "Dominica", flag: "🇩🇲" },
      { code: "DO", name: "Dominican Republic", flag: "🇩🇴" },
      { code: "EC", name: "Ecuador", flag: "🇪🇨" },
      { code: "EG", name: "Egypt", flag: "🇪🇬" },
      { code: "SV", name: "El Salvador", flag: "🇸🇻" },
      { code: "GQ", name: "Equatorial Guinea", flag: "🇬🇶" },
      { code: "ER", name: "Eritrea", flag: "🇪🇷" },
      { code: "EE", name: "Estonia", flag: "🇪🇪" },
      { code: "ET", name: "Ethiopia", flag: "🇪🇹" },
      { code: "FJ", name: "Fiji", flag: "🇫🇯" },
      { code: "FI", name: "Finland", flag: "🇫🇮" },
      { code: "FR", name: "France", flag: "🇫🇷" },
      { code: "GA", name: "Gabon", flag: "🇬🇦" },
      { code: "GM", name: "Gambia", flag: "🇬🇲" },
      { code: "GE", name: "Georgia", flag: "🇬🇪" },
      { code: "DE", name: "Germany", flag: "🇩🇪" },
      { code: "GH", name: "Ghana", flag: "🇬🇭" },
      { code: "GR", name: "Greece", flag: "🇬🇷" },
      { code: "GD", name: "Grenada", flag: "🇬🇩" },
      { code: "GT", name: "Guatemala", flag: "🇬🇹" },
      { code: "GN", name: "Guinea", flag: "🇬🇳" },
      { code: "GW", name: "Guinea-Bissau", flag: "🇬🇼" },
      { code: "GY", name: "Guyana", flag: "🇬🇾" },
      { code: "HT", name: "Haiti", flag: "🇭🇹" },
      { code: "HN", name: "Honduras", flag: "🇭🇳" },
      { code: "HK", name: "Hong Kong", flag: "🇭🇰" },
      { code: "HU", name: "Hungary", flag: "🇭🇺" },
      { code: "IS", name: "Iceland", flag: "🇮🇸" },
      { code: "IN", name: "India", flag: "🇮🇳" },
      { code: "ID", name: "Indonesia", flag: "🇮🇩" },
      { code: "IR", name: "Iran", flag: "🇮🇷" },
      { code: "IQ", name: "Iraq", flag: "🇮🇶" },
      { code: "IE", name: "Ireland", flag: "🇮🇪" },
      { code: "IL", name: "Israel", flag: "🇮🇱" },
      { code: "IT", name: "Italy", flag: "🇮🇹" },
      { code: "JM", name: "Jamaica", flag: "🇯🇲" },
      { code: "JP", name: "Japan", flag: "🇯🇵" },
      { code: "JO", name: "Jordan", flag: "🇯🇴" },
      { code: "KZ", name: "Kazakhstan", flag: "🇰🇿" },
      { code: "KE", name: "Kenya", flag: "🇰🇪" },
      { code: "KI", name: "Kiribati", flag: "🇰🇮" },
      { code: "KP", name: "Korea (North)", flag: "🇰🇵" },
      { code: "KR", name: "Korea (South)", flag: "🇰🇷" },
      { code: "KW", name: "Kuwait", flag: "🇰🇼" },
      { code: "KG", name: "Kyrgyzstan", flag: "🇰🇬" },
      { code: "LA", name: "Laos", flag: "🇱🇦" },
      { code: "LV", name: "Latvia", flag: "🇱🇻" },
      { code: "LB", name: "Lebanon", flag: "🇱🇧" },
      { code: "LS", name: "Lesotho", flag: "🇱🇸" },
      { code: "LR", name: "Liberia", flag: "🇱🇷" },
      { code: "LY", name: "Libya", flag: "🇱🇾" },
      { code: "LI", name: "Liechtenstein", flag: "🇱🇮" },
      { code: "LT", name: "Lithuania", flag: "🇱🇹" },
      { code: "LU", name: "Luxembourg", flag: "🇱🇺" },
      { code: "MO", name: "Macau", flag: "🇲🇴" },
      { code: "MK", name: "Macedonia", flag: "🇲🇰" },
      { code: "MG", name: "Madagascar", flag: "🇲🇬" },
      { code: "MW", name: "Malawi", flag: "🇲🇼" },
      { code: "MY", name: "Malaysia", flag: "🇲🇾" },
      { code: "MV", name: "Maldives", flag: "🇲🇻" },
      { code: "ML", name: "Mali", flag: "🇲🇱" },
      { code: "MT", name: "Malta", flag: "🇲🇹" },
      { code: "MH", name: "Marshall Islands", flag: "🇲🇭" },
      { code: "MR", name: "Mauritania", flag: "🇲🇷" },
      { code: "MU", name: "Mauritius", flag: "🇲🇺" },
      { code: "MX", name: "Mexico", flag: "🇲🇽" },
      { code: "FM", name: "Micronesia", flag: "🇫🇲" },
      { code: "MD", name: "Moldova", flag: "🇲🇩" },
      { code: "MC", name: "Monaco", flag: "🇲🇨" },
      { code: "MN", name: "Mongolia", flag: "🇲🇳" },
      { code: "ME", name: "Montenegro", flag: "🇲🇪" },
      { code: "MA", name: "Morocco", flag: "🇲🇦" },
      { code: "MZ", name: "Mozambique", flag: "🇲🇿" },
      { code: "MM", name: "Myanmar", flag: "🇲🇲" },
      { code: "NA", name: "Namibia", flag: "🇳🇦" },
      { code: "NR", name: "Nauru", flag: "🇳🇷" },
      { code: "NP", name: "Nepal", flag: "🇳🇵" },
      { code: "NL", name: "Netherlands", flag: "🇳🇱" },
      { code: "NZ", name: "New Zealand", flag: "🇳🇿" },
      { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
      { code: "NE", name: "Niger", flag: "🇳🇪" },
      { code: "NG", name: "Nigeria", flag: "🇳🇬" },
      { code: "NO", name: "Norway", flag: "🇳🇴" },
      { code: "OM", name: "Oman", flag: "🇴🇲" },
      { code: "PK", name: "Pakistan", flag: "🇵🇰" },
      { code: "PW", name: "Palau", flag: "🇵🇼" },
      { code: "PS", name: "Palestine", flag: "🇵🇸" },
      { code: "PA", name: "Panama", flag: "🇵🇦" },
      { code: "PG", name: "Papua New Guinea", flag: "🇵🇬" },
      { code: "PY", name: "Paraguay", flag: "🇵🇾" },
      { code: "PE", name: "Peru", flag: "🇵🇪" },
      { code: "PH", name: "Philippines", flag: "🇵🇭" },
      { code: "PL", name: "Poland", flag: "🇵🇱" },
      { code: "PT", name: "Portugal", flag: "🇵🇹" },
      { code: "QA", name: "Qatar", flag: "🇶🇦" },
      { code: "RO", name: "Romania", flag: "🇷🇴" },
      { code: "RU", name: "Russia", flag: "🇷🇺" },
      { code: "RW", name: "Rwanda", flag: "🇷🇼" },
      { code: "KN", name: "Saint Kitts and Nevis", flag: "🇰🇳" },
      { code: "LC", name: "Saint Lucia", flag: "🇱🇨" },
      { code: "VC", name: "Saint Vincent and the Grenadines", flag: "🇻🇨" },
      { code: "WS", name: "Samoa", flag: "🇼🇸" },
      { code: "SM", name: "San Marino", flag: "🇸🇲" },
      { code: "ST", name: "São Tomé and Príncipe", flag: "🇸🇹" },
      { code: "SA", name: "Saudi Arabia", flag: "🇸🇦" },
      { code: "SN", name: "Senegal", flag: "🇸🇳" },
      { code: "RS", name: "Serbia", flag: "🇷🇸" },
      { code: "SC", name: "Seychelles", flag: "🇸🇨" },
      { code: "SL", name: "Sierra Leone", flag: "🇸🇱" },
      { code: "SG", name: "Singapore", flag: "🇸🇬" },
      { code: "SK", name: "Slovakia", flag: "🇸🇰" },
      { code: "SI", name: "Slovenia", flag: "🇸🇮" },
      { code: "SB", name: "Solomon Islands", flag: "🇸🇧" },
      { code: "SO", name: "Somalia", flag: "🇸🇴" },
      { code: "ZA", name: "South Africa", flag: "🇿🇦" },
      { code: "ES", name: "Spain", flag: "🇪🇸" },
      { code: "LK", name: "Sri Lanka", flag: "🇱🇰" },
      { code: "SD", name: "Sudan", flag: "🇸🇩" },
      { code: "SR", name: "Suriname", flag: "🇸🇷" },
      { code: "SZ", name: "Swaziland", flag: "🇸🇿" },
      { code: "SE", name: "Sweden", flag: "🇸🇪" },
      { code: "CH", name: "Switzerland", flag: "🇨🇭" },
      { code: "SY", name: "Syria", flag: "🇸🇾" },
      { code: "TW", name: "Taiwan", flag: "🇹🇼" },
      { code: "TJ", name: "Tajikistan", flag: "🇹🇯" },
      { code: "TZ", name: "Tanzania", flag: "🇹🇿" },
      { code: "TH", name: "Thailand", flag: "🇹🇭" },
      { code: "TG", name: "Togo", flag: "🇹🇬" },
      { code: "TO", name: "Tonga", flag: "🇹🇴" },
      { code: "TT", name: "Trinidad and Tobago", flag: "🇹🇹" },
      { code: "TN", name: "Tunisia", flag: "🇹🇳" },
      { code: "TR", name: "Turkey", flag: "🇹🇷" },
      { code: "TM", name: "Turkmenistan", flag: "🇹🇲" },
      { code: "TV", name: "Tuvalu", flag: "🇹🇻" },
      { code: "UG", name: "Uganda", flag: "🇺🇬" },
      { code: "UA", name: "Ukraine", flag: "🇺🇦" },
      { code: "AE", name: "United Arab Emirates", flag: "🇦🇪" },
      { code: "GB", name: "United Kingdom", flag: "🇬🇧" },
      { code: "US", name: "United States", flag: "🇺🇸" },
      { code: "UY", name: "Uruguay", flag: "🇺🇾" },
      { code: "UZ", name: "Uzbekistan", flag: "🇺🇿" },
      { code: "VU", name: "Vanuatu", flag: "🇻🇺" },
      { code: "VA", name: "Vatican City", flag: "🇻🇦" },
      { code: "VE", name: "Venezuela", flag: "🇻🇪" },
      { code: "VN", name: "Vietnam", flag: "🇻🇳" },
      { code: "YE", name: "Yemen", flag: "🇾🇪" },
      { code: "ZM", name: "Zambia", flag: "🇿🇲" },
      { code: "ZW", name: "Zimbabwe", flag: "🇿🇼" }
    ];

    // Create a simple mapping of country codes to some regions for demo
    const countryRegions: Record<string, string[]> = {
      'HK': ['Hong Kong Island', 'Kowloon', 'New Territories'],
      'GB': ['England', 'Scotland', 'Wales', 'Northern Ireland'],
      'US': ['California', 'New York', 'Texas', 'Florida'],
      'AU': ['New South Wales', 'Victoria', 'Queensland'],
      'CA': ['Ontario', 'Quebec', 'British Columbia'],
      'DE': ['Bavaria', 'North Rhine-Westphalia', 'Baden-Württemberg'],
      'FR': ['Île-de-France', 'Provence-Alpes-Côte d\'Azur', 'Auvergne-Rhône-Alpes'],
      'JP': ['Tokyo', 'Osaka', 'Kyoto', 'Hokkaido'],
      'SG': ['Central', 'East', 'North', 'South', 'West'],
      'AF': ['Kabul', 'Kandahar', 'Herat']
    };

    // Enhance countries with regions - both existing and predefined options
    const enhancedCountries = countries.map(country => {
      const existingRegions = allRegions.filter(region => 
        region.name.toLowerCase().includes(country.name.toLowerCase()) ||
        region.countryCode === country.code
      );
      
      const predefinedRegions = (countryRegions[country.code] || []).map((regionName, index) => ({
        id: -(index + 1), // Negative IDs for new regions
        name: regionName,
        zoneId: -1, // Placeholder zone ID
        countryCode: country.code
      }));

      return {
        ...country,
        regions: [...existingRegions, ...predefinedRegions]
      };
    });

    res.json(enhancedCountries);
    } catch (error) {
      console.error('Error fetching countries with regions:', error);
      res.status(500).json({ message: "Failed to fetch countries" });
    }
  });

  // All regions endpoint
  app.get("/api/all-regions", async (req: Request, res: Response) => {
    try {
      const allRegions = await shippingStorage.getShippingRegions();
      res.json(allRegions);
    } catch (error) {
      console.error('Error fetching all regions:', error);
      res.status(500).json({ message: "Failed to fetch regions" });
    }
  });

  // Shipping-supported countries endpoint
  app.get("/api/shipping/countries", async (req: Request, res: Response) => {
    try {
      const shippingZones = await shippingStorage.getShippingZones();
      const supportedCountries = [];
      
      for (const zone of shippingZones) {
        const regions = await shippingStorage.getShippingRegions(zone.id);
        for (const region of regions) {
          // Map region names to country codes
          const countryMap: { [key: string]: { code: string, flag: string } } = {
            'Hong Kong': { code: 'HK', flag: '🇭🇰' },
            'United Kingdom': { code: 'GB', flag: '🇬🇧' },
            'United States': { code: 'US', flag: '🇺🇸' },
            'Australia': { code: 'AU', flag: '🇦🇺' },
            'Canada': { code: 'CA', flag: '🇨🇦' },
            'Singapore': { code: 'SG', flag: '🇸🇬' },
            'Afghanistan': { code: 'AF', flag: '🇦🇫' },
            'Japan': { code: 'JP', flag: '🇯🇵' },
            'Germany': { code: 'DE', flag: '🇩🇪' },
            'France': { code: 'FR', flag: '🇫🇷' },
            'Netherlands': { code: 'NL', flag: '🇳🇱' },
          };
          
          const countryInfo = countryMap[region.name];
          if (countryInfo && !supportedCountries.find(c => c.code === countryInfo.code)) {
            supportedCountries.push({
              code: countryInfo.code,
              name: region.name,
              flag: countryInfo.flag,
              zoneId: zone.id,
              zoneName: zone.name,
              regionId: region.id
            });
          }
        }
      }
      
      res.json(supportedCountries);
    } catch (error) {
      console.error('Error fetching shipping countries:', error);
      res.status(500).json({ error: "Failed to get shipping countries" });
    }
  });
}