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
import type { InsertDiscount, Collection, Discount } from "@shared/schema";
import { ArrowLeft, Search, X, Package, Filter, Users, Copy, Globe, ShoppingCart } from "lucide-react";
import { z } from "zod";

// Schema for Amount off products discount with refined validation
const amountOffProductsSchema = z.object({
  method: z.enum(["discount_code", "automatic_discount"]),
  code: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed_amount"]),
  value: z.number().min(0),
  appliesTo: z.enum(["all_products", "specific_products", "specific_collections"]),
  selectedProducts: z.array(z.number()).default([]),
  selectedCollections: z.array(z.number()).default([]),
  eligibility: z.enum(["all_customers", "specific_customers", "specific_customer_segments", "first_time_registration"]),
  selectedCustomers: z.array(z.string()).default([]),
  selectedSegments: z.array(z.string()).default([]),
  validDays: z.number().min(1, "Valid days must be at least 1").max(365, "Valid days cannot exceed 365").optional(),
  
  // Birthday coupon fields
  isBirthdayCoupon: z.boolean().default(false),
  validDaysBeforeBirthday: z.number().min(0, "Valid days before birthday must be at least 0").max(365, "Valid days before birthday cannot exceed 365").optional(),
  validDaysAfterBirthday: z.number().min(0, "Valid days after birthday must be at least 0").max(365, "Valid days after birthday cannot exceed 365").optional(),
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]),
  minimumAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  limitTotalUses: z.boolean().default(false),
  totalUsageLimit: z.number().optional(),
  limitOnePerCustomer: z.boolean().default(false),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  salesChannelAccess: z.boolean().default(true),
  startsAt: z.string(),
  expiresAt: z.string().optional(),
}).refine((data) => {
  // Custom validation for method-specific required fields
  if (data.method === "discount_code" && !data.code?.trim()) {
    return false;
  }
  if (data.method === "automatic_discount" && !data.title?.trim()) {
    return false;
  }
  // Validate validDays for first_time_registration
  if (data.eligibility === "first_time_registration" && (!data.validDays || data.validDays < 1 || data.validDays > 365)) {
    return false;
  }
  return true;
}, {
  message: "Code is required for discount codes, title is required for automatic discounts, valid days (1-365) required for first time registration",
  path: ["code"] // This will be overridden in the form
});

type AmountOffProductsForm = z.infer<typeof amountOffProductsSchema>;

interface AmountOffProductsFormProps {
  mode: 'create' | 'edit';
  discountId?: string;
  onCancel: () => void;
}

export default function AmountOffProductsForm({ mode, discountId, onCancel }: AmountOffProductsFormProps) {
  console.log('🔥 COMPONENT RENDER - Mode:', mode, 'DiscountId:', discountId);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Get user's timezone
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const timezoneAbbr = new Date().toLocaleString('en', {timeZoneName:'short'}).split(' ').pop() || 'Local';


  // Browser states
  const [isProductBrowserOpen, setIsProductBrowserOpen] = useState(false);
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [showCollectionBrowseDialog, setShowCollectionBrowseDialog] = useState(false);
  
  // Search states
  const [modalProductSearch, setModalProductSearch] = useState("");
  const [modalCollectionSearch, setModalCollectionSearch] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  
  // Selection states
  const [selectedModalProducts, setSelectedModalProducts] = useState<number[]>([]);
  const [selectedModalCollections, setSelectedModalCollections] = useState<number[]>([]);

  // Fetch existing discount data for edit mode
  const { data: discount, isLoading } = useQuery<Discount>({
    queryKey: [`/api/discounts/${discountId}`],
    enabled: mode === 'edit' && !!discountId,
  });

  // Form setup with debugging - TEMPORARILY REMOVED ZODRESOLVER TO DEBUG
  const form = useForm<AmountOffProductsForm>({
    // resolver: zodResolver(amountOffProductsSchema),
    defaultValues: {
      method: "discount_code",
      code: "",
      title: "",
      description: "",
      type: "percentage",
      value: 0,
      appliesTo: "all_products",
      selectedProducts: [],
      selectedCollections: [],
      eligibility: "all_customers",
      selectedCustomers: [],
      selectedSegments: [],
      validDays: undefined,
      isBirthdayCoupon: false,
      validDaysBeforeBirthday: undefined,
      validDaysAfterBirthday: undefined,
      minimumRequirement: "no_minimum",
      minimumAmount: 0,
      minimumQuantity: 0,
      limitTotalUses: false,
      totalUsageLimit: 0,
      limitOnePerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
      expiresAt: "",
    },
    mode: 'onChange',
  });

  // Form state monitoring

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
      form.reset({
        method: discount.code ? "discount_code" : "automatic_discount",
        code: discount.code || "",
        title: discount.name || "",
        description: discount.description || "",
        type: discount.type as "percentage" | "fixed_amount",
        value: discount.value || 0,
        appliesTo: (discount.appliesTo as "all_products" | "specific_products" | "specific_collections") || "all_products",
        selectedProducts: (discount.eligibleProductIds as number[]) || [] as number[],
        selectedCollections: (discount.eligibleCollectionIds as number[]) || [] as number[],
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                    discount.customerEligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        selectedCustomers: (discount.eligibleCustomerIds as string[]) || [] as string[],
        selectedSegments: [],
        validDays: (discount as any).validDays || undefined,
        isBirthdayCoupon: (discount as any).isBirthdayCoupon || false,
        validDaysBeforeBirthday: (discount as any).validDaysBeforeBirthday || undefined,
        validDaysAfterBirthday: (discount as any).validDaysAfterBirthday || undefined,
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumAmount: discount.minimumOrderAmount || undefined,
        minimumQuantity: (discount as any).minimumQuantity || undefined,
        limitTotalUses: !!discount.usageLimit,
        totalUsageLimit: discount.usageLimit || undefined,
        limitOnePerCustomer: !!(discount as any).usageLimitPerCustomer,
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
  const limitTotalUses = form.watch("limitTotalUses");
  const limitOnePerCustomer = form.watch("limitOnePerCustomer");

  // Create/Update mutation
  const createMutation = useMutation({
    mutationFn: async (data: AmountOffProductsForm) => {
      // Get the actual value from the input field directly to bypass React state issues
      const inputElement = document.getElementById('discount-value-input-products') as HTMLInputElement;
      const actualValue = inputElement ? parseFloat(inputElement.value) : data.value;
      
      // Override the form value with the actual input value
      if (!isNaN(actualValue) && actualValue >= 0) {
        data.value = actualValue;
      }
      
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
        category: "amount_off_products",
        type: data.type,
        value: data.value,
        appliesTo: data.appliesTo as "all_products" | "specific_products" | "specific_collections",
        eligibleProductIds: data.appliesTo === "specific_products" ? data.selectedProducts : undefined,
        eligibleCollectionIds: data.appliesTo === "specific_collections" ? data.selectedCollections : undefined,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumAmount : undefined,

        usageLimit: data.limitTotalUses ? data.totalUsageLimit : undefined,
        usageLimitPerCustomer: data.limitOnePerCustomer ? 1 : undefined,

        isActive: true,
        customerEligibility: data.eligibility === "all_customers" ? "all" : 
                           data.eligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        eligibleCustomerIds: data.eligibility === "specific_customers" ? data.selectedCustomers : undefined,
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
      };

      console.log('🎯 DISCOUNT DATA BEFORE API CALL');
      console.log('💰 Value in discountData:', discountData.value, 'Type:', typeof discountData.value);
      console.log('📦 Full discountData:', discountData);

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
        description: `Amount off products discount has been ${mode === 'edit' ? 'updated' : 'created'} successfully.`,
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
    return "Amount off products";
  };

  const getProductTypeCategory = (appliesTo: string) => {
    switch (appliesTo) {
      case "all_products":
        return "Product Discount";
      case "specific_products":
        return "Product Discount";
      case "specific_collections":
        return "Product Discount";
      default:
        return "Product Discount";
    }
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
          {mode === 'edit' ? 'Edit' : 'Create'} amount off products discount
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => {
              console.log('🎯 FORM SUBMIT HANDLER');
              console.log('💰 Value at form submit:', data.value, typeof data.value);
              console.log('📋 Complete form data:', data);
              createMutation.mutate(data);
            })} className="space-y-6">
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

              {/* Discount Value */}
              <Card>
                <CardHeader>
                  <CardTitle>Discount value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Select value={field.value} onValueChange={field.onChange}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="percentage">Percentage</SelectItem>
                                <SelectItem value="fixed_amount">Fixed amount</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex-1">
                      <div className="relative">
                        {watchedValues.type === "fixed_amount" && (
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                        )}
                        <FormField
                          control={form.control}
                          name="value"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  min="0"
                                  step={watchedValues.type === "percentage" ? "1" : "0.01"}
                                  placeholder="0"
                                  className={watchedValues.type === "fixed_amount" ? "pl-6 w-[198px]" : "w-[198px]"}
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                  onWheel={(e) => {
                                    // Prevent scroll wheel from changing the number input value
                                    e.currentTarget.blur();
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        {watchedValues.type === "percentage" && (
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                        )}
                      </div>

                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Applies to */}
              <Card>
                <CardHeader>
                  <CardTitle>Applies to</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="appliesTo"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="all_products"
                                checked={field.value === "all_products"}
                                onChange={() => field.onChange("all_products")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">All products</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="specific_products"
                                checked={field.value === "specific_products"}
                                onChange={() => field.onChange("specific_products")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">Specific products</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="specific_collections"
                                checked={field.value === "specific_collections"}
                                onChange={() => field.onChange("specific_collections")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">Specific collections</label>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedValues.appliesTo === "specific_products" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsProductBrowserOpen(true)}
                        >
                          Browse
                        </Button>
                        {(watchedValues.selectedProducts?.length || 0) > 0 && (
                          <span className="text-sm text-gray-600">
                            {watchedValues.selectedProducts?.length} product{(watchedValues.selectedProducts?.length || 0) !== 1 ? 's' : ''} selected
                          </span>
                        )}
                      </div>
                      
                      {/* Display selected products */}
                      {(watchedValues.selectedProducts?.length || 0) > 0 && (
                        <div className="bg-gray-50 border rounded-lg p-3 space-y-2">
                          <h4 className="text-sm font-medium text-gray-700">Selected Products:</h4>
                          <div className="space-y-1">
                            {watchedValues.selectedProducts?.map((productId) => {
                              const product = products.find(p => p.id === productId);
                              return product ? (
                                <div key={productId} className="flex items-center justify-between text-sm">
                                  <div className="flex items-center gap-2">
                                    <Package className="h-4 w-4 text-gray-500" />
                                    <span>{product.name}</span>
                                    <span className="text-gray-500">#{product.id}</span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const current = form.getValues('selectedProducts') || [];
                                      form.setValue('selectedProducts', current.filter(id => id !== productId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : null;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {watchedValues.appliesTo === "specific_collections" && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCollectionBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                        {(watchedValues.selectedCollections?.length || 0) > 0 && (
                          <span className="text-sm text-gray-600">
                            {watchedValues.selectedCollections?.length} collection{(watchedValues.selectedCollections?.length || 0) !== 1 ? 's' : ''} selected
                          </span>
                        )}
                      </div>
                      
                      {/* Display selected collections */}
                      {(watchedValues.selectedCollections?.length || 0) > 0 && (
                        <div className="bg-gray-50 border rounded-lg p-3 space-y-2">
                          <h4 className="text-sm font-medium text-gray-700">Selected Collections:</h4>
                          <div className="space-y-1">
                            {watchedValues.selectedCollections?.map((collectionId) => {
                              const collection = collections.find(c => c.id === collectionId);
                              return collection ? (
                                <div key={collectionId} className="flex items-center justify-between text-sm">
                                  <div className="flex items-center gap-2">
                                    <Filter className="h-4 w-4 text-gray-500" />
                                    <span>{collection.name}</span>
                                    <span className="text-gray-500">#{collection.id}</span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const current = form.getValues('selectedCollections') || [];
                                      form.setValue('selectedCollections', current.filter(id => id !== collectionId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : null;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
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
                    <div className="space-y-2">
                      <FormField
                        control={form.control}
                        name="validDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">Valid days</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                placeholder="Enter valid days (1-365)"
                                min="1"
                                max="365"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  field.onChange(value === "" ? undefined : parseInt(value));
                                }}
                                className="w-full"
                              />
                            </FormControl>
                            <p className="text-xs text-gray-500">
                              The number in field means: Valid for how many days
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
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

              {/* Minimum purchase requirements */}
              <Card>
                <CardHeader>
                  <CardTitle>Minimum purchase requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="minimumRequirement"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="no_minimum"
                                checked={field.value === "no_minimum"}
                                onChange={() => field.onChange("no_minimum")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">No minimum requirements</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="minimum_purchase_amount"
                                checked={field.value === "minimum_purchase_amount"}
                                onChange={() => field.onChange("minimum_purchase_amount")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">Minimum purchase amount ($)</label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                value="minimum_quantity"
                                checked={field.value === "minimum_quantity"}
                                onChange={() => field.onChange("minimum_quantity")}
                                className="w-4 h-4"
                              />
                              <label className="text-sm font-medium">Minimum quantity of items</label>
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedValues.minimumRequirement === "minimum_purchase_amount" && (
                    <FormField
                      control={form.control}
                      name="minimumAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                              <Input
                                type="number"
                                min="0"
                                step="0.01"
                                className="pl-6 w-[150px]"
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
                  )}

                  {watchedValues.minimumRequirement === "minimum_quantity" && (
                    <FormField
                      control={form.control}
                      name="minimumQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              className="w-[150px]"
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
                  
                  {limitTotalUses && (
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
                          <FormLabel>Start time ({timezoneAbbr})</FormLabel>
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
                            <FormLabel>End time ({timezoneAbbr})</FormLabel>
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
                    {getProductTypeCategory(watchedValues.appliesTo)}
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
                  <li>• {watchedValues.type === "percentage" ? `${watchedValues.value}% off` : `$${watchedValues.value} off`} selected items</li>
                  
                  {watchedValues.appliesTo === "all_products" && (
                    <li>• Applies to all products</li>
                  )}
                  {watchedValues.appliesTo === "specific_products" && (
                    <li>• Applies to {watchedValues.selectedProducts?.length || 0} specific product{(watchedValues.selectedProducts?.length || 0) !== 1 ? 's' : ''}</li>
                  )}
                  {watchedValues.appliesTo === "specific_collections" && (
                    <li>• Applies to {watchedValues.selectedCollections?.length || 0} specific collection{(watchedValues.selectedCollections?.length || 0) !== 1 ? 's' : ''}</li>
                  )}
                  
                  {watchedValues.minimumRequirement === "minimum_purchase_amount" && watchedValues.minimumAmount && (
                    <li>• Minimum purchase of ${watchedValues.minimumAmount}</li>
                  )}
                  {watchedValues.minimumRequirement === "minimum_quantity" && watchedValues.minimumQuantity && (
                    <li>• Minimum quantity of {watchedValues.minimumQuantity} items</li>
                  )}
                  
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

      {/* Product Browse Dialog */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Select products</DialogTitle>
            <DialogDescription>
              Choose the products that this discount applies to.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
                placeholder="Search products..."
                className="pl-10"
              />
            </div>

            {watchedValues.selectedProducts && watchedValues.selectedProducts.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.selectedProducts.length} product{watchedValues.selectedProducts.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto">
              {products
                .filter((product) =>
                  product.name.toLowerCase().includes(modalProductSearch.toLowerCase())
                )
                .map((product) => (
                  <div
                    key={product.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      watchedValues.selectedProducts?.includes(product.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => {
                      const currentSelected = watchedValues.selectedProducts || [];
                      const isSelected = currentSelected.includes(product.id);
                      
                      if (isSelected) {
                        form.setValue("selectedProducts", currentSelected.filter(id => id !== product.id));
                      } else {
                        form.setValue("selectedProducts", [...currentSelected, product.id]);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={watchedValues.selectedProducts?.includes(product.id) || false}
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
            </div>

            {products.filter((product) =>
              product.name.toLowerCase().includes(modalProductSearch.toLowerCase())
            ).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No products found</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsProductBrowserOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setIsProductBrowserOpen(false);
                toast({
                  title: "Products selected",
                  description: `${watchedValues.selectedProducts?.length || 0} products selected for discount`,
                });
              }}
            >
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Collection Browse Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>Select collections</DialogTitle>
            <DialogDescription>
              Choose the collections that this discount applies to.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
                placeholder="Search collections..."
                className="pl-10"
              />
            </div>

            {watchedValues.selectedCollections && watchedValues.selectedCollections.length > 0 && (
              <div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">
                  {watchedValues.selectedCollections.length} collection{watchedValues.selectedCollections.length !== 1 ? 's' : ''} selected
                </p>
              </div>
            )}

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {collections
                .filter((collection) =>
                  collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase())
                )
                .map((collection) => (
                  <div
                    key={collection.id}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => {
                      const currentSelected = watchedValues.selectedCollections || [];
                      const isSelected = currentSelected.includes(collection.id);
                      
                      if (isSelected) {
                        form.setValue("selectedCollections", currentSelected.filter(id => id !== collection.id));
                      } else {
                        form.setValue("selectedCollections", [...currentSelected, collection.id]);
                      }
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <Checkbox
                        checked={watchedValues.selectedCollections?.includes(collection.id) || false}
                      />
                      <div>
                        <div className="font-medium">{collection.name}</div>
                        <div className="text-sm text-gray-500">{collection.description}</div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {collections.filter((collection) =>
              collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase())
            ).length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Filter className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No collections found</p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCollectionBrowseDialog(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCollectionBrowseDialog(false);
                toast({
                  title: "Collections selected",
                  description: `${watchedValues.selectedCollections?.length || 0} collections selected for discount`,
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