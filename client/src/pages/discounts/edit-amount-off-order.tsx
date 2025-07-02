import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount } from "@shared/schema";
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
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  selectedCustomers: z.array(z.number()).default([]),
  selectedSegments: z.array(z.string()).default([]),
  
  // Usage limits
  totalUsageLimit: z.number().optional(),
  limitTotalUses: z.boolean().default(false),
  limitOnePerCustomer: z.boolean().default(false),
  combineWithOtherDiscounts: z.boolean().default(false),
  
  // Active dates
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  setEndDate: z.boolean().default(false),
  
  // Sales channel
  salesChannelAccess: z.boolean().default(true),
});

type AmountOffOrderForm = z.infer<typeof amountOffOrderSchema>;

export default function EditAmountOffOrderPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Customer browser states
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Fetch existing discount data
  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
    enabled: !!id,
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
      limitTotalUses: false,
      limitOnePerCustomer: false,
      combineWithOtherDiscounts: false,
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
    },
  });

  // Data queries
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  // Populate form with existing discount data
  useEffect(() => {
    if (discount) {
      const discountData = discount as any;
      form.reset({
        code: discountData.code || "",
        name: discountData.name || "",
        title: discountData.name || "",
        description: discountData.description || "",
        type: discountData.type as "percentage" | "fixed_amount",
        value: discountData.value || 0,
        method: "discount_code",
        minimumRequirement: discountData.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumAmount: discountData.minimumOrderAmount || undefined,
        eligibility: "all_customers",
        selectedCustomers: discountData.eligibleCustomerIds || [],
        selectedSegments: [],
        limitTotalUses: !!discountData.usageLimit,
        totalUsageLimit: discountData.usageLimit || undefined,
        limitOnePerCustomer: false,
        combineWithOtherDiscounts: discountData.combinable || false,
        salesChannelAccess: true,
        startsAt: discountData.startsAt ? new Date(discountData.startsAt).toISOString().split('T')[0] + 'T' + new Date(discountData.startsAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        endsAt: discountData.expiresAt ? new Date(discountData.expiresAt).toISOString().split('T')[0] + 'T' + new Date(discountData.expiresAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        setEndDate: !!discountData.expiresAt,
      });
    }
  }, [discount, form]);

  const getProductTypeCategory = () => {
    return "Order Discount";
  };

  const getDiscountTypeTitle = () => {
    return "Amount off order";
  };

  // Update discount mutation
  const updateDiscountMutation = useMutation({
    mutationFn: async (data: AmountOffOrderForm) => {
      const mapCustomerEligibility = (eligibility: string) => {
        switch (eligibility) {
          case "all_customers": return "all";
          case "specific_customers": return "specific_customers";
          case "specific_customer_segments": return "customer_groups";
          default: return "all";
        }
      };

      const discountData: InsertDiscount = {
        code: data.method === "discount_code" ? data.code || "CODE" : undefined,
        name: data.method === "discount_code" ? (data.code || "Default Code") : (data.title || "Default Title"),
        title: data.title,
        description: data.description,
        category: "amount_off_order",
        type: data.type,
        value: data.value,
        appliesTo: "specific_products",
        customerEligibility: mapCustomerEligibility(data.eligibility),
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumAmount : null,
        usageLimit: data.limitTotalUses ? data.totalUsageLimit : null,
        combinable: data.combineWithOtherDiscounts,
        startsAt: data.startsAt ? data.startsAt : undefined,
        expiresAt: data.setEndDate && data.endsAt ? data.endsAt : undefined,
        isActive: true,
      };

      return apiRequest(`/api/discounts/${id}`, "PUT", discountData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AmountOffOrderForm) => {
    updateDiscountMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-16">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto" />
          <p className="mt-4 text-gray-600 dark:text-gray-300">Loading discount...</p>
        </div>
      </div>
    );
  }

  if (!discount) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-16">
          <p className="text-gray-600 dark:text-gray-300">Discount not found</p>
          <Button onClick={() => setLocation("/admin/discounts")} className="mt-4">
            Back to discounts
          </Button>
        </div>
      </div>
    );
  }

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
        <h1 className="text-2xl font-bold">Edit amount off order discount</h1>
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
                        <label htmlFor="discount_code" className="text-sm">Discount code</label>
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
                        <label htmlFor="automatic_discount" className="text-sm">Automatic discount</label>
                      </div>
                    </div>
                  </div>

                  {/* Discount Code/Title Field */}
                  {form.watch("method") === "discount_code" ? (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center gap-2">
                            <FormLabel>Discount code</FormLabel>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount code" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Discount Value Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Discount value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Select onValueChange={field.onChange} value={field.value}>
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
                              {form.watch("type") === "percentage" && (
                                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">%</span>
                              )}
                              {form.watch("type") === "fixed_amount" && (
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">$</span>
                              )}
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                min="0"
                                max={form.watch("type") === "percentage" ? "100" : undefined}
                                placeholder="0"
                                className={form.watch("type") === "fixed_amount" ? "pl-8" : "pr-8"}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Customer Eligibility Card */}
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
                            <label htmlFor="all_customers" className="text-sm">All customers</label>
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
                            <label htmlFor="specific_customer_segments" className="text-sm">Specific customer segments</label>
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
                            <label htmlFor="specific_customers" className="text-sm">Specific customers</label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Customer Search for specific customers */}
                  {form.watch("eligibility") === "specific_customers" && (
                    <div className="space-y-2">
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
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Minimum Purchase Requirements Card */}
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
                            <label htmlFor="no_minimum" className="text-sm">No minimum requirements</label>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_purchase_amount"
                              value="minimum_purchase_amount"
                              checked={field.value === "minimum_purchase_amount"}
                              onChange={() => field.onChange("minimum_purchase_amount")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_purchase_amount" className="text-sm">Minimum purchase amount</label>
                            {field.value === "minimum_purchase_amount" && (
                              <div className="flex items-center gap-1">
                                <span className="text-sm">$</span>
                                <FormField
                                  control={form.control}
                                  name="minimumAmount"
                                  render={({ field: amountField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          {...amountField}
                                          onChange={(e) => amountField.onChange(Number(e.target.value))}
                                          min="0"
                                          placeholder="0.00"
                                          className="w-32"
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              </div>
                            )}
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_quantity"
                              value="minimum_quantity"
                              checked={field.value === "minimum_quantity"}
                              onChange={() => field.onChange("minimum_quantity")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_quantity" className="text-sm">Minimum quantity of items</label>
                            {field.value === "minimum_quantity" && (
                              <FormField
                                control={form.control}
                                name="minimumQuantity"
                                render={({ field: quantityField }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        {...quantityField}
                                        onChange={(e) => quantityField.onChange(Number(e.target.value))}
                                        min="1"
                                        placeholder="1"
                                        className="w-32"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            )}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Maximum Discount Uses Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="limitTotalUses"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Limit number of times this discount can be used in total
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    {form.watch("limitTotalUses") && (
                      <FormField
                        control={form.control}
                        name="totalUsageLimit"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  field.onChange(value === "" ? undefined : Number(value));
                                }}
                                value={field.value ?? ""}
                                min="1"
                                className="w-32"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="limitOnePerCustomer"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Limit to one use per customer
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Combinations Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithOtherDiscounts"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="text-sm font-normal">
                            Product discounts
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Active Dates Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="startsAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start date and time</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="setEndDate"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Set end date
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    {form.watch("setEndDate") && (
                      <FormField
                        control={form.control}
                        name="endsAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End date and time</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">
                          {form.watch("method") === "discount_code" 
                            ? (form.watch("code") || "No discount code yet")
                            : (form.watch("title") || "No title yet")
                          }
                        </CardTitle>
                        {form.watch("method") === "discount_code" && form.watch("code") && (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-6 w-6 p-0"
                            onClick={() => {
                              navigator.clipboard.writeText(form.watch("code"));
                              toast({
                                title: "Copied to clipboard",
                                description: "Discount code has been copied to your clipboard.",
                              });
                            }}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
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
                      <li>• No minimum purchase requirement</li>
                      <li>• All customers</li>
                      <li>• No usage limits</li>
                      <li>• Can't combine with other discounts</li>
                      <li>• Active from today</li>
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

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={updateDiscountMutation.isPending}
                >
                  {updateDiscountMutation.isPending ? "Saving..." : "Save discount"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setLocation("/admin/discounts")}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Form>

      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select customers</DialogTitle>
            <DialogDescription>
              Choose specific customers for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search customers..."
                className="pl-10"
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
              />
            </div>

            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {form.watch("selectedCustomers").length} customer(s) selected
              </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {customers && Array.isArray(customers) && (customers as any[])
                .filter((customer: any) =>
                  customer.firstName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.lastName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                )
                .map((customer: any) => (
                  <div
                    key={customer.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.watch("selectedCustomers").includes(customer.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                    }`}
                    onClick={() => {
                      const currentCustomers = form.watch("selectedCustomers");
                      const newCustomers = currentCustomers.includes(customer.id)
                        ? currentCustomers.filter(id => id !== customer.id)
                        : [...currentCustomers, customer.id];
                      form.setValue("selectedCustomers", newCustomers);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <Users className="h-5 w-5 text-gray-400" />
                      <div>
                        <h3 className="font-medium text-sm">
                          {customer.firstName} {customer.lastName}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">{customer.email}</p>
                      </div>
                    </div>
                  </div>
                ))}

              {customers && Array.isArray(customers) && (customers as any[])
                .filter((customer: any) =>
                  customer.firstName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.lastName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                )
                .length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No customers found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {customerSearchTerm ? `No customers match "${customerSearchTerm}"` : "No customers available"}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-shrink-0">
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
              toast({
                title: "Customers selected",
                description: `${form.watch("selectedCustomers").length} customers selected.`,
              });
            }}>
              Confirm Selection ({form.watch("selectedCustomers").length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}