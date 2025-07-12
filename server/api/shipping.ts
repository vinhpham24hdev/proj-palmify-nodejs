import { Express, Request, Response } from 'express';
import { ZodError } from 'zod';
import { insertMarketShippingMethodSchema } from '../../shared/schema';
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
  // MARKET SHIPPING METHODS ENDPOINTS
  // ===============================

  // Get all market shipping methods  
  app.get("/api/market-shipping-methods", async (req: Request, res: Response) => {
    try {
      const marketShippingMethods = await shippingStorage.getMarketShippingMethods();
      res.json(marketShippingMethods);
    } catch (error) {
      console.error('Error fetching market shipping methods:', error);
      res.status(500).json({ message: "Failed to get market shipping methods" });
    }
  });

  // Get market shipping method by ID
  app.get("/api/market-shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const marketShippingMethod = await shippingStorage.getMarketShippingMethod(id);
      if (!marketShippingMethod) {
        return res.status(404).json({ message: "Market shipping method not found" });
      }
      res.json(marketShippingMethod);
    } catch (error) {
      console.error('Error fetching market shipping method:', error);
      res.status(500).json({ message: "Failed to get market shipping method" });
    }
  });

  // Create market shipping method
  app.post("/api/market-shipping-methods", async (req: Request, res: Response) => {
    try {
      const marketShippingMethodData = insertMarketShippingMethodSchema.parse(req.body);
      const marketShippingMethod = await shippingStorage.createMarketShippingMethod(marketShippingMethodData);
      res.status(201).json(marketShippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error creating market shipping method:', error);
      res.status(500).json({ message: "Failed to create market shipping method" });
    }
  });

  // Update market shipping method (PATCH)
  app.patch("/api/market-shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const marketShippingMethodData = insertMarketShippingMethodSchema.partial().parse(req.body);
      const marketShippingMethod = await shippingStorage.updateMarketShippingMethod(id, marketShippingMethodData);
      if (!marketShippingMethod) {
        return res.status(404).json({ message: "Market shipping method not found" });
      }
      res.json(marketShippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating market shipping method:', error);
      res.status(500).json({ message: "Failed to update market shipping method" });
    }
  });

  // Update market shipping method (PUT)
  app.put("/api/market-shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const marketShippingMethodData = insertMarketShippingMethodSchema.parse(req.body);
      const marketShippingMethod = await shippingStorage.updateMarketShippingMethod(id, marketShippingMethodData);
      if (!marketShippingMethod) {
        return res.status(404).json({ message: "Market shipping method not found" });
      }
      res.json(marketShippingMethod);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      console.error('Error updating market shipping method:', error);
      res.status(500).json({ message: "Failed to update market shipping method" });
    }
  });

  // Delete market shipping method
  app.delete("/api/market-shipping-methods/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const success = await shippingStorage.deleteMarketShippingMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Market shipping method not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error('Error deleting market shipping method:', error);
      res.status(500).json({ message: "Failed to delete market shipping method" });
    }
  });

  // ===============================
  // COUNTRIES ENDPOINT (SIMPLIFIED)
  // ===============================

  // Countries endpoint - simple list without regions
  app.get("/api/countries", async (req: Request, res: Response) => {
    try {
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

      res.json(countries);
    } catch (error) {
      console.error('Error fetching countries:', error);
      res.status(500).json({ message: "Failed to fetch countries" });
    }
  });
}