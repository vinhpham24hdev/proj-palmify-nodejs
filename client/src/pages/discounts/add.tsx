import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { z } from "zod";
import { ArrowLeft, Edit, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertDiscountSchema, type InsertDiscount } from "@shared/schema";

const extendedDiscountSchema = insertDiscountSchema.extend({
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  customerBuysQuantity: z.number().min(1).default(1),
  customerBuysProducts: z.array(z.number()).default([]),
  customerGetsQuantity: z.number().min(1).default(1),
  customerGetsProducts: z.array(z.number()).default([]),
  discountType: z.enum(["percentage", "amount_off", "free"]).default("percentage"),
  discountValue: z.number().min(0).default(0),
  eligibility: z.enum(["all_customers", "specific_customers"]).default("all_customers"),
  selectedCustomers: z.array(z.number()).default([]),
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]).default("no_minimum"),
  minimumAmount: z.number().min(0).default(0),
  minimumQuantity: z.number().min(1).default(1),
  hasUsageLimit: z.boolean().default(false),
  totalUsageLimit: z.number().min(1).default(1),
  maxUsesPerCustomer: z.boolean().default(false),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  hasEndDate: z.boolean().default(false),
  startDate: z.string().default(""),
  startTime: z.string().default(""),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
  salesChannelAccess: z.boolean().default(true)
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

interface AddDiscountPageProps {
  discountType?: string;
}

export default function AddDiscountPage({ discountType = "buy_x_get_y" }: AddDiscountPageProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      code: "",
      name: "",
      type: "percentage",
      value: 0,
      appliesTo: "specific_products",
      customerEligibility: "all",
      method: "discount_code",
      customerBuysQuantity: 1,
      customerBuysProducts: [],
      customerGetsQuantity: 1,
      customerGetsProducts: [],
      discountType: "percentage",
      discountValue: 0,
      eligibility: "all_customers",
      selectedCustomers: [],
      minimumRequirement: "no_minimum",
      minimumAmount: 0,
      minimumQuantity: 1,
      hasUsageLimit: false,
      totalUsageLimit: 1,
      maxUsesPerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithShippingDiscounts: false,
      combineWithOrderDiscounts: false,
      hasEndDate: false,
      startDate: new Date().toISOString().split('T')[0],
      startTime: "00:00",
      endDate: "",
      endTime: "",
      salesChannelAccess: true
    }
  });

  // Watch form values for conditional rendering
  const watchMethod = form.watch("method");
  const watchAppliesTo = form.watch("appliesTo");
  const watchEligibility = form.watch("eligibility");
  const watchMinimumRequirement = form.watch("minimumRequirement");
  const watchHasUsageLimit = form.watch("hasUsageLimit");
  const watchMaxUsesPerCustomer = form.watch("maxUsesPerCustomer");
  const watchHasEndDate = form.watch("hasEndDate");

  // Fetch data
  const { data: collections } = useQuery({ queryKey: ["/api/collections"] });
  const { data: products } = useQuery({ queryKey: ["/api/products"] });

  const createDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      const discountData: InsertDiscount = {
        code: data.code,
        name: data.name,
        type: data.type,
        value: data.value,
        appliesTo: data.appliesTo as "specific_products" | "specific_collections",
        customerEligibility: data.customerEligibility,
        startsAt: data.startDate ? new Date(`${data.startDate}T${data.startTime || "00:00"}`) : new Date(),
        expiresAt: data.hasEndDate && data.endDate ? new Date(`${data.endDate}T${data.endTime || "23:59"}`) : null,
        usageLimit: data.hasUsageLimit ? data.totalUsageLimit : null,
        isActive: true,
        appliesTo: "specific_products"
      };

      return await apiRequest("POST", "/api/discounts", discountData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Discount created successfully"
      });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      setLocation("/discounts");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: ExtendedDiscountForm) => {
    createDiscountMutation.mutate(data);
  };

  const generateRandomCode = () => {
    const randomCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    form.setValue("code", randomCode);
  };

  const getDiscountTypeTitle = () => {
    switch (discountType) {
      case "amount_off_products":
        return "Amount off products";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "amount_off_order":
        return "Amount off order";
      case "free_shipping":
        return "Free shipping";
      default:
        return "Create discount";
    }
  };

  const filteredProducts = products?.filter((product: any) =>
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase())
  ) || [];

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/discounts")}
          className="p-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          {getDiscountTypeTitle()}
        </h1>
      </div>

      {discountType === "buy_x_get_y" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Buy X Get Y Form */}
          <div className="lg:col-span-2 space-y-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Method Section */}
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium mb-3 block">Method</label>
                        <div className="flex gap-2">
                          <Button 
                            type="button"
                            variant={watchMethod === "discount_code" ? "default" : "outline"}
                            size="sm"
                            onClick={() => form.setValue("method", "discount_code")}
                          >
                            Discount code
                          </Button>
                          <Button 
                            type="button"
                            variant={watchMethod === "automatic_discount" ? "default" : "outline"}
                            size="sm"
                            onClick={() => form.setValue("method", "automatic_discount")}
                          >
                            Automatic discount
                          </Button>
                        </div>
                      </div>

                      {watchMethod === "discount_code" && (
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="code"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium">
                                  Discount Code
                                  <button
                                    type="button"
                                    onClick={generateRandomCode}
                                    className="ml-2 text-blue-600 hover:text-blue-800 text-sm underline"
                                  >
                                    Generate random code
                                  </button>
                                </FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Enter discount code" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      )}

                      {watchMethod === "automatic_discount" && (
                        <div className="space-y-4">
                          <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel className="text-sm font-medium">Title</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="e.g., Buy 2 get 1 free" />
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

                {/* Customer Buys Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Customer buys</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="customerBuysQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                min="1"
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div>
                        <label className="text-sm font-medium">Products</label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select products" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="specific_products">Specific products</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search products"
                          value={productSearchTerm}
                          onChange={(e) => setProductSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      {productSearchTerm && (
                        <div className="max-h-48 overflow-y-auto border rounded-md p-2 space-y-2">
                          {filteredProducts.length > 0 ? (
                            filteredProducts.map((product: any) => (
                              <div key={product.id} className="flex items-start gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded">
                                <Checkbox
                                  id={`buy-product-${product.id}`}
                                  checked={form.watch("customerBuysProducts").includes(product.id)}
                                  onCheckedChange={(checked) => {
                                    const current = form.watch("customerBuysProducts");
                                    if (checked) {
                                      form.setValue("customerBuysProducts", [...current, product.id]);
                                    } else {
                                      form.setValue("customerBuysProducts", current.filter(id => id !== product.id));
                                    }
                                  }}
                                  className="mt-1"
                                />
                                <div className="flex-1 min-w-0">
                                  <label htmlFor={`buy-product-${product.id}`} className="text-sm font-medium cursor-pointer block">
                                    {product.name}
                                  </label>
                                  <p className="text-sm font-medium text-green-600 mt-1">
                                    ${Number(product.price || 0).toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-8 text-gray-500">
                              <p>No products found matching "{productSearchTerm}"</p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Customer Gets Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Customer gets</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="customerGetsQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantity</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                min="1"
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div>
                        <label className="text-sm font-medium">Products</label>
                        <Select>
                          <SelectTrigger>
                            <SelectValue placeholder="Select products" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="specific_products">Specific products</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* At a discounted value Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">At a discounted value</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="percentage"
                          value="percentage"
                          checked={form.watch("discountType") === "percentage"}
                          onChange={(e) => form.setValue("discountType", e.target.value as "percentage")}
                        />
                        <label htmlFor="percentage" className="font-medium">
                          Percentage
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="amount_off"
                          value="amount_off"
                          checked={form.watch("discountType") === "amount_off"}
                          onChange={(e) => form.setValue("discountType", e.target.value as "amount_off")}
                        />
                        <label htmlFor="amount_off" className="font-medium">
                          Amount off each
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="free"
                          value="free"
                          checked={form.watch("discountType") === "free"}
                          onChange={(e) => form.setValue("discountType", e.target.value as "free")}
                        />
                        <label htmlFor="free" className="font-medium">
                          Free
                        </label>
                      </div>
                    </div>

                    {form.watch("discountType") !== "free" && (
                      <div>
                        <FormField
                          control={form.control}
                          name="discountValue"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <div className="relative">
                                  <Input
                                    {...field}
                                    type="number"
                                    min="0"
                                    placeholder="0"
                                    onChange={(e) => field.onChange(Number(e.target.value))}
                                    className="pr-8"
                                  />
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                                    {form.watch("discountType") === "percentage" ? "%" : "$"}
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Eligibility Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Eligibility</CardTitle>
                    <p className="text-sm text-gray-600">
                      Redeemable on all sales channels you have set up
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="all_customers"
                          value="all_customers"
                          checked={form.watch("eligibility") === "all_customers"}
                          onChange={(e) => form.setValue("eligibility", e.target.value as "all_customers")}
                        />
                        <label htmlFor="all_customers" className="font-medium">
                          All customers
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="specific_customer_segments"
                          value="specific_customer_segments"
                          checked={form.watch("eligibility") === "specific_customer_segments"}
                          onChange={(e) => form.setValue("eligibility", e.target.value as "specific_customer_segments")}
                        />
                        <label htmlFor="specific_customer_segments" className="font-medium">
                          Specific customer segments
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="specific_customers"
                          value="specific_customers"
                          checked={form.watch("eligibility") === "specific_customers"}
                          onChange={(e) => form.setValue("eligibility", e.target.value as "specific_customers")}
                        />
                        <label htmlFor="specific_customers" className="font-medium">
                          Specific customers
                        </label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Maximum discount uses Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3 p-3">
                      <Checkbox
                        checked={watchHasUsageLimit}
                        onCheckedChange={(checked) => form.setValue("hasUsageLimit", !!checked)}
                        className="mt-1"
                      />
                      <div className="space-y-1">
                        <label className="text-base font-medium">
                          Limit number of times this discount can be used in total
                        </label>
                      </div>
                    </div>

                    {watchHasUsageLimit && (
                      <FormField
                        control={form.control}
                        name="totalUsageLimit"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                placeholder="1"
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <div className="flex items-start gap-3 p-3">
                      <Checkbox
                        checked={watchMaxUsesPerCustomer}
                        onCheckedChange={(checked) => form.setValue("maxUsesPerCustomer", !!checked)}
                        className="mt-1"
                      />
                      <div className="space-y-1">
                        <label className="text-base font-medium">
                          Limit to one use per customer
                        </label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Combinations Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Combinations</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3 p-3">
                        <Checkbox
                          checked={form.watch("combineWithProductDiscounts")}
                          onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                          className="mt-1"
                        />
                        <div className="space-y-1">
                          <label className="text-base font-medium">
                            Product discounts
                          </label>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-3">
                        <Checkbox
                          checked={form.watch("combineWithOrderDiscounts")}
                          onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                          className="mt-1"
                        />
                        <div className="space-y-1">
                          <label className="text-base font-medium">
                            Order discounts
                          </label>
                        </div>
                      </div>

                      <div className="flex items-start gap-3 p-3">
                        <Checkbox
                          checked={form.watch("combineWithShippingDiscounts")}
                          onCheckedChange={(checked) => form.setValue("combineWithShippingDiscounts", !!checked)}
                          className="mt-1"
                        />
                        <div className="space-y-1">
                          <label className="text-base font-medium">
                            Shipping discounts
                          </label>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Active dates Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Active dates</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start date</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="date"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="startTime"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start time (HKT)</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                type="time"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="flex items-start gap-3 p-3">
                      <Checkbox
                        checked={watchHasEndDate}
                        onCheckedChange={(checked) => form.setValue("hasEndDate", !!checked)}
                        className="mt-1"
                      />
                      <div className="space-y-1">
                        <label className="text-base font-medium">
                          Set end date
                        </label>
                      </div>
                    </div>

                    {watchHasEndDate && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="endDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End date</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="date"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="endTime"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End time (HKT)</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="time"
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

                {/* Save Button */}
                <div className="flex justify-end gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation("/discounts")}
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
          </div>

          {/* Right Column - Summary */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    {form.watch("code") ? "Discount code" : "No discount code yet"}
                  </CardTitle>
                  {form.watch("code") && (
                    <Button variant="ghost" size="sm" onClick={generateRandomCode}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {form.watch("code") && (
                  <div>
                    <label className="text-sm font-medium">Code</label>
                    <p className="text-lg font-mono bg-gray-100 dark:bg-gray-800 p-2 rounded">
                      {form.watch("code")}
                    </p>
                  </div>
                )}

                <div>
                  <label className="text-sm font-medium">Type</label>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">Buy X Get Y</Badge>
                    <Edit className="h-4 w-4 text-gray-400" />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Summary</label>
                  <ul className="mt-2 text-sm text-gray-600 dark:text-gray-400 space-y-1">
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
          </div>
        </div>
      ) : (
        <div>Other discount forms</div>
      )}
    </div>
  );
}