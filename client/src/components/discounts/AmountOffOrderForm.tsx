import { useState, useEffect, useRef } from "react";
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
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount, Discount } from "@shared/schema";
import { ArrowLeft, Search, Users, Copy } from "lucide-react";
import { z } from "zod";

// Schema for Amount off order discount
const amountOffOrderSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  value: z.number().min(0),
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  
  // Order-specific settings
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]).default("no_minimum"),
  minimumAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  
  // Customer eligibility
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers", "first_time_registration"]).default("all_customers"),
  selectedCustomers: z.array(z.number()).default([]),
  selectedSegments: z.array(z.string()).default([]),
  validDays: z.number().min(1, "Valid days must be at least 1").max(365, "Valid days cannot exceed 365").optional(),
  
  // Birthday coupon fields
  isBirthdayCoupon: z.boolean().default(false),
  validDaysBeforeBirthday: z.number().min(0, "Valid days before birthday must be at least 0").max(365, "Valid days before birthday cannot exceed 365").optional(),
  validDaysAfterBirthday: z.number().min(0, "Valid days after birthday must be at least 0").max(365, "Valid days after birthday cannot exceed 365").optional(),
  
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

type AmountOffOrderForm = z.infer<typeof amountOffOrderSchema>;

interface AmountOffOrderFormProps {
  mode: 'create' | 'edit';
  discountId?: string;
  onCancel: () => void;
}

export default function AmountOffOrderForm({ mode, discountId, onCancel }: AmountOffOrderFormProps) {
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
  const form = useForm<AmountOffOrderForm>({
    resolver: zodResolver(amountOffOrderSchema),
    defaultValues: {
      method: "discount_code",
      type: "percentage",
      value: 0,
      minimumRequirement: "no_minimum",
      eligibility: "all_customers",
      selectedCustomers: [],
      selectedSegments: [],
      validDays: undefined,
      isBirthdayCoupon: false,
      validDaysBeforeBirthday: undefined,
      validDaysAfterBirthday: undefined,
      limitTotalUses: false,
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
  const { data: customersResponse } = useQuery({
    queryKey: ["/api/customers"],
  });
  
  const customers = customersResponse?.customers || [];

  // Populate form with existing discount data in edit mode
  useEffect(() => {
    if (mode === 'edit' && discount) {
      const startDate = discount.startsAt ? new Date(discount.startsAt) : new Date();
      const endDate = discount.expiresAt ? new Date(discount.expiresAt) : undefined;
      
      form.reset({
        code: discount.code || "",
        name: discount.name || "",
        title: discount.name || "",
        description: discount.description || "",
        type: discount.type as "percentage" | "fixed_amount",
        value: discount.value || 0,
        method: discount.code ? "discount_code" : "automatic_discount",
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumAmount: discount.minimumOrderAmount || undefined,
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                   discount.customerEligibility === "first_time_registration" ? "first_time_registration" : "specific_customers",
        selectedCustomers: (discount.eligibleCustomerIds as number[]) || [],
        selectedSegments: [],
        validDays: discount.validDays || undefined,
        isBirthdayCoupon: (discount as any).isBirthdayCoupon || false,
        validDaysBeforeBirthday: (discount as any).validDaysBeforeBirthday || undefined,
        validDaysAfterBirthday: (discount as any).validDaysAfterBirthday || undefined,
        limitTotalUses: !!discount.usageLimit,
        totalUsageLimit: discount.usageLimit || undefined,
        limitOnePerCustomer: !!(discount as any).usageLimitPerCustomer,
        combineWithOtherDiscounts: discount.combinable || false,
        combineWithProductDiscounts: discount.combineWithProductDiscounts || false,
        combineWithOrderDiscounts: discount.combineWithOrderDiscounts || false,
        combineWithShippingDiscounts: discount.combineWithShippingDiscounts || false,
        salesChannelAccess: true,
        startsAt: discount.startsAt ? 
          new Date(new Date(discount.startsAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : 
          new Date().toISOString().split('T')[0] + 'T00:00',
        endsAt: discount.expiresAt ? 
          new Date(new Date(discount.expiresAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : 
          undefined,
        setEndDate: !!discount.expiresAt,
      });
    }
  }, [discount, form, mode]);

  // Create/Update mutation
  const createMutation = useMutation({
    mutationFn: async (data: AmountOffOrderForm) => {
      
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
        category: "amount_off_order",
        type: data.type,
        value: data.value,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumAmount : undefined,
        usageLimit: data.limitTotalUses ? data.totalUsageLimit : undefined,
        usageLimitPerCustomer: data.limitOnePerCustomer ? 1 : undefined,
        isActive: true,
        startsAt: data.startsAt ? new Date(data.startsAt).toISOString() : new Date().toISOString(),
        expiresAt: data.setEndDate && data.endsAt ? new Date(data.endsAt).toISOString() : undefined,
        appliesTo: "specific_products",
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
        title: mode === 'edit' ? "Discount updated" : "Discount created",
        description: mode === 'edit' ? "The discount has been updated successfully." : "The discount has been created successfully.",
      });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error?.message || `Failed to ${mode === 'edit' ? 'update' : 'create'} discount`,
        variant: "destructive",
      });
    },
  });

  const watchedValues = form.watch();
  const limitTotalUses = form.watch("limitTotalUses");
  const limitOnePerCustomer = form.watch("limitOnePerCustomer");
  const selectedCustomersList = customers && Array.isArray(customers) ? customers.filter((customer) =>
    watchedValues.selectedCustomers?.includes(customer.id)
  ) : [];

  const getProductTypeCategory = (category: string) => {
    switch (category) {
      case "amount_off_products":
        return "Product Discount";
      case "buy_x_get_y":
        return "Product Discount";
      case "amount_off_order":
        return "Order Discount";
      case "free_shipping":
        return "Free Shipping Discount";
      default:
        return "Product Discount";
    }
  };

  const getDiscountTypeTitle = (category: string) => {
    switch (category) {
      case "amount_off_products":
        return "Amount off products";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "amount_off_order":
        return "Amount off order";
      case "free_shipping":
        return "Free shipping";
      default:
        return "Amount off order";
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Discount code copied to clipboard",
    });
  };

  const getDiscountDisplayValue = () => {
    if (watchedValues.type === "percentage") {
      return `${watchedValues.value}%`;
    } else {
      return `$${watchedValues.value}`;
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
          {mode === 'edit' ? 'Edit' : 'Create'} amount off order discount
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
                  <CardTitle>Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="method"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="space-y-3">
                            <label className={`flex items-center space-x-2 ${mode === 'edit' ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                              <input
                                type="radio"
                                value="discount_code"
                                checked={field.value === "discount_code"}
                                onChange={() => field.onChange("discount_code")}
                                disabled={mode === 'edit'}
                                className="h-4 w-4"
                              />
                              <span className={`text-sm font-medium ${mode === 'edit' ? 'text-gray-400' : ''}`}>
                                Discount code
                              </span>
                            </label>
                            <label className={`flex items-center space-x-2 ${mode === 'edit' ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                              <input
                                type="radio"
                                value="automatic_discount"
                                checked={field.value === "automatic_discount"}
                                onChange={() => field.onChange("automatic_discount")}
                                disabled={mode === 'edit'}
                                className="h-4 w-4"
                              />
                              <span className={`text-sm font-medium ${mode === 'edit' ? 'text-gray-400' : ''}`}>
                                Automatic discount
                              </span>
                            </label>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                              {...field} 
                              placeholder="" 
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
                              {...field} 
                              placeholder="" 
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
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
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

                  <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <div className="relative">
                            {watchedValues.type === "fixed_amount" && (
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                $
                              </span>
                            )}
                            <Input
                              type="number"
                              min="0"
                              step={watchedValues.type === "percentage" ? "1" : "0.01"}
                              placeholder="0"
                              className={watchedValues.type === "fixed_amount" ? "pl-8 w-[198px]" : "pr-8 w-[198px]"}
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              onWheel={(e) => {
                                // Prevent scroll wheel from changing the number input value
                                e.currentTarget.blur();
                              }}
                            />
                            {watchedValues.type === "percentage" && (
                              <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                %
                              </span>
                            )}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="no_minimum"
                                checked={field.value === "no_minimum"}
                                onChange={() => field.onChange("no_minimum")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">No minimum requirements</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="minimum_purchase_amount"
                                checked={field.value === "minimum_purchase_amount"}
                                onChange={() => field.onChange("minimum_purchase_amount")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">Minimum purchase amount</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="minimum_quantity"
                                checked={field.value === "minimum_quantity"}
                                onChange={() => field.onChange("minimum_quantity")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">Minimum quantity of items</span>
                            </label>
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
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">
                                $
                              </span>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                                className="pl-8 w-[198px]"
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
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                              className="w-[150px]"
                            />
                          </FormControl>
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
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="all_customers"
                                checked={field.value === "all_customers"}
                                onChange={() => field.onChange("all_customers")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">All customers</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="specific_customers"
                                checked={field.value === "specific_customers"}
                                onChange={() => field.onChange("specific_customers")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">Specific customers</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer">
                              <input
                                type="radio"
                                value="first_time_registration"
                                checked={field.value === "first_time_registration"}
                                onChange={() => field.onChange("first_time_registration")}
                                className="h-4 w-4"
                              />
                              <span className="text-sm">First time Registration</span>
                            </label>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedValues.eligibility === "specific_customers" && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input
                            value={customerSearchTerm}
                            onChange={(e) => setCustomerSearchTerm(e.target.value)}
                            placeholder="Search customers"
                            className="pl-10"
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowCustomerBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {selectedCustomersList.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-sm font-medium">Selected customers:</span>
                          <div className="flex flex-wrap gap-2">
                            {selectedCustomersList.map((customer) => (
                              <Badge key={customer.id} variant="secondary">
                                {customer.firstName} {customer.lastName}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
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
                  <FormField
                    control={form.control}
                    name="combineWithProductDiscounts"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-medium">
                            Combine with product discounts
                          </FormLabel>
                        </div>
                        {field.value && (
                          <p className="text-sm text-gray-600 mt-1">
                            This discount can be combined with product discounts.
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="combineWithOrderDiscounts"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-medium">
                            Combine with order discounts
                          </FormLabel>
                        </div>
                        {field.value && (
                          <p className="text-sm text-gray-600 mt-1">
                            This discount can be combined with other order discounts.
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="combineWithShippingDiscounts"
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="font-medium">
                            Combine with shipping discounts
                          </FormLabel>
                        </div>
                        {field.value && (
                          <p className="text-sm text-gray-600 mt-1">
                            This discount can be combined with shipping discounts.
                          </p>
                        )}
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-600">
                      {getCombinationText()}
                    </p>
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

              {/* Action buttons */}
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
                  {createMutation.isPending ? "Saving..." : mode === 'edit' ? "Save discount" : "Save discount"}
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
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(watchedValues.code || "")}
                      className="h-6 w-6 p-0"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                <div className="text-sm text-gray-500 mt-1">
                  {watchedValues.method === "discount_code" ? "Code" : "Automatic"}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Type */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Type</div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{getProductTypeCategory("amount_off_order")}</Badge>
                  <Badge variant="secondary">{getDiscountTypeTitle("amount_off_order")}</Badge>
                </div>
              </div>

              {/* Details */}
              <div>
                <div className="text-sm font-medium text-gray-700 mb-2">Details</div>
                <ul className="text-sm space-y-1">
                  <li>• {getDiscountDisplayValue()} off order</li>
                  <li>• For all customers</li>
                  {watchedValues.minimumRequirement === "minimum_purchase_amount" && watchedValues.minimumAmount && (
                    <li>• Minimum purchase of ${watchedValues.minimumAmount}</li>
                  )}
                  {watchedValues.minimumRequirement === "minimum_quantity" && watchedValues.minimumQuantity && (
                    <li>• Minimum {watchedValues.minimumQuantity} items</li>
                  )}
                  {watchedValues.limitTotalUses && watchedValues.totalUsageLimit && (
                    <li>• {watchedValues.totalUsageLimit} use limit</li>
                  )}
                  <li>• {getCombinationText()}</li>
                  {watchedValues.startsAt && (
                    <li>• Active from {new Date(watchedValues.startsAt).toLocaleDateString()}</li>
                  )}
                  {watchedValues.setEndDate && watchedValues.endsAt && (
                    <li>• Expires {new Date(watchedValues.endsAt).toLocaleDateString()}</li>
                  )}
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Sales channels */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sales channels</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm">Online Store</span>
                <Checkbox
                  checked={watchedValues.salesChannelAccess}
                  onCheckedChange={(checked) => form.setValue("salesChannelAccess", Boolean(checked))}
                />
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
              Choose specific customers for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
                placeholder="Search customers..."
                className="pl-10"
              />
            </div>

            {/* Selection Summary */}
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