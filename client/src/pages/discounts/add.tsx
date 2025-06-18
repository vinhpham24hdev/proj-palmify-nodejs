import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
  FormDescription,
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
import { ArrowLeft, Search, Edit } from "lucide-react";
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
  salesChannelAccess: z.boolean().default(false),
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

export default function AddDiscountPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");

  // Get discount type from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const discountType = urlParams.get('type') || 'amount_off_products';

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      type: discountType,
      method: "discount_code",
      discountType: "percentage",
      discountValue: 0,
      appliesTo: "specific_collections",
      eligibility: "all_customers",
      minimumRequirement: "no_minimum",
      isActive: true,
      maxUses: false,
      maxUsesPerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      selectedCollections: [],
      salesChannelAccess: false,
    },
  });

  const watchMethod = form.watch("method");
  const watchAppliesTo = form.watch("appliesTo");
  const watchEligibility = form.watch("eligibility");
  const watchMinimumRequirement = form.watch("minimumRequirement");
  const watchMaxUses = form.watch("maxUses");
  const watchMaxUsesPerCustomer = form.watch("maxUsesPerCustomer");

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
        startsAt: null,
        expiresAt: null,
        appliesTo: data.appliesTo,
        targetCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        targetProductIds: null,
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Method Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="method"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex gap-6"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="discount_code" id="discount_code" />
                              <Label htmlFor="discount_code" className="font-medium">
                                Discount code
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="automatic_discount" id="automatic_discount" />
                              <Label htmlFor="automatic_discount" className="font-medium">
                                Automatic discount
                              </Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchMethod === "discount_code" && (
                    <div className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium mb-2 block">
                          Discount Code
                          <button
                            type="button"
                            onClick={generateRandomCode}
                            className="ml-2 text-blue-600 hover:text-blue-800 text-sm underline"
                          >
                            Generate random code
                          </button>
                        </Label>
                        <FormField
                          control={form.control}
                          name="code"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input {...field} placeholder="Enter discount code" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <p className="text-sm text-gray-500 mt-1">
                          Customers must enter this code at checkout.
                        </p>
                      </div>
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
                              <SelectItem value="all_products">All products</SelectItem>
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
                            <FormField
                              key={collection.id}
                              control={form.control}
                              name="selectedCollections"
                              render={({ field }) => {
                                return (
                                  <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(collection.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...field.value, collection.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== collection.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="text-sm font-normal">
                                      {collection.name}
                                    </FormLabel>
                                  </FormItem>
                                )
                              }}
                            />
                          ))}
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
                  <FormField
                    control={form.control}
                    name="eligibility"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="space-y-3"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="all_customers" id="all_customers" />
                              <Label htmlFor="all_customers" className="font-medium">
                                All customers
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="specific_customer_segments" id="specific_customer_segments" />
                              <Label htmlFor="specific_customer_segments" className="font-medium">
                                Specific customer segments
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="specific_customers" id="specific_customers" />
                              <Label htmlFor="specific_customers" className="font-medium">
                                Specific customers
                              </Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Minimum Purchase Requirements */}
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
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="space-y-3"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="no_minimum" id="no_minimum" />
                              <Label htmlFor="no_minimum" className="font-medium">
                                No minimum requirements
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="minimum_purchase_amount" id="minimum_purchase_amount" />
                              <Label htmlFor="minimum_purchase_amount" className="font-medium">
                                Minimum purchase amount (HK$)
                              </Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="minimum_quantity" id="minimum_quantity" />
                              <Label htmlFor="minimum_quantity" className="font-medium">
                                Minimum quantity of items
                              </Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchMinimumRequirement === "minimum_purchase_amount" && (
                    <FormField
                      control={form.control}
                      name="minimumPurchaseAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              placeholder="0.00"
                              onChange={(e) => field.onChange(Number(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {watchMinimumRequirement === "minimum_quantity" && (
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

              {/* Maximum Discount Uses */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="maxUses"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-medium">
                            Limit number of times this discount can be used in total
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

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

                  <FormField
                    control={form.control}
                    name="maxUsesPerCustomer"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-medium">
                            Limit to one use per customer
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  {watchMaxUsesPerCustomer && (
                    <FormField
                      control={form.control}
                      name="customerUsageLimit"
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
                </CardContent>
              </Card>

              {/* Combinations */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="combineWithProductDiscounts"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-medium">
                            Product discounts
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="combineWithOrderDiscounts"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-medium">
                            Order discounts
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="combineWithShippingDiscounts"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base font-medium">
                            Shipping discounts
                          </FormLabel>
                        </div>
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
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
                  <Label className="text-sm font-medium">Code</Label>
                  <p className="text-lg font-mono bg-gray-100 dark:bg-gray-800 p-2 rounded">
                    {form.watch("code")}
                  </p>
                </div>
              )}

              <div>
                <Label className="text-sm font-medium">Type</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="secondary">Amount off products</Badge>
                  <Edit className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">Product discount</span>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium">Details</Label>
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
              <FormField
                control={form.control}
                name="salesChannelAccess"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between">
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm">
                        Allow discount to be featured on selected channels
                      </FormLabel>
                    </div>
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}