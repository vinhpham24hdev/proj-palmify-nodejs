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
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount, Collection } from "@shared/schema";
import { ArrowLeft, Search, Edit, X } from "lucide-react";
import { z } from "zod";

// Extended form schema for the UI
const extendedDiscountSchema = insertDiscountSchema.extend({
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  discountValue: z.number().min(0),
  discountType: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  appliesTo: z.enum(["all_products", "specific_collections", "specific_products"]).default("all_products"),
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]).default("no_minimum"),
  minimumPurchaseAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  maxUses: z.boolean().default(false),
  maxUsesPerCustomer: z.boolean().default(false),
  totalUsageLimit: z.number().optional(),
  customerUsageLimit: z.number().optional(),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  selectedCollections: z.array(z.number()).default([]),
  selectedProducts: z.array(z.number()).default([]),
  selectedCustomers: z.array(z.number()).default([]),
  salesChannelAccess: z.boolean().default(false),
  startDate: z.string().default(new Date().toISOString().split('T')[0]),
  startTime: z.string().default("10:49"),
  hasEndDate: z.boolean().default(false),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

export default function AddDiscountPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");

  // Get discount type from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const discountType = urlParams.get('type') || 'amount_off_products';

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      type: discountType,
      value: 0,
      method: "discount_code",
      discountType: "percentage",
      discountValue: 0,
      appliesTo: "specific_products",
      eligibility: "all_customers",
      minimumRequirement: "no_minimum",
      isActive: true,
      maxUses: false,
      maxUsesPerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      selectedCollections: [],
      selectedProducts: [],
      selectedCustomers: [],
      salesChannelAccess: false,
      minimumPurchaseAmount: 0,
      minimumQuantity: 1,
      startDate: new Date().toISOString().split('T')[0],
      startTime: "22:49",
      hasEndDate: false,
      endDate: new Date().toISOString().split('T')[0],
      endTime: "22:49",
    },
  });

  const watchMethod = form.watch("method");
  const watchAppliesTo = form.watch("appliesTo");
  const watchEligibility = form.watch("eligibility");
  const watchMinimumRequirement = form.watch("minimumRequirement");
  const watchMaxUses = form.watch("maxUses");
  const watchMaxUsesPerCustomer = form.watch("maxUsesPerCustomer");
  const watchHasEndDate = form.watch("hasEndDate");

  const generateRandomCode = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    form.setValue("code", code);
  };

  const createDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      // Transform the form data to match the API schema
      const discountData: InsertDiscount = {
        name: data.name,
        code: data.code,
        description: data.description || null,
        type: data.type,
        discountType: data.discountType,
        value: data.discountValue,
        minimumOrderAmount: data.minimumPurchaseAmount || null,
        usageLimit: data.totalUsageLimit || null,
        customerUsageLimit: data.customerUsageLimit || null,
        isActive: data.isActive,
        startsAt: new Date(`${data.startDate}T${data.startTime}`),
        expiresAt: data.hasEndDate && data.endDate && data.endTime ? new Date(`${data.endDate}T${data.endTime}`) : null,
        appliesTo: data.appliesTo,
        targetCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        targetProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibilityType: data.eligibility,
        eligibilityCustomerIds: null,
        eligibilityCustomerSegmentIds: null,
        minimumQuantity: data.minimumQuantity || null,
        maximumDiscountAmount: null,
        combineWithOtherDiscounts: data.combineWithProductDiscounts || data.combineWithOrderDiscounts || data.combineWithShippingDiscounts,
      };

      return apiRequest("POST", "/api/discounts", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Discount created successfully",
      });
      setLocation("/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ExtendedDiscountForm) => {
    createDiscountMutation.mutate(data);
  };

  const filteredCollections = collections.filter((collection: Collection) =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredProducts = products.filter((product: any) => {
    if (!productSearchTerm) return true; // Show all products when no search term
    const searchLower = productSearchTerm.toLowerCase();
    return (
      product.name.toLowerCase().includes(searchLower) ||
      product.sku?.toLowerCase().includes(searchLower) ||
      product.description?.toLowerCase().includes(searchLower)
    );
  });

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
                                <p className="text-sm text-gray-500">
                                  Customers must enter this code at checkout.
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

                {/* Customer buys Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Customer buys</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-4">
                      <div>
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-2">
                            <input 
                              type="radio" 
                              id="min_quantity" 
                              name="customer_buys" 
                              defaultChecked
                              className="w-4 h-4"
                            />
                            <label htmlFor="min_quantity" className="text-sm font-medium">
                              Minimum quantity of items
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input 
                              type="radio" 
                              id="min_purchase" 
                              name="customer_buys"
                              className="w-4 h-4"
                            />
                            <label htmlFor="min_purchase" className="text-sm font-medium">
                              Minimum purchase amount
                            </label>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium mb-2 block">Quantity</label>
                          <Input type="number" defaultValue="1" className="w-full" />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Any items from</label>
                          <Select defaultValue="specific_products">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="specific_products">Specific products</SelectItem>
                              <SelectItem value="specific_collections">Specific collections</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <div className="flex-1 relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input 
                            placeholder="Search products" 
                            className="pl-10"
                          />
                        </div>
                        <Button type="button" variant="outline">Browse</Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Customer gets Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Customer gets</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-gray-600">
                      Customers must add the quantity of items specified below to their cart.
                    </p>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium mb-2 block">Quantity</label>
                        <Input type="number" defaultValue="1" className="w-full" />
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-2 block">Any items from</label>
                        <Select defaultValue="specific_products">
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="specific_products">Specific products</SelectItem>
                            <SelectItem value="specific_collections">Specific collections</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input 
                          placeholder="Search products" 
                          className="pl-10"
                        />
                      </div>
                      <Button type="button" variant="outline">Browse</Button>
                    </div>
                  </CardContent>
                </Card>

                {/* At a discounted value Section */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">At a discounted value</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="percentage" 
                            name="discount_value" 
                            defaultChecked
                            className="w-4 h-4"
                          />
                          <label htmlFor="percentage" className="text-sm font-medium">
                            Percentage
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="amount_off" 
                            name="discount_value"
                            className="w-4 h-4"
                          />
                          <label htmlFor="amount_off" className="text-sm font-medium">
                            Amount off each
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <input 
                            type="radio" 
                            id="free" 
                            name="discount_value"
                            className="w-4 h-4"
                          />
                          <label htmlFor="free" className="text-sm font-medium">
                            Free
                          </label>
                        </div>
                      </div>

                      <div className="w-32">
                        <div className="relative">
                          <Input 
                            type="number" 
                            placeholder="0"
                            className="pr-8"
                          />
                          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                            %
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox id="max_uses" />
                        <label htmlFor="max_uses" className="text-sm font-medium">
                          Set a maximum number of uses per order
                        </label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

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

          {/* Right Column - Summary for Buy X Get Y */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">
                  {form.watch("code") ? "Discount code" : "No discount code yet"}
                </CardTitle>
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
                    <Badge variant="secondary">Buy X get Y</Badge>
                    <Edit className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">Product discount</span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium">Details</label>
                  <ul className="text-sm text-gray-600 mt-1 space-y-1">
                    <li>• For Online Store</li>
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
                <div className="flex items-center space-x-2">
                  <Checkbox id="sales_channel" />
                  <label htmlFor="sales_channel" className="text-sm">
                    Allow discount to be featured on selected channels
                  </label>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Form */}
          <div className="lg:col-span-2 space-y-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Discount Name Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">General Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">
                          Discount Title
                        </FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter discount name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Method Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-6">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="discount_code"
                        value="discount_code"
                        checked={form.watch("method") === "discount_code"}
                        onChange={(e) => form.setValue("method", e.target.value as "discount_code")}
                      />
                      <label htmlFor="discount_code" className="font-medium">
                        Discount code
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="automatic_discount"
                        value="automatic_discount"
                        checked={form.watch("method") === "automatic_discount"}
                        onChange={(e) => form.setValue("method", e.target.value as "automatic_discount")}
                      />
                      <label htmlFor="automatic_discount" className="font-medium">
                        Automatic discount
                      </label>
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
                            <p className="text-sm text-gray-500">
                              Customers must enter this code at checkout.
                            </p>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Discount Value Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Discount Value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <FormField
                        control={form.control}
                        name="discountType"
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
                    </div>
                    <div className="flex-1">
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
                  </div>
                </CardContent>
              </Card>

              {/* Applies to Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Applies to</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="appliesTo"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="specific_collections">Specific collections</SelectItem>
                              <SelectItem value="specific_products">Specific products</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchAppliesTo === "specific_collections" && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search collections"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <Button variant="outline" type="button">
                          Browse
                        </Button>
                      </div>
                      
                      {filteredCollections.length > 0 && (
                        <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
                          {filteredCollections.map((collection: Collection) => (
                            <div key={collection.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`collection-${collection.id}`}
                                checked={form.watch("selectedCollections").includes(collection.id)}
                                onCheckedChange={(checked) => {
                                  const current = form.watch("selectedCollections");
                                  if (checked) {
                                    form.setValue("selectedCollections", [...current, collection.id]);
                                  } else {
                                    form.setValue("selectedCollections", current.filter(id => id !== collection.id));
                                  }
                                }}
                              />
                              <label htmlFor={`collection-${collection.id}`} className="text-sm font-normal">
                                {collection.name}
                              </label>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {watchAppliesTo === "specific_products" && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search products"
                            value={productSearchTerm}
                            onChange={(e) => setProductSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <Button variant="outline" type="button">
                          Browse
                        </Button>
                      </div>
                      
                      {form.watch("selectedProducts").length > 0 && (
                        <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                          <p className="text-sm text-blue-700 dark:text-blue-300">
                            {form.watch("selectedProducts").length} product(s) selected
                          </p>
                        </div>
                      )}

                      {productSearchTerm && (
                        <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                          {filteredProducts.length > 0 ? (
                            filteredProducts.map((product: any) => (
                              <div key={product.id} className="flex items-start space-x-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded">
                                <Checkbox
                                  id={`product-${product.id}`}
                                  checked={form.watch("selectedProducts").includes(product.id)}
                                  onCheckedChange={(checked) => {
                                    const current = form.watch("selectedProducts");
                                    if (checked) {
                                      form.setValue("selectedProducts", [...current, product.id]);
                                    } else {
                                      form.setValue("selectedProducts", current.filter(id => id !== product.id));
                                    }
                                  }}
                                  className="mt-1"
                                />
                                <div className="flex-1 min-w-0">
                                  <label htmlFor={`product-${product.id}`} className="text-sm font-medium cursor-pointer block">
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

                  {/* Customer Selection Interface */}
                  {watchEligibility === "specific_customers" && (
                    <div className="mt-4 space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Search and select customers</label>
                        <Input
                          placeholder="Search customers..."
                          value={customerSearchTerm}
                          onChange={(e) => setCustomerSearchTerm(e.target.value)}
                          className="w-full"
                        />
                      </div>

                      {/* Customer Search Results */}
                      {customerSearchTerm && (
                        <div className="border rounded-lg max-h-48 overflow-y-auto">
                          {customers
                            .filter((customer: any) =>
                              customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                              customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                            )
                            .map((customer: any) => (
                              <div
                                key={customer.id}
                                className="p-3 border-b last:border-b-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                                onClick={() => {
                                  const selectedCustomers = form.getValues("selectedCustomers");
                                  if (!selectedCustomers.includes(customer.id)) {
                                    form.setValue("selectedCustomers", [...selectedCustomers, customer.id]);
                                  }
                                  setCustomerSearchTerm("");
                                }}
                              >
                                <div className="flex justify-between items-center">
                                  <div>
                                    <div className="font-medium">{customer.name}</div>
                                    <div className="text-sm text-gray-500">{customer.email}</div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          {customers.filter((customer: any) =>
                            customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                            customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                          ).length === 0 && (
                            <div className="p-3 text-center text-gray-500">
                              No customers found
                            </div>
                          )}
                        </div>
                      )}

                      {/* Selected Customers */}
                      {form.watch("selectedCustomers").length > 0 && (
                        <div className="space-y-2">
                          <label className="text-sm font-medium">Selected customers:</label>
                          <div className="space-y-2 max-h-32 overflow-y-auto">
                            {form.watch("selectedCustomers").map((customerId: number) => {
                              const customer = customers.find((c: any) => c.id === customerId);
                              if (!customer) return null;
                              return (
                                <div
                                  key={customerId}
                                  className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded"
                                >
                                  <div>
                                    <div className="font-medium text-sm">{customer.name}</div>
                                    <div className="text-xs text-gray-500">{customer.email}</div>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const selectedCustomers = form.getValues("selectedCustomers");
                                      form.setValue(
                                        "selectedCustomers",
                                        selectedCustomers.filter((id: number) => id !== customerId)
                                      );
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Minimum Purchase Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Minimum purchase requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="no_minimum"
                        value="no_minimum"
                        checked={form.watch("minimumRequirement") === "no_minimum"}
                        onChange={(e) => form.setValue("minimumRequirement", e.target.value as "no_minimum")}
                      />
                      <label htmlFor="no_minimum" className="font-medium">
                        No minimum requirements
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="minimum_purchase_amount"
                        value="minimum_purchase_amount"
                        checked={form.watch("minimumRequirement") === "minimum_purchase_amount"}
                        onChange={(e) => form.setValue("minimumRequirement", e.target.value as "minimum_purchase_amount")}
                      />
                      <label htmlFor="minimum_purchase_amount" className="font-medium">
                        Minimum purchase amount (HK$)
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id="minimum_quantity"
                        value="minimum_quantity"
                        checked={form.watch("minimumRequirement") === "minimum_quantity"}
                        onChange={(e) => form.setValue("minimumRequirement", e.target.value as "minimum_quantity")}
                      />
                      <label htmlFor="minimum_quantity" className="font-medium">
                        Minimum quantity of items
                      </label>
                    </div>
                  </div>

                  {watchMinimumRequirement === "minimum_purchase_amount" && (
                    <div className="space-y-3">
                      <FormField
                        control={form.control}
                        name="minimumPurchaseAmount"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                                  HK$
                                </span>
                                <Input
                                  {...field}
                                  type="number"
                                  placeholder="0.00"
                                  className="pl-12"
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <p className="text-sm text-gray-500">
                        Applies only to selected products.
                      </p>
                    </div>
                  )}

                  {watchMinimumRequirement === "minimum_quantity" && (
                    <div className="space-y-3">
                      <FormField
                        control={form.control}
                        name="minimumQuantity"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                {...field}
                                type="number"
                                placeholder="1"
                                min="1"
                                className="max-w-xs"
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <p className="text-sm text-gray-500">
                        Applies only to selected products.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Maximum Discount Uses */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <label className="text-base font-medium">
                        Limit number of times this discount can be used in total
                      </label>
                    </div>
                    <Checkbox
                      checked={watchMaxUses}
                      onCheckedChange={(checked) => form.setValue("maxUses", !!checked)}
                    />
                  </div>

                  {watchMaxUses && (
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

                  <div className="flex items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <label className="text-base font-medium">
                        Limit to one use per customer
                      </label>
                    </div>
                    <Checkbox
                      checked={watchMaxUsesPerCustomer}
                      onCheckedChange={(checked) => form.setValue("maxUsesPerCustomer", !!checked)}
                    />
                  </div>


                </CardContent>
              </Card>

              {/* Combinations */}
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
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          Each eligible item in the cart may receive up to one product discount
                        </p>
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
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          All eligible order discounts will apply in addition to eligible product discounts
                        </p>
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
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          The largest eligible shipping discount will apply in addition to eligible product discounts
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      This discount won't combine with any other discount at checkout
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Active dates */}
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
                  <Badge variant="secondary">Amount off products</Badge>
                  <Edit className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">Product discount</span>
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
        </div>
        </div>
      ) : (
        <div>Other discount forms</div>
      )}
    </div>
  );
}