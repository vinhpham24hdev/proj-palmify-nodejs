import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import type { InsertDiscount, Discount } from "@shared/schema";
import { ArrowLeft, Search, X, Package, Filter, Users, Copy, Globe } from "lucide-react";
import { z } from "zod";

// Schema for Buy X Get Y discount
const buyXGetYSchema = z.object({
  method: z.enum(["discount_code", "automatic_discount"]),
  code: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  customerBuysType: z.enum(["minimum_quantity", "minimum_amount"]).default("minimum_quantity"),
  customerBuysQuantity: z.number().min(1),
  customerBuysAmount: z.number().optional(),
  customerBuysAppliesTo: z.enum(["specific_products", "specific_collections"]).default("specific_products"),
  customerBuysProducts: z.array(z.number()).optional(),
  customerBuysCollections: z.array(z.number()).optional(),
  customerGetsQuantity: z.number().min(1),
  customerGetsAppliesTo: z.enum(["specific_products", "specific_collections"]).default("specific_products"),
  customerGetsProducts: z.array(z.number()).optional(),
  customerGetsCollections: z.array(z.number()).optional(),
  getValueType: z.enum(["percentage", "amount_off", "free"]),
  getValueAmount: z.number().optional(),
  eligibility: z.enum(["all_customers", "specific_customers", "first_time_registration"]),
  selectedCustomers: z.array(z.string()).optional(),
  validDays: z.number().min(1, "Valid days must be at least 1").max(365, "Valid days cannot exceed 365").optional(),
  
  // Birthday coupon fields
  isBirthdayCoupon: z.boolean().default(false),
  validDaysBeforeBirthday: z.number().min(0, "Valid days before birthday must be at least 0").max(365, "Valid days before birthday cannot exceed 365").optional(),
  validDaysAfterBirthday: z.number().min(0, "Valid days after birthday must be at least 0").max(365, "Valid days after birthday cannot exceed 365").optional(),

  limitTotalUses: z.boolean(),
  totalUsageLimit: z.number().optional(),
  limitOnePerCustomer: z.boolean(),
  limitUsesPerOrder: z.boolean(),
  maxUsesPerOrder: z.number().optional(),
  combineWithProductDiscounts: z.boolean(),
  combineWithOrderDiscounts: z.boolean(),
  combineWithShippingDiscounts: z.boolean(),
  salesChannelAccess: z.boolean(),
  startsAt: z.string(),
  expiresAt: z.string().optional(),
});

type BuyXGetYForm = z.infer<typeof buyXGetYSchema>;

interface BuyXGetYFormProps {
  mode: 'create' | 'edit';
  discountId?: string;
  onCancel: () => void;
}

export default function BuyXGetYForm({ mode, discountId, onCancel }: BuyXGetYFormProps) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Browser states
  const [showCustomerBuysBrowser, setShowCustomerBuysBrowser] = useState(false);
  const [showCustomerGetsBrowser, setShowCustomerGetsBrowser] = useState(false);
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  
  // Search states
  const [modalBuysProductSearch, setModalBuysProductSearch] = useState("");
  const [modalGetsProductSearch, setModalGetsProductSearch] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  
  // Selection states
  const [selectedBuysProducts, setSelectedBuysProducts] = useState<number[]>([]);
  const [selectedGetsProducts, setSelectedGetsProducts] = useState<number[]>([]);

  // Fetch existing discount data for edit mode
  const { data: discount, isLoading } = useQuery<Discount>({
    queryKey: [`/api/discounts/${discountId}`],
    enabled: mode === 'edit' && !!discountId,
  });

  // Form setup
  const form = useForm<BuyXGetYForm>({
    resolver: zodResolver(buyXGetYSchema),
    defaultValues: {
      method: "discount_code",
      customerBuysType: "minimum_quantity",
      customerBuysQuantity: 1,
      customerBuysAmount: undefined,
      customerBuysAppliesTo: "specific_products",
      customerBuysProducts: [] as number[],
      customerBuysCollections: [] as number[],
      customerGetsQuantity: 1,
      customerGetsAppliesTo: "specific_products",
      customerGetsProducts: [] as number[],
      customerGetsCollections: [] as number[],
      getValueType: "percentage",
      getValueAmount: 0,
      eligibility: "all_customers",
      selectedCustomers: [] as string[],
      validDays: undefined,
      isBirthdayCoupon: false,
      validDaysBeforeBirthday: undefined,
      validDaysAfterBirthday: undefined,

      limitTotalUses: false,
      limitOnePerCustomer: false,
      limitUsesPerOrder: false,
      maxUsesPerOrder: undefined,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
    },
  });

  // Data queries
  const { data: productsData } = useQuery<{ products: any[] }>({
    queryKey: ["/api/products"],
  });
  const products = productsData?.products || [];

  const { data: collections = [] } = useQuery<any[]>({
    queryKey: ["/api/collections"],
  });

  const { data: customersResponse } = useQuery({
    queryKey: ["/api/customers"],
  });
  
  const customers = (customersResponse as any)?.customers || [];

  // Populate form with existing data in edit mode
  useEffect(() => {
    if (mode === 'edit' && discount) {
      console.log("Populating form with discount data:", discount);
      
      // Map database fields to form fields based on the actual API response structure
      const discountData = discount as any;
      
      form.reset({
        method: discount.code ? "discount_code" : "automatic_discount",
        code: discount.code || "",
        title: discount.name || "",
        description: discount.description || "",
        
        // Map customerBuys and customerBuysValue
        customerBuysType: discountData.customerBuys === "minimum_amount" ? "minimum_amount" : "minimum_quantity",
        customerBuysQuantity: discountData.customerBuys === "minimum_quantity" ? discountData.customerBuysValue || 1 : 1,
        customerBuysAmount: discountData.customerBuys === "minimum_amount" ? discountData.customerBuysValue : undefined,
        customerBuysAppliesTo: "specific_products", // Default to products
        customerBuysProducts: discountData.eligibleProductIds || [],
        customerBuysCollections: [],
        
        // Map customerGetsValue to customerGetsQuantity
        customerGetsQuantity: 1, // Default value
        customerGetsAppliesTo: "specific_products", // Default to products
        customerGetsProducts: discountData.customerGetsProductIds || [],
        customerGetsCollections: [],
        
        // Map discount value based on customerGets field
        getValueType: discountData.customerGets === "percentage_off" ? "percentage" : 
                     discountData.customerGets === "amount_off" ? "amount_off" : "free",
        getValueAmount: discountData.customerGetsValue || 0,
        
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                   discount.customerEligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        selectedCustomers: (discount.eligibleCustomerIds as string[]) || [],
        validDays: discount.validDays || undefined,
        isBirthdayCoupon: (discount as any).isBirthdayCoupon || false,
        validDaysBeforeBirthday: (discount as any).validDaysBeforeBirthday || undefined,
        validDaysAfterBirthday: (discount as any).validDaysAfterBirthday || undefined,

        limitTotalUses: !!discount.usageLimit,
        totalUsageLimit: discount.usageLimit || undefined,
        limitOnePerCustomer: !!(discount as any).usageLimitPerCustomer,
        limitUsesPerOrder: !!discount.maxUsesPerOrder,
        maxUsesPerOrder: discount.maxUsesPerOrder || undefined,
        combineWithProductDiscounts: discount.combineWithProductDiscounts || false,
        combineWithOrderDiscounts: discount.combineWithOrderDiscounts || false,
        combineWithShippingDiscounts: discount.combineWithShippingDiscounts || false,
        salesChannelAccess: discount.isActive !== false,
        startsAt: discount.startsAt ? 
          new Date(new Date(discount.startsAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : 
          new Date().toISOString().split('T')[0] + 'T00:00',
        expiresAt: discount.expiresAt ? 
          new Date(new Date(discount.expiresAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : 
          undefined,
      });
    }
  }, [discount, form, mode]);

  const watchedValues = form.watch();
  const customerBuysType = form.watch("customerBuysType");
  const limitTotalUses = form.watch("limitTotalUses");
  const limitOnePerCustomer = form.watch("limitOnePerCustomer");
  const limitUsesPerOrder = form.watch("limitUsesPerOrder");

  // Create/Update mutation
  const createMutation = useMutation({
    mutationFn: async (data: BuyXGetYForm) => {
      // Validate required fields before submission
      if (data.method === "discount_code" && (!data.code || data.code.trim() === "")) {
        throw new Error("Discount code is required");
      }
      if (data.method === "automatic_discount" && (!data.title || data.title.trim() === "")) {
        throw new Error("Title is required");
      }

      const discountData: Partial<InsertDiscount> = {
        code: data.method === "discount_code" ? data.code : undefined,
        name: data.method === "discount_code" ? data.code : data.title,
        description: data.description,
        category: "buy_x_get_y",
        type: data.getValueType === "percentage" ? "percentage" : "fixed_amount",
        value: data.getValueAmount || 0,
        appliesTo: "specific_products" as const,
        minimumOrderAmount: undefined,
        usageLimit: data.limitTotalUses ? data.totalUsageLimit : undefined,
        usageLimitPerCustomer: data.limitOnePerCustomer ? 1 : undefined,
        isActive: true,
        customerEligibility: data.eligibility === "all_customers" ? "all" : 
                         data.eligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        eligibleCustomerIds: data.eligibility === "specific_customers" ? data.selectedCustomers : undefined,
        isFirstTimeCustomerOnly: data.eligibility === "first_time_registration",
        validDays: data.eligibility === "first_time_registration" ? data.validDays : undefined,
        isBirthdayCoupon: data.isBirthdayCoupon,
        validDaysBeforeBirthday: data.isBirthdayCoupon ? data.validDaysBeforeBirthday : undefined,
        validDaysAfterBirthday: data.isBirthdayCoupon ? data.validDaysAfterBirthday : undefined,
        combinable: data.combineWithProductDiscounts || data.combineWithOrderDiscounts || data.combineWithShippingDiscounts,
        combineWithProductDiscounts: data.combineWithProductDiscounts,
        combineWithOrderDiscounts: data.combineWithOrderDiscounts,
        combineWithShippingDiscounts: data.combineWithShippingDiscounts,
        startsAt: data.startsAt ? new Date(data.startsAt) : undefined,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
        // Buy X Get Y specific fields using existing schema
        customerBuys: data.customerBuysType,
        customerBuysValue: data.customerBuysType === "minimum_quantity" ? data.customerBuysQuantity : data.customerBuysAmount,
        customerGets: data.getValueType === "percentage" ? "percentage_off" : data.getValueType === "amount_off" ? "amount_off" : "free",
        customerGetsValue: data.getValueAmount,
        customerGetsProductIds: data.customerGetsAppliesTo === "specific_products" ? data.customerGetsProducts : undefined,
        maxUsesPerOrder: data.limitUsesPerOrder ? data.maxUsesPerOrder : undefined,
        eligibleProductIds: data.customerBuysAppliesTo === "specific_products" ? data.customerBuysProducts : undefined,
        eligibleCollectionIds: data.customerBuysAppliesTo === "specific_collections" ? data.customerBuysCollections : 
                               data.customerGetsAppliesTo === "specific_collections" ? data.customerGetsCollections : undefined,
      };

      if (mode === 'edit' && discountId) {
        return apiRequest(`/api/discounts/${discountId}`, "PUT", discountData);
      } else {
        return apiRequest("/api/discounts", "POST", discountData);
      }
    },
    onSuccess: () => {
      // Invalidate all discount-related queries
      queryClient.invalidateQueries({ 
        predicate: (query) => {
          return Array.isArray(query.queryKey) && 
                 query.queryKey.length > 0 && 
                 typeof query.queryKey[0] === 'string' && 
                 query.queryKey[0].includes('/api/discounts');
        }
      });
      if (mode === 'edit' && discountId) {
        queryClient.invalidateQueries({ queryKey: [`/api/discounts/${discountId}`] });
      }
      toast({
        title: `Discount ${mode === 'edit' ? 'updated' : 'created'}`,
        description: `Buy X get Y discount has been ${mode === 'edit' ? 'updated' : 'created'} successfully.`,
      });
      setLocation("/admin/discounts");
    },
    onError: (error) => {
      console.error(`Error ${mode === 'edit' ? 'updating' : 'creating'} discount:`, error);
      toast({
        title: "Error",
        description: `Failed to ${mode === 'edit' ? 'update' : 'create'} discount. Please try again.`,
        variant: "destructive",
      });
    },
  });

  const getDiscountTypeTitle = () => {
    return "Buy X get Y";
  };

  const getProductTypeCategory = () => {
    return "Product Discount";
  };

  const getCombinationText = () => {
    const combinations = [];
    if (watchedValues.combineWithProductDiscounts) combinations.push("product discounts");
    if (watchedValues.combineWithOrderDiscounts) combinations.push("order discounts");
    if (watchedValues.combineWithShippingDiscounts) combinations.push("shipping discounts");
    
    if (combinations.length === 0) return "Can't combine with other discounts";
    if (combinations.length === 1) return `Can combine with ${combinations[0]}`;
    if (combinations.length === 2) return `Can combine with ${combinations[0]} and ${combinations[1]}`;
    return `Can combine with ${combinations[0]}, ${combinations[1]}, and ${combinations[2]}`;
  };

  if (mode === 'edit' && isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>
        <h1 className="text-2xl font-bold">
          {mode === 'edit' ? 'Edit' : 'Create'} Buy X get Y discount
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => createMutation.mutate(data))} className="space-y-6">
              {/* Method */}
              <Card>
                <CardHeader>
                  <CardTitle>{getDiscountTypeTitle()}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <FormLabel>Method</FormLabel>
                    <div className="flex items-center gap-8 mt-2">
                      <div className="flex items-center space-x-2">
                        <FormField
                          control={form.control}
                          name="method"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <input
                                  type="radio"
                                  value="discount_code"
                                  checked={field.value === "discount_code"}
                                  onChange={() => field.onChange("discount_code")}
                                  disabled={mode === 'edit'}
                                  className="w-4 h-4"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <label className={`text-sm font-medium ${mode === 'edit' ? 'text-gray-400' : ''}`}>
                          Discount code
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <FormField
                          control={form.control}
                          name="method"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <input
                                  type="radio"
                                  value="automatic_discount"
                                  checked={field.value === "automatic_discount"}
                                  onChange={() => field.onChange("automatic_discount")}
                                  disabled={mode === 'edit'}
                                  className="w-4 h-4"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <label className={`text-sm font-medium ${mode === 'edit' ? 'text-gray-400' : ''}`}>
                          Automatic discount
                        </label>
                      </div>
                    </div>
                  </div>

                  {watchedValues.method === "discount_code" && (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel>Discount Code</FormLabel>
                            <Button
                              type="button"
                              variant="link"
                              className="text-blue-600 text-sm p-0 h-auto"
                              onClick={() => {
                                const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
                                field.onChange(randomCode);
                                toast({
                                  title: "Random code generated",
                                  description: `Generated code: ${randomCode}`,
                                });
                              }}
                            >
                              Generate random code
                            </Button>
                          </div>
                          <FormControl>
                            <Input 
                              placeholder="" 
                              {...field} 
                              required={watchedValues.method === "discount_code"}
                            />
                          </FormControl>
                          <p className="text-sm text-gray-500 mt-1">
                            Customers must enter this code at checkout.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {watchedValues.method === "automatic_discount" && (
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="" 
                              {...field} 
                              required={watchedValues.method === "automatic_discount"}
                            />
                          </FormControl>
                          <p className="text-sm text-gray-500 mt-1">
                            Customers will see this in their cart and at checkout.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Customer buys */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer buys</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Customer buys type selection */}
                  <FormField
                    control={form.control}
                    name="customerBuysType"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_quantity"
                              value="minimum_quantity"
                              checked={field.value === "minimum_quantity"}
                              onChange={() => field.onChange("minimum_quantity")}
                              className="h-4 w-4 text-blue-600"
                            />
                            <label htmlFor="minimum_quantity" className="text-sm font-medium cursor-pointer">
                              Minimum quantity of items
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_amount"
                              value="minimum_amount"
                              checked={field.value === "minimum_amount"}
                              onChange={() => field.onChange("minimum_amount")}
                              className="h-4 w-4 text-blue-600"
                            />
                            <label htmlFor="minimum_amount" className="text-sm font-medium cursor-pointer">
                              Minimum purchase amount
                            </label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Quantity/Amount and Any items from */}
                  <div className="flex gap-4 items-end">
                    {watchedValues.customerBuysType === "minimum_quantity" ? (
                      <FormField
                        control={form.control}
                        name="customerBuysQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                className="w-32"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name="customerBuysAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Amount</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                className="w-32"
                                placeholder="0.00"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                    <div className="flex-1">
                      <label className="text-sm font-medium mb-2 block">Any items from</label>
                      <FormField
                        control={form.control}
                        name="customerBuysAppliesTo"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="specific_products">Specific products</SelectItem>
                                  <SelectItem value="specific_collections">Specific collections</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Search and Browse */}
                  <div className="flex gap-2">
                    <Input
                      placeholder={watchedValues.customerBuysAppliesTo === "specific_collections" ? "Search collections" : "Search products"}
                      className="flex-1"
                      readOnly
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCustomerBuysBrowser(true)}
                    >
                      Browse
                    </Button>
                  </div>

                  {/* Selected Products/Collections Display */}
                  {watchedValues.customerBuysAppliesTo === "specific_products" && watchedValues.customerBuysProducts && watchedValues.customerBuysProducts.length > 0 && (
                    <div className="mt-3">
                      <label className="text-sm font-medium mb-2 block">Selected products ({watchedValues.customerBuysProducts.length})</label>
                      <div className="flex flex-wrap gap-2">
                        {watchedValues.customerBuysProducts.map((productId) => {
                          const product = products?.find(p => p.id === productId);
                          return (
                            <div key={productId} className="inline-flex items-center gap-2 px-2 py-1 bg-blue-50 text-blue-700 rounded text-sm">
                              {product?.name || `Product ${productId}`}
                              <button
                                type="button"
                                onClick={() => {
                                  const currentProducts = form.getValues("customerBuysProducts") || [];
                                  form.setValue("customerBuysProducts", currentProducts.filter(id => id !== productId));
                                }}
                                className="text-blue-500 hover:text-blue-700"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {watchedValues.customerBuysAppliesTo === "specific_collections" && watchedValues.customerBuysCollections && watchedValues.customerBuysCollections.length > 0 && (
                    <div className="mt-3">
                      <label className="text-sm font-medium mb-2 block">Selected collections ({watchedValues.customerBuysCollections.length})</label>
                      <div className="flex flex-wrap gap-2">
                        {watchedValues.customerBuysCollections.map((collectionId) => {
                          const collection = collections?.find(c => c.id === collectionId);
                          return (
                            <div key={collectionId} className="inline-flex items-center gap-2 px-2 py-1 bg-green-50 text-green-700 rounded text-sm">
                              {collection?.name || `Collection ${collectionId}`}
                              <button
                                type="button"
                                onClick={() => {
                                  const currentCollections = form.getValues("customerBuysCollections") || [];
                                  form.setValue("customerBuysCollections", currentCollections.filter(id => id !== collectionId));
                                }}
                                className="text-green-500 hover:text-green-700"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Customer gets */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer gets</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-600 mb-4">
                    Customers must add the quantity of items specified below to their cart.
                  </p>
                  
                  {/* Quantity and Any items from */}
                  <div className="flex gap-4 items-end">
                    <FormField
                      control={form.control}
                      name="customerGetsQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              className="w-32"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex-1">
                      <label className="text-sm font-medium mb-2 block">Any items from</label>
                      <FormField
                        control={form.control}
                        name="customerGetsAppliesTo"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Select value={field.value} onValueChange={field.onChange}>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select type" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="specific_products">Specific products</SelectItem>
                                  <SelectItem value="specific_collections">Specific collections</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  {/* Search and Browse */}
                  <div className="flex gap-2">
                    <Input
                      placeholder={watchedValues.customerGetsAppliesTo === "specific_collections" ? "Search collections" : "Search products"}
                      className="flex-1"
                      readOnly
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowCustomerGetsBrowser(true)}
                    >
                      Browse
                    </Button>
                  </div>

                  {/* Selected Products/Collections Display */}
                  {watchedValues.customerGetsAppliesTo === "specific_products" && watchedValues.customerGetsProducts && watchedValues.customerGetsProducts.length > 0 && (
                    <div className="mt-3">
                      <label className="text-sm font-medium mb-2 block">Selected products ({watchedValues.customerGetsProducts.length})</label>
                      <div className="flex flex-wrap gap-2">
                        {watchedValues.customerGetsProducts.map((productId) => {
                          const product = products?.find(p => p.id === productId);
                          return (
                            <div key={productId} className="inline-flex items-center gap-2 px-2 py-1 bg-purple-50 text-purple-700 rounded text-sm">
                              {product?.name || `Product ${productId}`}
                              <button
                                type="button"
                                onClick={() => {
                                  const currentProducts = form.getValues("customerGetsProducts") || [];
                                  form.setValue("customerGetsProducts", currentProducts.filter(id => id !== productId));
                                }}
                                className="text-purple-500 hover:text-purple-700"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {watchedValues.customerGetsAppliesTo === "specific_collections" && watchedValues.customerGetsCollections && watchedValues.customerGetsCollections.length > 0 && (
                    <div className="mt-3">
                      <label className="text-sm font-medium mb-2 block">Selected collections ({watchedValues.customerGetsCollections.length})</label>
                      <div className="flex flex-wrap gap-2">
                        {watchedValues.customerGetsCollections.map((collectionId) => {
                          const collection = collections?.find(c => c.id === collectionId);
                          return (
                            <div key={collectionId} className="inline-flex items-center gap-2 px-2 py-1 bg-orange-50 text-orange-700 rounded text-sm">
                              {collection?.name || `Collection ${collectionId}`}
                              <button
                                type="button"
                                onClick={() => {
                                  const currentCollections = form.getValues("customerGetsCollections") || [];
                                  form.setValue("customerGetsCollections", currentCollections.filter(id => id !== collectionId));
                                }}
                                className="text-orange-500 hover:text-orange-700"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* At a discounted value */}
                  <div>
                    <FormLabel>At a discounted value</FormLabel>
                    <div className="space-y-3 mt-2">
                      <div className="flex items-center space-x-2">
                        <FormField
                          control={form.control}
                          name="getValueType"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <input
                                  type="radio"
                                  value="percentage"
                                  checked={field.value === "percentage"}
                                  onChange={() => field.onChange("percentage")}
                                  className="w-4 h-4"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <label className="text-sm font-medium">Percentage</label>
                        {watchedValues.getValueType === "percentage" && (
                          <FormField
                            control={form.control}
                            name="getValueAmount"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <div className="relative ml-4">
                                    <Input
                                      type="number"
                                      min="0"
                                      max="100"
                                      step="1"
                                      className="w-20 pr-6"
                                      {...field}
                                      value={field.value || ""}
                                      onChange={(e) => field.onChange(Number(e.target.value))}
                                    />
                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 text-sm">%</span>
                                  </div>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <FormField
                            control={form.control}
                            name="getValueType"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <input
                                    type="radio"
                                    value="amount_off"
                                    checked={field.value === "amount_off"}
                                    onChange={() => field.onChange("amount_off")}
                                    className="w-4 h-4"
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                          <label className="text-sm font-medium">Amount off each</label>
                        </div>
                        {watchedValues.getValueType === "amount_off" && (
                          <div className="ml-6">
                            <FormField
                              control={form.control}
                              name="getValueAmount"
                              render={({ field }) => (
                                <FormItem>
                                  <FormControl>
                                    <div className="relative">
                                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                                      <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        className="w-48 pl-8"
                                        placeholder="0.00"
                                        {...field}
                                        value={field.value || ""}
                                        onChange={(e) => field.onChange(Number(e.target.value))}
                                      />
                                    </div>
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <p className="text-sm text-gray-500 mt-2">
                              For multiple quantities, the discount amount will be taken off each Y item.
                            </p>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        <FormField
                          control={form.control}
                          name="getValueType"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <input
                                  type="radio"
                                  value="free"
                                  checked={field.value === "free"}
                                  onChange={() => field.onChange("free")}
                                  className="w-4 h-4"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                        <label className="text-sm font-medium">Free</label>
                      </div>
                    </div>
                  </div>

                  {/* Set a maximum number of uses per order */}
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="limitUsesPerOrder"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <input
                                type="checkbox"
                                checked={field.value}
                                onChange={(e) => field.onChange(e.target.checked)}
                                className="w-4 h-4"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <label className="text-sm font-medium">Set a maximum number of uses per order</label>
                    </div>
                    {limitUsesPerOrder && (
                      <div className="ml-6">
                        <FormField
                          control={form.control}
                          name="maxUsesPerOrder"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="1"
                                  className="w-32"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {!watchedValues.maxUsesPerOrder && (
                          <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                            <span className="inline-block w-4 h-4 text-center leading-4 bg-red-100 rounded-full text-xs">!</span>
                            Maximum number of uses per order can't be blank
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Customer eligibility */}
              <Card>
                <CardHeader>
                  <CardTitle>Customer eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="eligibility"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="all_customers"
                                checked={field.value === "all_customers"}
                                onChange={() => field.onChange("all_customers")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">All customers</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="specific_customers"
                                checked={field.value === "specific_customers"}
                                onChange={() => field.onChange("specific_customers")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">Specific customers</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="first_time_registration"
                                checked={field.value === "first_time_registration"}
                                onChange={() => field.onChange("first_time_registration")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">First time Registration</label>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedValues.eligibility === "specific_customers" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCustomerBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                        {(watchedValues.selectedCustomers?.length || 0) > 0 && (
                          <span className="text-sm text-gray-600">
                            {watchedValues.selectedCustomers?.length} customer{(watchedValues.selectedCustomers?.length || 0) !== 1 ? 's' : ''} selected
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {watchedValues.eligibility === "first_time_registration" && (
                    <FormField
                      control={form.control}
                      name="validDays"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Valid Days</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              max="365"
                              placeholder="Enter valid days (1-365)"
                              className="w-[200px]"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(Number(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <p className="text-sm text-gray-500">
                            Number of days after customer registration when this discount is valid.
                          </p>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Birthday Coupon Section */}
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="isBirthdayCoupon"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                          <FormControl>
                            <input
                              type="checkbox"
                              checked={field.value}
                              onChange={field.onChange}
                              className="w-4 h-4 mt-1"
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <label className="text-sm font-medium">Birthday Coupon</label>
                            <p className="text-xs text-muted-foreground">
                              This discount will be available to customers around their birthday
                            </p>
                          </div>
                        </FormItem>
                      )}
                    />

                    {watchedValues.isBirthdayCoupon && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 ml-7">
                        <FormField
                          control={form.control}
                          name="validDaysBeforeBirthday"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Valid days before birthday</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="e.g., 7"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <p className="text-xs text-muted-foreground">
                                How many days before the customer's birthday the coupon should be shown
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="validDaysAfterBirthday"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Valid days after birthday</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="e.g., 30"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                                />
                              </FormControl>
                              <p className="text-xs text-muted-foreground">
                                How many days after the customer's birthday the coupon should still be valid
                              </p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>



              {/* Maximum discount uses */}
              <Card>
                <CardHeader>
                  <CardTitle>Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <FormField
                    control={form.control}
                    name="limitTotalUses"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            id="limitTotalUses"
                            checked={field.value === true}
                            onCheckedChange={(checked) => {
                              field.onChange(checked === true);
                            }}
                          />
                        </FormControl>
                        <FormLabel 
                          htmlFor="limitTotalUses"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          Limit number of times this discount can be used in total
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                  
                  {watchedValues.limitTotalUses && (
                    <div className="ml-6 mt-3">
                      <FormField
                        control={form.control}
                        name="totalUsageLimit"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm text-gray-600">Number of uses</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                placeholder="Enter number of uses"
                                className="w-[200px]"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="limitOnePerCustomer"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-2 space-y-0">
                        <FormControl>
                          <Checkbox
                            id="limitOnePerCustomer"
                            checked={field.value === true}
                            onCheckedChange={(checked) => {
                              field.onChange(checked === true);
                            }}
                          />
                        </FormControl>
                        <FormLabel 
                          htmlFor="limitOnePerCustomer"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                          Limit to one use per customer
                        </FormLabel>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Combinations */}
              <Card>
                <CardHeader>
                  <CardTitle>Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithProductDiscounts"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <div>
                      <label className="font-medium">Product discounts</label>
                      {watchedValues.combineWithProductDiscounts && (
                        <p className="text-sm text-gray-600">
                          This discount can be combined with product discounts.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithOrderDiscounts"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <div>
                      <label className="font-medium">Order discounts</label>
                      {watchedValues.combineWithOrderDiscounts && (
                        <p className="text-sm text-gray-600">
                          This discount can be combined with order discounts.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithShippingDiscounts"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    <div>
                      <label className="font-medium">Shipping discounts</label>
                      {watchedValues.combineWithShippingDiscounts && (
                        <p className="text-sm text-gray-600">
                          This discount can be combined with shipping discounts.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-sm text-gray-600 pt-2">
                    {getCombinationText()}
                  </div>
                </CardContent>
              </Card>

              {/* Active dates */}
              <Card>
                <CardHeader>
                  <CardTitle>Active dates</CardTitle>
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
                                const timeValue = field.value ? field.value.split('T')[1] || '00:00' : '00:00';
                                field.onChange(e.target.value + 'T' + timeValue);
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
                          <FormLabel>Start time (GMT+7)</FormLabel>
                          <FormControl>
                            <Input
                              type="time"
                              {...field}
                              value={field.value ? field.value.split('T')[1]?.substring(0, 5) || '00:00' : '00:00'}
                              onChange={(e) => {
                                const dateValue = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                field.onChange(dateValue + 'T' + e.target.value);
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="setEndDate"
                      checked={!!watchedValues.expiresAt}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          const today = new Date();
                          today.setDate(today.getDate() + 1);
                          form.setValue('expiresAt', today.toISOString().split('T')[0] + 'T23:59');
                        } else {
                          form.setValue('expiresAt', undefined);
                        }
                      }}
                    />
                    <label htmlFor="setEndDate" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer">
                      Set end date
                    </label>
                  </div>

                  {watchedValues.expiresAt && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="expiresAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End date</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? field.value.split('T')[0] : ''}
                                onChange={(e) => {
                                  const timeValue = field.value ? field.value.split('T')[1] || '23:59' : '23:59';
                                  field.onChange(e.target.value + 'T' + timeValue);
                                }}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="expiresAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End time (GMT+7)</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                {...field}
                                value={field.value ? field.value.split('T')[1]?.substring(0, 5) || '23:59' : '23:59'}
                                onChange={(e) => {
                                  const dateValue = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                  field.onChange(dateValue + 'T' + e.target.value);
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

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending}
                >
                  {createMutation.isPending ? "Saving..." : mode === 'edit' ? "Update discount" : "Save discount"}
                </Button>
              </div>
            </form>
          </Form>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-6">
          {/* Summary */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-semibold">
                    {watchedValues.method === "discount_code" 
                      ? (watchedValues.code || "No discount code yet")
                      : (watchedValues.title || "No title yet")
                    }
                  </span>
                  {(watchedValues.method === "discount_code" && watchedValues.code) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        navigator.clipboard.writeText(watchedValues.code || "");
                        toast({
                          title: "Copied to clipboard",
                          description: "Discount code copied to clipboard",
                        });
                      }}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {watchedValues.method === "discount_code" ? "Code" : "Automatic"}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Type */}
              <div>
                <h4 className="font-medium mb-2">Type</h4>
                <div className="flex flex-col gap-2">
                  <Badge variant="outline" className="w-fit">
                    {getProductTypeCategory()}
                  </Badge>
                  <Badge variant="secondary" className="w-fit">
                    {getDiscountTypeTitle()}
                  </Badge>
                </div>
              </div>

              {/* Details */}
              <div>
                <h4 className="font-medium mb-2">Details</h4>
                <ul className="text-sm text-gray-600 space-y-1">
                  <li>• Buy {watchedValues.customerBuysQuantity} get {watchedValues.customerGetsQuantity} {watchedValues.getValueType === "free" ? "free" : `${watchedValues.getValueAmount}% off`}</li>
                  
                  <li>• Applies to {watchedValues.customerBuysProducts?.length || 0} buy product{(watchedValues.customerBuysProducts?.length || 0) !== 1 ? 's' : ''}</li>
                  <li>• Get from {watchedValues.customerGetsProducts?.length || 0} get product{(watchedValues.customerGetsProducts?.length || 0) !== 1 ? 's' : ''}</li>
                  

                  
                  <li>• For {watchedValues.eligibility === "all_customers" ? "all customers" : `${watchedValues.selectedCustomers?.length || 0} specific customer${(watchedValues.selectedCustomers?.length || 0) !== 1 ? 's' : ''}`}</li>
                  
                  {watchedValues.limitTotalUses && watchedValues.totalUsageLimit && (
                    <li>• Limited to {watchedValues.totalUsageLimit} total uses</li>
                  )}
                  {watchedValues.limitOnePerCustomer && (
                    <li>• One use per customer</li>
                  )}
                  
                  <li>• {getCombinationText()}</li>
                  
                  {watchedValues.startsAt && (
                    <li>• Active from {new Date(watchedValues.startsAt).toLocaleDateString()}</li>
                  )}
                  {watchedValues.expiresAt && (
                    <li>• Until {new Date(watchedValues.expiresAt).toLocaleDateString()}</li>
                  )}
                </ul>
              </div>

              {/* Sales channels */}
              <div>
                <h4 className="font-medium mb-2">Sales channels</h4>
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-gray-500" />
                  <span className="text-sm">Online Store</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Customer Buys Browser - Products or Collections */}
      <Dialog open={showCustomerBuysBrowser} onOpenChange={setShowCustomerBuysBrowser}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {watchedValues.customerBuysAppliesTo === "specific_collections" 
                ? "Select collections customers must buy from"
                : "Select products customers must buy"
              }
            </DialogTitle>
            <DialogDescription>
              {watchedValues.customerBuysAppliesTo === "specific_collections"
                ? "Choose the collections that customers need to purchase from to qualify for this discount."
                : "Choose the products that customers need to purchase to qualify for this discount."
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={modalBuysProductSearch}
                onChange={(e) => setModalBuysProductSearch(e.target.value)}
                placeholder={watchedValues.customerBuysAppliesTo === "specific_collections" ? "Search collections..." : "Search products..."}
                className="pl-10"
              />
            </div>

            {/* Selection summary for products */}
            {watchedValues.customerBuysAppliesTo === "specific_products" && watchedValues.customerBuysProducts && watchedValues.customerBuysProducts.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.customerBuysProducts.length} product{watchedValues.customerBuysProducts.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            {/* Selection summary for collections */}
            {watchedValues.customerBuysAppliesTo === "specific_collections" && watchedValues.customerBuysCollections && watchedValues.customerBuysCollections.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.customerBuysCollections.length} collection{watchedValues.customerBuysCollections.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {/* Show products */}
              {watchedValues.customerBuysAppliesTo === "specific_products" && products
                .filter((product) =>
                  product.name.toLowerCase().includes(modalBuysProductSearch.toLowerCase())
                )
                .map((product) => (
                  <div
                    key={product.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      watchedValues.customerBuysProducts?.includes(product.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => {
                      const currentSelected = watchedValues.customerBuysProducts || [];
                      const isSelected = currentSelected.includes(product.id);
                      
                      if (isSelected) {
                        form.setValue("customerBuysProducts", currentSelected.filter(id => id !== product.id));
                      } else {
                        form.setValue("customerBuysProducts", [...currentSelected, product.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={watchedValues.customerBuysProducts?.includes(product.id) || false}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-400" />
                          <h4 className="font-medium text-sm">{product.name}</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{product.description}</p>
                        <p className="text-sm font-medium mt-1">${product.price}</p>
                      </div>
                    </div>
                  </div>
                ))}

              {/* Show collections */}
              {watchedValues.customerBuysAppliesTo === "specific_collections" && collections
                .filter((collection) =>
                  collection.name.toLowerCase().includes(modalBuysProductSearch.toLowerCase())
                )
                .map((collection) => (
                  <div
                    key={collection.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      watchedValues.customerBuysCollections?.includes(collection.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => {
                      const currentSelected = watchedValues.customerBuysCollections || [];
                      const isSelected = currentSelected.includes(collection.id);
                      
                      if (isSelected) {
                        form.setValue("customerBuysCollections", currentSelected.filter(id => id !== collection.id));
                      } else {
                        form.setValue("customerBuysCollections", [...currentSelected, collection.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={watchedValues.customerBuysCollections?.includes(collection.id) || false}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-400" />
                          <h4 className="font-medium text-sm">{collection.name}</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{collection.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCustomerBuysBrowser(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCustomerBuysBrowser(false);
                const selectedCount = watchedValues.customerBuysAppliesTo === "specific_collections" 
                  ? watchedValues.customerBuysCollections?.length || 0
                  : watchedValues.customerBuysProducts?.length || 0;
                const itemType = watchedValues.customerBuysAppliesTo === "specific_collections" ? "collections" : "products";
                toast({
                  title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} selected`,
                  description: `${selectedCount} ${itemType} selected for customer buys`,
                });
              }}
            >
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Gets Browser - Products or Collections */}
      <Dialog open={showCustomerGetsBrowser} onOpenChange={setShowCustomerGetsBrowser}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {watchedValues.customerGetsAppliesTo === "specific_collections" 
                ? "Select collections customers can get from"
                : "Select products customers can get"
              }
            </DialogTitle>
            <DialogDescription>
              {watchedValues.customerGetsAppliesTo === "specific_collections"
                ? "Choose the collections that customers can get items from at the discounted price."
                : "Choose the products that customers can get at the discounted price."
              }
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={modalGetsProductSearch}
                onChange={(e) => setModalGetsProductSearch(e.target.value)}
                placeholder={watchedValues.customerGetsAppliesTo === "specific_collections" ? "Search collections..." : "Search products..."}
                className="pl-10"
              />
            </div>

            {/* Selection summary for products */}
            {watchedValues.customerGetsAppliesTo === "specific_products" && watchedValues.customerGetsProducts && watchedValues.customerGetsProducts.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.customerGetsProducts.length} product{watchedValues.customerGetsProducts.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            {/* Selection summary for collections */}
            {watchedValues.customerGetsAppliesTo === "specific_collections" && watchedValues.customerGetsCollections && watchedValues.customerGetsCollections.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.customerGetsCollections.length} collection{watchedValues.customerGetsCollections.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {/* Show products */}
              {watchedValues.customerGetsAppliesTo === "specific_products" && products
                .filter((product) =>
                  product.name.toLowerCase().includes(modalGetsProductSearch.toLowerCase())
                )
                .map((product) => (
                  <div
                    key={product.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      watchedValues.customerGetsProducts?.includes(product.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => {
                      const currentSelected = watchedValues.customerGetsProducts || [];
                      const isSelected = currentSelected.includes(product.id);
                      
                      if (isSelected) {
                        form.setValue("customerGetsProducts", currentSelected.filter(id => id !== product.id));
                      } else {
                        form.setValue("customerGetsProducts", [...currentSelected, product.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={watchedValues.customerGetsProducts?.includes(product.id) || false}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-400" />
                          <h4 className="font-medium text-sm">{product.name}</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{product.description}</p>
                        <p className="text-sm font-medium mt-1">${product.price}</p>
                      </div>
                    </div>
                  </div>
                ))}

              {/* Show collections */}
              {watchedValues.customerGetsAppliesTo === "specific_collections" && collections
                .filter((collection) =>
                  collection.name.toLowerCase().includes(modalGetsProductSearch.toLowerCase())
                )
                .map((collection) => (
                  <div
                    key={collection.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      watchedValues.customerGetsCollections?.includes(collection.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => {
                      const currentSelected = watchedValues.customerGetsCollections || [];
                      const isSelected = currentSelected.includes(collection.id);
                      
                      if (isSelected) {
                        form.setValue("customerGetsCollections", currentSelected.filter(id => id !== collection.id));
                      } else {
                        form.setValue("customerGetsCollections", [...currentSelected, collection.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={watchedValues.customerGetsCollections?.includes(collection.id) || false}
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-400" />
                          <h4 className="font-medium text-sm">{collection.name}</h4>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{collection.description}</p>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCustomerGetsBrowser(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCustomerGetsBrowser(false);
                const selectedCount = watchedValues.customerGetsAppliesTo === "specific_collections" 
                  ? watchedValues.customerGetsCollections?.length || 0
                  : watchedValues.customerGetsProducts?.length || 0;
                const itemType = watchedValues.customerGetsAppliesTo === "specific_collections" ? "collections" : "products";
                toast({
                  title: `${itemType.charAt(0).toUpperCase() + itemType.slice(1)} selected`,
                  description: `${selectedCount} ${itemType} selected for customer gets`,
                });
              }}
            >
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Select customers</DialogTitle>
            <DialogDescription>
              Choose the customers that are eligible for this discount.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
                placeholder="Search customers..."
                className="pl-10"
              />
            </div>

            {watchedValues.selectedCustomers && watchedValues.selectedCustomers.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.selectedCustomers.length} customer{watchedValues.selectedCustomers.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {customers && Array.isArray(customers) ? customers
                .filter((customer) =>
                  `${customer.firstName} ${customer.lastName} ${customer.email}`
                    .toLowerCase()
                    .includes(customerSearchTerm.toLowerCase())
                )
                .map((customer) => (
                  <div
                    key={customer.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => {
                      const currentSelected = watchedValues.selectedCustomers || [];
                      const isSelected = currentSelected.includes(customer.id);
                      
                      if (isSelected) {
                        form.setValue("selectedCustomers", currentSelected.filter(id => id !== customer.id));
                      } else {
                        form.setValue("selectedCustomers", [...currentSelected, customer.id]);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={watchedValues.selectedCustomers?.includes(customer.id) || false}
                      />
                      <div>
                        <div className="font-medium">
                          {customer.firstName} {customer.lastName}
                        </div>
                        <div className="text-sm text-gray-500">{customer.email}</div>
                      </div>
                    </div>
                  </div>
                )) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    No customers available
                  </h3>
                  <p className="text-gray-500 max-w-sm">
                    Customers data is not available or there was an error loading the data.
                  </p>
                </div>
              )}
            </div>

            {customers && Array.isArray(customers) && customers.filter((customer) =>
              `${customer.firstName} ${customer.lastName} ${customer.email}`
                .toLowerCase()
                .includes(customerSearchTerm.toLowerCase())
            ).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No customers found</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCustomerBrowseDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCustomerBrowseDialog(false);
                toast({
                  title: "Customers selected",
                  description: `${watchedValues.selectedCustomers?.length || 0} customers selected for discount`,
                });
              }}
            >
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}