import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount } from "@shared/schema";
import { ArrowLeft, Search, Users, Copy } from "lucide-react";
import { z } from "zod";

// Schema for Free shipping discount
const freeShippingSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.literal("free_shipping").default("free_shipping"),
  value: z.literal(0).default(0), // Free shipping always has 0 value
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  
  // Shipping-specific settings
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]).default("no_minimum"),
  minimumAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  excludeShippingRatesEnabled: z.boolean().default(false),
  excludeShippingRatesOver: z.number().optional(),
  
  // Countries and regions (for future implementation)
  shippingCountries: z.enum(["all_countries", "specific_countries"]).default("all_countries"),
  selectedCountries: z.array(z.string()).default([]),
  
  // Customer eligibility
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  selectedCustomers: z.array(z.number()).default([]),
  selectedSegments: z.array(z.string()).default([]),
  
  // Usage limits
  totalUsageLimit: z.number().optional(),
  limitTotalUses: z.boolean().default(false),
  limitOnePerCustomer: z.boolean().default(false),
  combineWithOtherDiscounts: z.boolean().default(false),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  
  // Active dates
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  setEndDate: z.boolean().default(false),
  
  // Sales channel
  salesChannelAccess: z.boolean().default(true),
});

type FreeShippingForm = z.infer<typeof freeShippingSchema>;

export default function FreeShippingPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Customer browser states
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Country browser states
  const [showCountryBrowseDialog, setShowCountryBrowseDialog] = useState(false);
  const [countrySearchTerm, setCountrySearchTerm] = useState("");

  // Form setup
  const form = useForm<FreeShippingForm>({
    resolver: zodResolver(freeShippingSchema),
    defaultValues: {
      method: "discount_code",
      type: "free_shipping",
      value: 0,
      minimumRequirement: "no_minimum",
      shippingCountries: "all_countries",
      eligibility: "all_customers",
      selectedCustomers: [],
      selectedSegments: [],
      selectedCountries: [],
      limitOnePerCustomer: false,
      combineWithOtherDiscounts: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
    },
  });

  // Data queries
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  // Fetch markets to get available countries/regions
  const { data: markets = [] } = useQuery({
    queryKey: ["/api/markets"],
  });

  // Country flag helper function
  const getCountryFlag = (countryName: string): string => {
    const flagMap: Record<string, string> = {
      "United Arab Emirates": "🇦🇪",
      "Austria": "🇦🇹",
      "Australia": "🇦🇺",
      "Belgium": "🇧🇪",
      "Canada": "🇨🇦",
      "Switzerland": "🇨🇭",
      "Czechia": "🇨🇿",
      "Germany": "🇩🇪",
      "Denmark": "🇩🇰",
      "Spain": "🇪🇸",
      "Finland": "🇫🇮",
      "France": "🇫🇷",
      "United Kingdom": "🇬🇧",
      "Hong Kong SAR": "🇭🇰",
      "Ireland": "🇮🇪",
      "Israel": "🇮🇱",
      "Italy": "🇮🇹",
      "Japan": "🇯🇵",
      "South Korea": "🇰🇷",
      "Malaysia": "🇲🇾",
      "Netherlands": "🇳🇱",
      "Hong Kong": "🇭🇰",
      "Macau SAR": "🇲🇴",
      "United States": "🇺🇸"
    };
    return flagMap[countryName] || "🏳️";
  };

  // Extract all unique countries from markets using countriesWithNames
  const availableCountries = markets.reduce((acc: any[], market: any) => {
    if (market.countriesWithNames && Array.isArray(market.countriesWithNames)) {
      market.countriesWithNames.forEach((country: any) => {
        if (!acc.find(c => c.code === country.code)) {
          acc.push({
            code: country.code,
            name: country.name,
            flag: getCountryFlag(country.name)
          });
        }
      });
    }
    return acc;
  }, []);

  // Filter countries based on search term
  const filteredCountries = availableCountries.filter((country: any) =>
    country.name.toLowerCase().includes(countrySearchTerm.toLowerCase())
  );

  // Handle country selection
  const handleCountrySelect = (countryName: string) => {
    const currentSelected = form.getValues("selectedCountries") || [];
    const isSelected = currentSelected.includes(countryName);
    
    if (isSelected) {
      form.setValue("selectedCountries", currentSelected.filter(c => c !== countryName));
    } else {
      form.setValue("selectedCountries", [...currentSelected, countryName]);
    }
  };

  // Handle country browse confirmation
  const handleCountryBrowseConfirm = () => {
    setShowCountryBrowseDialog(false);
    setCountrySearchTerm("");
    toast({
      title: "Countries updated",
      description: `${form.getValues("selectedCountries").length} countries selected`,
    });
  };

  // Create discount mutation
  const createDiscountMutation = useMutation({
    mutationFn: async (data: FreeShippingForm) => {
      const discountData: InsertDiscount = {
        code: data.code || data.name || "",
        name: data.name || data.code || "",
        description: data.description,
        type: "free_shipping",
        value: 0, // Free shipping always has 0 value
        appliesTo: "specific_products", // Free shipping applies to all products but schema requires specific_products
        customerEligibility: data.eligibility === "all_customers" ? "all" : 
                         data.eligibility === "specific_customers" ? "specific_customers" : 
                         "customer_groups",
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        minimumOrderAmount: data.minimumAmount,
        usageLimit: data.totalUsageLimit,
        combinable: data.combineWithOtherDiscounts,
        startsAt: data.startsAt || new Date().toISOString(),
        expiresAt: data.endsAt || null,
        isActive: true,
      };

      return apiRequest("/api/discounts", "POST", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Free shipping discount created successfully",
      });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FreeShippingForm) => {
    createDiscountMutation.mutate(data);
  };

  const getDiscountTypeTitle = () => {
    return "Free shipping";
  };

  const getProductTypeCategory = () => {
    return "Free Shipping Discount";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/admin/discounts")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Create free shipping discount</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-4">
              
              {/* Method Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{getDiscountTypeTitle()}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Method</label>
                    <div className="flex gap-6 mt-1">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="discount_code"
                          value="discount_code"
                          checked={form.watch("method") === "discount_code"}
                          onChange={() => form.setValue("method", "discount_code")}
                          className="w-4 h-4"
                        />
                        <label htmlFor="discount_code" className="text-sm font-medium">
                          Discount code
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="automatic_discount"
                          value="automatic_discount"
                          checked={form.watch("method") === "automatic_discount"}
                          onChange={() => form.setValue("method", "automatic_discount")}
                          className="w-4 h-4"
                        />
                        <label htmlFor="automatic_discount" className="text-sm font-medium">
                          Automatic discount
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Conditional field based on method */}
                  {form.watch("method") === "discount_code" && (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount code</FormLabel>
                          <div className="flex items-center gap-2">
                            <FormControl>
                              <Input
                                placeholder="Enter discount code"
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e);
                                  form.setValue("name", e.target.value);
                                }}
                              />
                            </FormControl>
                            {field.value && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  navigator.clipboard.writeText(field.value || "");
                                  toast({
                                    title: "Copied",
                                    description: "Discount code copied to clipboard",
                                  });
                                }}
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch("method") === "automatic_discount" && (
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter discount title"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                form.setValue("name", e.target.value);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Countries Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Countries</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <FormField
                    control={form.control}
                    name="shippingCountries"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="all_countries"
                              value="all_countries"
                              checked={field.value === "all_countries"}
                              onChange={() => field.onChange("all_countries")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="all_countries" className="text-sm font-medium">
                              All countries
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_countries"
                              value="specific_countries"
                              checked={field.value === "specific_countries"}
                              onChange={() => field.onChange("specific_countries")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_countries" className="text-sm font-medium">
                              Selected countries
                            </label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Countries selection */}
                  {form.watch("shippingCountries") === "specific_countries" && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search countries"
                            className="pl-10"
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCountryBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {form.watch("selectedCountries") && form.watch("selectedCountries").length > 0 && (
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedCountries").length} country(ies) selected
                        </div>
                      )}
                    </div>
                  )}

                  {/* Shipping rates section */}
                  <div className="space-y-3">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-gray-100">Shipping rates</h4>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("excludeShippingRatesEnabled")}
                        onCheckedChange={(checked) => {
                          form.setValue("excludeShippingRatesEnabled", !!checked);
                          if (!checked) {
                            form.setValue("excludeShippingRatesOver", undefined);
                          }
                        }}
                      />
                      <label className="text-sm font-medium">
                        Exclude shipping rates over a certain amount
                      </label>
                    </div>
                    
                    {form.watch("excludeShippingRatesEnabled") && (
                      <div className="ml-6">
                        <FormField
                          control={form.control}
                          name="excludeShippingRatesOver"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="relative w-[150px]">
                                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">$</span>
                                  <Input
                                    type="number"
                                    className="pl-8"
                                    {...field}
                                    value={field.value || ""}
                                    onChange={(e) => {
                                      const value = e.target.value;
                                      field.onChange(value === "" ? undefined : parseFloat(value) || undefined);
                                    }}
                                  />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Customer eligibility Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Customer eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="eligibility"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="all_customers"
                              value="all_customers"
                              checked={field.value === "all_customers"}
                              onChange={() => field.onChange("all_customers")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="all_customers" className="text-sm font-medium">
                              All customers
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_customer_segments"
                              value="specific_customer_segments"
                              checked={field.value === "specific_customer_segments"}
                              onChange={() => field.onChange("specific_customer_segments")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_customer_segments" className="text-sm font-medium">
                              Specific customer segments
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_customers"
                              value="specific_customers"
                              checked={field.value === "specific_customers"}
                              onChange={() => field.onChange("specific_customers")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_customers" className="text-sm font-medium">
                              Specific customers
                            </label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Customer segments selection */}
                  {form.watch("eligibility") === "specific_customer_segments" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Customer segments</span>
                      
                      {/* Customer segments Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search customer segments"
                            className="pl-10"
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                        >
                          Browse
                        </Button>
                      </div>

                      {form.watch("selectedSegments") && form.watch("selectedSegments").length > 0 && (
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedSegments").length} segment(s) selected
                        </div>
                      )}
                    </div>
                  )}

                  {/* Customers selection */}
                  {form.watch("eligibility") === "specific_customers" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Customers</span>
                      
                      {/* Customers Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search customers"
                            className="pl-10"
                            onClick={() => setShowCustomerBrowseDialog(true)}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCustomerBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {form.watch("selectedCustomers").length > 0 && (
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedCustomers").length} customer(s) selected
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Minimum purchase requirements Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Minimum purchase requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="minimumRequirement"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="no_minimum"
                              value="no_minimum"
                              checked={field.value === "no_minimum"}
                              onChange={() => field.onChange("no_minimum")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="no_minimum" className="text-sm font-medium">
                              No minimum requirements
                            </label>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="minimum_purchase_amount"
                                value="minimum_purchase_amount"
                                checked={field.value === "minimum_purchase_amount"}
                                onChange={() => field.onChange("minimum_purchase_amount")}
                                className="w-4 h-4"
                              />
                              <label htmlFor="minimum_purchase_amount" className="text-sm font-medium">
                                Minimum purchase amount ($)
                              </label>
                            </div>
                            {field.value === "minimum_purchase_amount" && (
                              <div className="ml-6">
                                <FormField
                                  control={form.control}
                                  name="minimumAmount"
                                  render={({ field: amountField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <div className="relative w-[150px]">
                                          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">$</span>
                                          <Input
                                            type="number"
                                            placeholder="0.00"
                                            className="pl-8"
                                            {...amountField}
                                            value={amountField.value || ""}
                                            onChange={(e) => amountField.onChange(parseFloat(e.target.value) || undefined)}
                                          />
                                        </div>
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            )}
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="minimum_quantity"
                                value="minimum_quantity"
                                checked={field.value === "minimum_quantity"}
                                onChange={() => field.onChange("minimum_quantity")}
                                className="w-4 h-4"
                              />
                              <label htmlFor="minimum_quantity" className="text-sm font-medium">
                                Minimum quantity of items
                              </label>
                            </div>
                            {field.value === "minimum_quantity" && (
                              <div className="ml-6">
                                <FormField
                                  control={form.control}
                                  name="minimumQuantity"
                                  render={({ field: quantityField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          className="w-[150px]"
                                          {...quantityField}
                                          value={quantityField.value || ""}
                                          onChange={(e) => {
                                            const value = e.target.value;
                                            quantityField.onChange(value === "" ? undefined : parseInt(value) || undefined);
                                          }}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                </CardContent>
              </Card>

              {/* Maximum discount uses Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("limitTotalUses")}
                        onCheckedChange={(checked) => {
                          form.setValue("limitTotalUses", !!checked);
                          if (!checked) {
                            form.setValue("totalUsageLimit", undefined);
                          }
                        }}
                      />
                      <label className="text-sm font-medium">
                        Limit number of times this discount can be used in total
                      </label>
                    </div>
                    
                    {form.watch("limitTotalUses") && (
                      <div className="ml-6">
                        <FormField
                          control={form.control}
                          name="totalUsageLimit"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  className="w-[150px]"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(value === "" ? undefined : parseInt(value) || undefined);
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={form.watch("limitOnePerCustomer")}
                      onCheckedChange={(checked) => form.setValue("limitOnePerCustomer", !!checked)}
                    />
                    <label className="text-sm font-medium">
                      Limit to one use per customer
                    </label>
                  </div>
                </CardContent>
              </Card>

              {/* Combinations Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithProductDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                      />
                      <label className="text-sm font-medium">
                        Product discounts
                      </label>
                    </div>
                    {form.watch("combineWithProductDiscounts") && (
                      <p className="text-xs text-gray-500 ml-6">
                        Each eligible item in the cart may receive up to one product discount
                      </p>
                    )}
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithOrderDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                      />
                      <label className="text-sm font-medium">
                        Order discounts
                      </label>
                    </div>
                    {form.watch("combineWithOrderDiscounts") && (
                      <p className="text-xs text-gray-500 ml-6">
                        All eligible order discounts will apply in addition to eligible product discounts
                      </p>
                    )}

                  </div>
                  
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md border">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This discount won't combine with any other discount at checkout
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Active dates Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="startsAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start date</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              {...field}
                              value={field.value ? field.value.split('T')[0] : ''}
                              onChange={(e) => {
                                const date = e.target.value;
                                const currentTime = field.value ? field.value.split('T')[1] || '00:00' : '00:00';
                                field.onChange(date ? `${date}T${currentTime}` : '');
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="startsAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start time (CDT)</FormLabel>
                          <FormControl>
                            <Input
                              type="time"
                              value={field.value ? field.value.split('T')[1] || '' : ''}
                              onChange={(e) => {
                                const time = e.target.value;
                                const currentDate = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                field.onChange(time ? `${currentDate}T${time}` : '');
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {/* Set end date checkbox */}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={form.watch("setEndDate")}
                      onCheckedChange={(checked) => {
                        form.setValue("setEndDate", !!checked);
                        if (!checked) {
                          form.setValue("endsAt", "");
                        }
                      }}
                    />
                    <label className="text-sm font-medium">
                      Set end date
                    </label>
                  </div>
                  
                  {/* End date fields - only show when checkbox is checked */}
                  {form.watch("setEndDate") && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="endsAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End date</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? field.value.split('T')[0] : ''}
                                onChange={(e) => {
                                  const date = e.target.value;
                                  const currentTime = field.value ? field.value.split('T')[1] || '00:00' : '00:00';
                                  field.onChange(date ? `${date}T${currentTime}` : '');
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="endsAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End time (CDT)</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                value={field.value ? field.value.split('T')[1] || '' : ''}
                                onChange={(e) => {
                                  const time = e.target.value;
                                  const currentDate = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                  field.onChange(time ? `${currentDate}T${time}` : '');
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="text-lg font-medium">
                        {form.watch("method") === "discount_code" && form.watch("code") 
                          ? form.watch("code")
                          : form.watch("method") === "automatic_discount" && form.watch("title")
                          ? form.watch("title") 
                          : form.watch("method") === "discount_code" 
                          ? "No discount code yet"
                          : "No title yet"
                        }
                      </h3>
                      {form.watch("method") === "discount_code" && (
                        <p className="text-sm text-gray-500 mt-1">Code</p>
                      )}
                      {form.watch("method") === "automatic_discount" && (
                        <p className="text-sm text-gray-500 mt-1">Automatic</p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Type</label>
                    <div className="space-y-2 mt-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">{getProductTypeCategory()}</Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{getDiscountTypeTitle()}</Badge>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium">Details</label>
                    <ul className="text-sm text-gray-600 dark:text-gray-300 mt-1 space-y-1">
                      <li>• For Online Store</li>
                      <li>• {form.watch("minimumRequirement") === "no_minimum" ? "No minimum purchase requirement" : "Has minimum purchase requirement"}</li>
                      <li>• {form.watch("eligibility") === "all_customers" ? "All customers" : "Specific customers"}</li>
                      <li>• {form.watch("shippingCountries") === "all_countries" ? "All countries" : "Selected countries"}</li>
                      <li>• {form.watch("totalUsageLimit") ? `${form.watch("totalUsageLimit")} use limit` : "No usage limits"}</li>
                      <li>• {form.watch("combineWithOtherDiscounts") ? "Can combine with other discounts" : "Can't combine with other discounts"}</li>
                      <li>• {form.watch("startsAt") ? "Scheduled activation" : "Active from today"}</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Sales channel access</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-sm">
                        Allow discount to be featured on selected channels
                      </label>
                    </div>
                    <Checkbox
                      checked={form.watch("salesChannelAccess")}
                      onCheckedChange={(checked) => form.setValue("salesChannelAccess", !!checked)}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/admin/discounts")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createDiscountMutation.isPending}
            >
              {createDiscountMutation.isPending ? "Creating..." : "Save discount"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Customers</DialogTitle>
            <DialogDescription>
              Choose customers to apply this discount to. You can search and filter customers below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            <div className="pb-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search customers by name or email..."
                  value={customerSearchTerm}
                  onChange={(e) => setCustomerSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {form.watch("selectedCustomers").length > 0 && (
              <div className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md my-3">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {form.watch("selectedCustomers").length} customer(s) selected
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2 p-2">
                {customers
                  .filter((customer: any) =>
                    customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                    customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                  )
                  .map((customer: any) => {
                    const isSelected = form.watch("selectedCustomers").includes(customer.id);
                    return (
                      <div
                        key={customer.id}
                        className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                        onClick={() => {
                          const selectedCustomers = form.getValues("selectedCustomers");
                          if (selectedCustomers.includes(customer.id)) {
                            form.setValue(
                              "selectedCustomers",
                              selectedCustomers.filter((id: number) => id !== customer.id)
                            );
                          } else {
                            form.setValue("selectedCustomers", [...selectedCustomers, customer.id]);
                          }
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          onChange={() => {}}
                          className="mr-3"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h3 className="font-medium text-sm truncate">{customer.name}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {customer.email}
                                </span>
                                {customer.totalSpent && (
                                  <span className="text-xs font-medium text-green-600 dark:text-green-400">
                                    Total: HK${customer.totalSpent}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {customer.phone && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                              Phone: {customer.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>

              {customers.filter((customer: any) =>
                customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
              ).length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No customers found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                    {customerSearchTerm 
                      ? "Try adjusting your search terms or browse all customers."
                      : "No customers available to select."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCustomerBrowseDialog(false);
                setCustomerSearchTerm("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => {
              setShowCustomerBrowseDialog(false);
              setCustomerSearchTerm("");
            }}>
              Confirm Selection ({form.watch("selectedCustomers").length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Country Browse Dialog */}
      <Dialog open={showCountryBrowseDialog} onOpenChange={setShowCountryBrowseDialog}>
        <DialogContent className="max-w-[620px] max-h-[80vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle>Add countries</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search countries"
                className="pl-10"
                value={countrySearchTerm}
                onChange={(e) => setCountrySearchTerm(e.target.value)}
              />
            </div>

            {/* Countries List */}
            <div className="max-h-[400px] overflow-y-auto">
              <div className="space-y-1">
                {filteredCountries.length > 0 ? (
                  filteredCountries.map((country: any) => {
                    const isSelected = form.getValues("selectedCountries")?.includes(country.name) || false;
                    
                    return (
                      <div
                        key={country.code}
                        className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-md cursor-pointer"
                        onClick={() => handleCountrySelect(country.name)}
                      >
                        <Checkbox
                          checked={isSelected}
                          onChange={() => handleCountrySelect(country.name)}
                        />
                        <span className="text-xl">{country.flag}</span>
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                          {country.name}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <Search className="h-12 w-12 text-gray-400 mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                      No countries found
                    </h3>
                    <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                      {countrySearchTerm 
                        ? "Try adjusting your search terms."
                        : "No countries available from your configured markets."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setShowCountryBrowseDialog(false);
                setCountrySearchTerm("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleCountryBrowseConfirm}>
              Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}