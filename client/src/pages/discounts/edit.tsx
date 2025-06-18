import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useRoute } from "wouter";
import { ArrowLeft, Tag, Percent, Gift, Truck, Search } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const discountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  code: z.string().min(1, "Code is required").regex(/^[A-Z0-9_-]+$/, "Code must contain only uppercase letters, numbers, underscores, and hyphens"),
  description: z.string().optional(),
  type: z.enum(["amount_off_products", "buy_x_get_y", "amount_off_order", "free_shipping"]),
  value: z.number().min(0).optional(),
  isPercentage: z.boolean().default(false),
  minimumOrderAmount: z.number().min(0).optional(),
  usageLimit: z.number().min(1).optional(),
  usageLimitPerCustomer: z.number().min(1).optional(),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  isActive: z.boolean().default(true),
  appliesToProducts: z.array(z.number()).optional(),
  excludesProducts: z.array(z.number()).optional(),
  appliesToCategories: z.array(z.number()).optional(),
  excludesCategories: z.array(z.number()).optional(),
  appliesToCustomers: z.array(z.number()).optional(),
  excludesCustomers: z.array(z.number()).optional(),
  buyXQuantity: z.number().min(1).optional(),
  getYQuantity: z.number().min(1).optional(),
  getYDiscount: z.number().min(0).max(100).optional(),
});

type DiscountFormData = z.infer<typeof discountSchema>;

interface Discount {
  id: number;
  name: string;
  code: string;
  description?: string;
  type: "amount_off_products" | "buy_x_get_y" | "amount_off_order" | "free_shipping";
  value?: number;
  isPercentage: boolean;
  minimumOrderAmount?: number;
  usageLimit?: number;
  usageLimitPerCustomer?: number;
  usedCount: number;
  startsAt?: string;
  endsAt?: string;
  isActive: boolean;
  buyXQuantity?: number;
  getYQuantity?: number;
  getYDiscount?: number;
  createdAt: string;
}

const discountTypes = [
  {
    value: "amount_off_products",
    label: "Amount off products",
    description: "Discount specific products by a fixed amount or percentage",
    icon: Tag,
  },
  {
    value: "buy_x_get_y",
    label: "Buy X get Y",
    description: "Customers must buy X quantity to get Y quantity at a discount",
    icon: Gift,
  },
  {
    value: "amount_off_order",
    label: "Amount off order",
    description: "Discount the entire order by a fixed amount or percentage",
    icon: Percent,
  },
  {
    value: "free_shipping",
    label: "Free shipping",
    description: "Provide free shipping on orders",
    icon: Truck,
  },
];

export default function EditDiscount() {
  const [match, params] = useRoute("/discounts/:id/edit");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const discountId = params?.id ? parseInt(params.id) : 0;

  const { data: discount, isLoading } = useQuery<Discount>({
    queryKey: ["/api/discounts", discountId],
    enabled: !!discountId,
  });

  const form = useForm<DiscountFormData>({
    resolver: zodResolver(discountSchema),
    defaultValues: {
      isPercentage: false,
      isActive: true,
      appliesToProducts: [],
      excludesProducts: [],
      appliesToCategories: [],
      excludesCategories: [],
      appliesToCustomers: [],
      excludesCustomers: [],
    },
  });

  useEffect(() => {
    if (discount) {
      form.reset({
        name: discount.name,
        code: discount.code,
        description: discount.description || "",
        type: discount.type,
        value: discount.value,
        isPercentage: discount.isPercentage,
        minimumOrderAmount: discount.minimumOrderAmount,
        usageLimit: discount.usageLimit,
        usageLimitPerCustomer: discount.usageLimitPerCustomer,
        startsAt: discount.startsAt ? new Date(discount.startsAt).toISOString().slice(0, 16) : "",
        endsAt: discount.endsAt ? new Date(discount.endsAt).toISOString().slice(0, 16) : "",
        isActive: discount.isActive,
        buyXQuantity: discount.buyXQuantity,
        getYQuantity: discount.getYQuantity,
        getYDiscount: discount.getYDiscount,
      });
    }
  }, [discount, form]);

  const selectedType = form.watch("type");
  const isPercentage = form.watch("isPercentage");

  const updateDiscountMutation = useMutation({
    mutationFn: async (data: DiscountFormData) => {
      await apiRequest("PATCH", `/api/discounts/${discountId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts", discountId] });
      toast({
        title: "Discount updated",
        description: "The discount has been updated successfully.",
      });
      setLocation("/discounts");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update discount. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DiscountFormData) => {
    updateDiscountMutation.mutate(data);
  };

  const generateCode = () => {
    const name = form.getValues("name");
    if (name) {
      const code = name.toUpperCase().replace(/\s+/g, "_").replace(/[^A-Z0-9_-]/g, "");
      form.setValue("code", code);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!discount) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">Discount not found</h2>
            <p className="text-gray-500 dark:text-gray-400">The discount you're looking for doesn't exist.</p>
            <Button onClick={() => setLocation("/discounts")} className="mt-4">
              Back to Discounts
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button
            variant="ghost"
            onClick={() => setLocation("/discounts")}
            className="mr-4"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit discount</h1>
            <p className="text-gray-500 dark:text-gray-400">
              Modify discount settings and configuration
            </p>
          </div>
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-400">
          Used {discount.usedCount} times
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Summer Sale 2024" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount Code</FormLabel>
                      <div className="flex space-x-2">
                        <FormControl>
                          <Input
                            placeholder="e.g., SUMMER2024"
                            {...field}
                            className="uppercase"
                            onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                          />
                        </FormControl>
                        <Button type="button" variant="outline" onClick={generateCode}>
                          Generate
                        </Button>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Internal description for this discount"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Discount Type</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {discountTypes.map((type) => {
                          const Icon = type.icon;
                          return (
                            <div
                              key={type.value}
                              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                                field.value === type.value
                                  ? "border-primary bg-primary/5"
                                  : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                              }`}
                              onClick={() => field.onChange(type.value)}
                            >
                              <div className="flex items-start space-x-3">
                                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div className="flex-1">
                                  <h3 className="font-medium">{type.label}</h3>
                                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                                    {type.description}
                                  </p>
                                </div>
                                {field.value === type.value && (
                                  <Badge variant="default">Selected</Badge>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {selectedType && selectedType !== "free_shipping" && (
            <Card>
              <CardHeader>
                <CardTitle>Discount Value</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {selectedType === "buy_x_get_y" ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField
                      control={form.control}
                      name="buyXQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Buy Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              placeholder="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="getYQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Get Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              placeholder="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="getYDiscount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Get Y Discount (%)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="50"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="isPercentage"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Discount Type</FormLabel>
                            <Select value={field.value ? "percentage" : "fixed"} onValueChange={(value) => field.onChange(value === "percentage")}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select discount type" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="percentage">Percentage</SelectItem>
                                <SelectItem value="fixed">Fixed amount</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="value"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Value</FormLabel>
                            <FormControl>
                              <div className="relative">
                                {!isPercentage && (
                                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                                    $
                                  </span>
                                )}
                                <Input
                                  type="number"
                                  min="0"
                                  max={isPercentage ? "100" : undefined}
                                  step={isPercentage ? "1" : "0.01"}
                                  placeholder={isPercentage ? "10" : "5.00"}
                                  className={!isPercentage ? "pl-8 pr-8" : "pr-8"}
                                  {...field}
                                  onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                                />
                                {isPercentage && (
                                  <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                                    %
                                  </span>
                                )}
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4">
                      <FormLabel className="text-base font-medium">Applies to</FormLabel>
                      
                      <FormField
                        control={form.control}
                        name="appliesToProducts"
                        render={({ field }) => (
                          <FormItem>
                            <Select defaultValue="specific_collections">
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select what this discount applies to" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="all_products">All products</SelectItem>
                                <SelectItem value="specific_products">Specific products</SelectItem>
                                <SelectItem value="specific_collections">Specific collections</SelectItem>
                                <SelectItem value="specific_categories">Specific categories</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                          <Input
                            placeholder="Search collections"
                            className="pl-10"
                          />
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        </div>
                        <Button variant="outline" type="button">
                          Browse
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Usage & Validity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="usageLimit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Usage Limit (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="Unlimited"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="usageLimitPerCustomer"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Usage Limit Per Customer (Optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="Unlimited"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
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
                      <FormLabel>Start Date (Optional)</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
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
                      <FormLabel>End Date (Optional)</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="minimumOrderAmount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Minimum Order Amount (Optional)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                          $
                        </span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          className="pl-8"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="isActive"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">Active</FormLabel>
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        Enable this discount to make it available for use
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <div className="flex items-center justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/discounts")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateDiscountMutation.isPending}
            >
              {updateDiscountMutation.isPending ? "Updating..." : "Update Discount"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}