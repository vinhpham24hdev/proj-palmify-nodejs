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
import { ArrowLeft, Search, Users, Copy, Globe } from "lucide-react";
import { z } from "zod";

// Schema for Free shipping discount
const freeShippingSchema = z.object({
  method: z.enum(["discount_code", "automatic_discount"]),
  code: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  eligibility: z.enum(["all_customers", "specific_customers", "first_time_registration"]),
  selectedCustomers: z.array(z.string()).optional(),
  validDays: z.number().min(1, "Valid days must be at least 1").max(365, "Valid days cannot exceed 365").optional(),
  
  // Birthday coupon fields
  isBirthdayCoupon: z.boolean().default(false),
  validDaysBeforeBirthday: z.number().min(0, "Valid days before birthday must be at least 0").max(365, "Valid days before birthday cannot exceed 365").optional(),
  validDaysAfterBirthday: z.number().min(0, "Valid days after birthday must be at least 0").max(365, "Valid days after birthday cannot exceed 365").optional(),
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]),
  minimumAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  excludeShippingRatesEnabled: z.boolean(),
  excludeShippingRatesAmount: z.number().optional(),
  limitTotalUses: z.boolean(),
  totalUsageLimit: z.number().optional(),
  limitOnePerCustomer: z.boolean(),
  combineWithProductDiscounts: z.boolean(),
  combineWithOrderDiscounts: z.boolean(),
  combineWithShippingDiscounts: z.boolean(),
  salesChannelAccess: z.boolean(),
  startsAt: z.string(),
  expiresAt: z.string().optional(),
});

type FreeShippingForm = z.infer<typeof freeShippingSchema>;

interface FreeShippingFormProps {
  mode: 'create' | 'edit';
  discountId?: string;
  onCancel: () => void;
}

export default function FreeShippingForm({ mode, discountId, onCancel }: FreeShippingFormProps) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Customer browser states
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Fetch existing discount data for edit mode
  const { data: discount, isLoading } = useQuery<Discount>({
    queryKey: [`/api/discounts/${discountId}`],
    enabled: mode === 'edit' && !!discountId,
  });

  // Form setup
  const form = useForm<FreeShippingForm>({
    resolver: zodResolver(freeShippingSchema),
    defaultValues: {
      method: "discount_code",
      eligibility: "all_customers",
      selectedCustomers: [] as string[],
      validDays: undefined,
      isBirthdayCoupon: false,
      validDaysBeforeBirthday: undefined,
      validDaysAfterBirthday: undefined,
      minimumRequirement: "no_minimum",
      excludeShippingRatesEnabled: false,
      limitTotalUses: false,
      limitOnePerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
    },
  });

  // Data queries
  const { data: customersResponse } = useQuery({
    queryKey: ["/api/customers"],
  });
  
  const customers = customersResponse?.customers || [];

  // Populate form with existing data in edit mode
  useEffect(() => {
    if (mode === 'edit' && discount) {
      form.reset({
        method: discount.code ? "discount_code" : "automatic_discount",
        code: discount.code || "",
        title: discount.name || "",
        description: discount.description || "",
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                   discount.customerEligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        selectedCustomers: (discount.eligibleCustomerIds as string[]) || [] as string[],
        validDays: discount.validDays || undefined,
        isBirthdayCoupon: (discount as any).isBirthdayCoupon || false,
        validDaysBeforeBirthday: (discount as any).validDaysBeforeBirthday || undefined,
        validDaysAfterBirthday: (discount as any).validDaysAfterBirthday || undefined,
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumAmount: discount.minimumOrderAmount || undefined,
        minimumQuantity: (discount as any).minimumQuantity || undefined,
        excludeShippingRatesEnabled: !!(discount as any).excludeShippingRatesEnabled,
        excludeShippingRatesAmount: (discount as any).excludeShippingRatesAmount || undefined,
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
  const selectedCustomersList = customers && Array.isArray(customers) ? customers.filter((customer) =>
    watchedValues.selectedCustomers?.includes(customer.id)
  ) : [];

  // Create/Update mutation
  const createMutation = useMutation({
    mutationFn: async (data: FreeShippingForm) => {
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
        category: "free_shipping",
        type: "free_shipping",
        value: 0,
        appliesTo: "specific_products" as const,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumAmount : undefined,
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
        description: `Free shipping discount has been ${mode === 'edit' ? 'updated' : 'created'} successfully.`,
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
    return "Free shipping";
  };

  const getProductTypeCategory = () => {
    return "Free Shipping Discount";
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
          {mode === 'edit' ? 'Edit' : 'Create'} free shipping discount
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

              {/* Countries */}
              <Card>
                <CardHeader>
                  <CardTitle>Countries</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <h4 className="text-sm font-medium mb-3">Shipping rates</h4>
                    
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="excludeShippingRatesEnabled"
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
                      <label className="font-medium">Exclude shipping rates over a certain amount</label>
                    </div>

                    {watchedValues.excludeShippingRatesEnabled && (
                      <div className="mt-3">
                        <FormField
                          control={form.control}
                          name="excludeShippingRatesAmount"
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
                  <li>• Free shipping on orders</li>
                  
                  {watchedValues.minimumRequirement === "minimum_purchase_amount" && watchedValues.minimumAmount && (
                    <li>• Minimum purchase of ${watchedValues.minimumAmount}</li>
                  )}
                  {watchedValues.minimumRequirement === "minimum_quantity" && watchedValues.minimumQuantity && (
                    <li>• Minimum quantity of {watchedValues.minimumQuantity} items</li>
                  )}
                  
                  {watchedValues.excludeShippingRatesEnabled && watchedValues.excludeShippingRatesAmount && (
                    <li>• Excludes shipping rates over ${watchedValues.excludeShippingRatesAmount}</li>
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