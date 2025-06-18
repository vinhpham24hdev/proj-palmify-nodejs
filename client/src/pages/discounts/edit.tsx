import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount, Discount } from "@shared/schema";
import { ArrowLeft, Info, Calendar, Users, Package, Settings } from "lucide-react";

export default function EditDiscountPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: discount, isLoading } = useQuery({
    queryKey: ["/api/discounts", id],
    queryFn: () => apiRequest("GET", `/api/discounts/${id}`),
  });

  const form = useForm<InsertDiscount>({
    resolver: zodResolver(insertDiscountSchema),
    defaultValues: {
      name: "",
      code: "",
      description: "",
      type: "percentage",
      value: 0,
      minimumOrderAmount: undefined,
      maximumDiscountAmount: undefined,
      usageLimit: undefined,
      isActive: true,
      startsAt: undefined,
      expiresAt: undefined,
      appliesTo: "all",
      eligibleProductIds: null,
      eligibleCollectionIds: null,
      customerEligibility: "all",
      eligibleCustomerIds: null,
      isFirstTimeCustomerOnly: false,
      combinable: false,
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
        minimumOrderAmount: discount.minimumOrderAmount || undefined,
        maximumDiscountAmount: discount.maximumDiscountAmount || undefined,
        usageLimit: discount.usageLimit || undefined,
        isActive: discount.isActive,
        startsAt: discount.startsAt ? new Date(discount.startsAt) : undefined,
        expiresAt: discount.expiresAt ? new Date(discount.expiresAt) : undefined,
        appliesTo: discount.appliesTo || "all",
        eligibleProductIds: discount.eligibleProductIds,
        eligibleCollectionIds: discount.eligibleCollectionIds,
        customerEligibility: discount.customerEligibility || "all",
        eligibleCustomerIds: discount.eligibleCustomerIds,
        isFirstTimeCustomerOnly: discount.isFirstTimeCustomerOnly,
        combinable: discount.combinable,
      });
    }
  }, [discount, form]);

  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const updateDiscountMutation = useMutation({
    mutationFn: async (data: InsertDiscount) => {
      const response = await apiRequest("PATCH", `/api/discounts/${id}`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts", id] });
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
      setLocation("/discounts");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: InsertDiscount) => {
    updateDiscountMutation.mutate(data);
  };

  const generateCode = () => {
    const prefix = form.getValues("name")
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .substring(0, 6);
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const code = `${prefix}${suffix}`;
    form.setValue("code", code);
  };

  const watchedType = form.watch("type");
  const watchedAppliesTo = form.watch("appliesTo");
  const watchedCustomerEligibility = form.watch("customerEligibility");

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
          <Button onClick={() => setLocation("/discounts")} className="mt-4">
            Back to discounts
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/discounts")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to discounts
        </Button>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Edit discount</h1>
          <p className="text-gray-600 dark:text-gray-300 mt-1">
            Update discount settings and configuration
          </p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  General
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount name</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g., Summer Sale"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          This is for your reference only
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount code</FormLabel>
                        <div className="flex gap-2">
                          <FormControl>
                            <Input
                              placeholder="e.g., SUMMER20"
                              {...field}
                              className="uppercase"
                              onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                            />
                          </FormControl>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={generateCode}
                          >
                            Generate
                          </Button>
                        </div>
                        <FormDescription>
                          Customers will enter this code at checkout
                        </FormDescription>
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
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe this discount..."
                          className="resize-none"
                          {...field}
                        />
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
                        <FormLabel className="text-base">
                          Active
                        </FormLabel>
                        <FormDescription>
                          Allow customers to use this discount
                        </FormDescription>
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

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Discount type and value
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select discount type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="percentage">Percentage</SelectItem>
                          <SelectItem value="fixed_amount">Fixed amount</SelectItem>
                          <SelectItem value="free_shipping">Free shipping</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {watchedType !== "free_shipping" && (
                  <FormField
                    control={form.control}
                    name="value"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          {watchedType === "percentage" ? "Percentage" : "Amount"}
                        </FormLabel>
                        <FormControl>
                          <div className="relative">
                            {watchedType === "fixed_amount" && (
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                            )}
                            <Input
                              type="number"
                              placeholder={watchedType === "percentage" ? "10" : "25.00"}
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              className={watchedType === "fixed_amount" ? "pl-8" : ""}
                            />
                            {watchedType === "percentage" && (
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                            )}
                          </div>
                        </FormControl>
                        <FormDescription>
                          {watchedType === "percentage" 
                            ? "Percentage off the order total"
                            : "Fixed dollar amount off"
                          }
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="minimumOrderAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum order amount (optional)</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                            <Input
                              type="number"
                              placeholder="0.00"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                              className="pl-8"
                            />
                          </div>
                        </FormControl>
                        <FormDescription>
                          Minimum order amount required to use this discount
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {watchedType === "percentage" && (
                    <FormField
                      control={form.control}
                      name="maximumDiscountAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Maximum discount amount (optional)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                              <Input
                                type="number"
                                placeholder="0.00"
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : undefined)}
                                className="pl-8"
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Cap the maximum discount amount
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Usage limits and dates
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="usageLimit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Usage limit (optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="Unlimited"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                        />
                      </FormControl>
                      <FormDescription>
                        Maximum number of times this discount can be used
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField
                    control={form.control}
                    name="startsAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start date (optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            {...field}
                            value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""}
                            onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormDescription>
                          When this discount becomes active
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="expiresAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End date (optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            {...field}
                            value={field.value ? new Date(field.value).toISOString().slice(0, 16) : ""}
                            onChange={(e) => field.onChange(e.target.value ? new Date(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormDescription>
                          When this discount expires
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Customer eligibility
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="customerEligibility"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer eligibility</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select customer eligibility" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All customers</SelectItem>
                          <SelectItem value="specific_customers">Specific customers</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isFirstTimeCustomerOnly"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          First-time customers only
                        </FormLabel>
                        <FormDescription>
                          Limit this discount to customers who haven't placed an order
                        </FormDescription>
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

                <FormField
                  control={form.control}
                  name="combinable"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Can be combined with other discounts
                        </FormLabel>
                        <FormDescription>
                          Allow this discount to be used with other discounts
                        </FormDescription>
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

            <div className="flex items-center justify-between pt-6">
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
                {updateDiscountMutation.isPending ? "Updating..." : "Update discount"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </div>
  );
}