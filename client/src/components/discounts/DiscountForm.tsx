import React, { useState, useEffect } from "react";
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
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount, Collection, Discount } from "@shared/schema";
import { ArrowLeft, Search, Filter, Users, Copy } from "lucide-react";
import { z } from "zod";

// Extended form schema for the UI
const extendedDiscountSchema = z.object({
  // Required base fields
  code: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(), // For automatic discounts
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed_amount", "free_shipping"]).default("percentage"),
  value: z.number().min(0).default(0),
  
  // Extended UI fields
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  discountValue: z.number().min(0).default(0),
  discountType: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  appliesTo: z.enum(["all_products", "specific_collections", "specific_products"]).default("all_products"),
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  minimumRequirement: z.enum(["no_minimum", "minimum_purchase_amount", "minimum_quantity"]).default("no_minimum"),
  
  // Additional fields
  maxUses: z.boolean().default(false),
  maxUsesPerCustomer: z.boolean().default(false),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  
  // Collection and product selections
  selectedCollections: z.array(z.number()).default([]),
  selectedProducts: z.array(z.number()).default([]),
  selectedCustomers: z.array(z.number()).default([]),
  
  // Sales channel and dates
  salesChannelAccess: z.boolean().default(false),
  startDate: z.string().default(""),
  startTime: z.string().default(""),
  hasEndDate: z.boolean().default(false),
  endDate: z.string().default(""),
  endTime: z.string().default(""),
  isActive: z.boolean().default(true),
  
  // Backend compatibility fields
  customerEligibility: z.enum(["all", "specific_segments", "specific_customers"]).default("all"),
  eligibleProductIds: z.array(z.number()).default([]),
  eligibleCollectionIds: z.array(z.number()).default([]),
  eligibleCustomerIds: z.array(z.string()).default([]),
  isFirstTimeCustomerOnly: z.boolean().default(false),
  combinable: z.boolean().default(false),
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

interface DiscountFormProps {
  mode: 'create' | 'edit';
  discountType?: string; // For create mode from URL params
  discount?: Discount; // For edit mode
  onSuccess: () => void;
  onCancel: () => void;
}

export default function DiscountForm({ mode, discountType, discount, onSuccess, onCancel }: DiscountFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [isProductBrowserOpen, setIsProductBrowserOpen] = useState(false);
  const [modalProductSearch, setModalProductSearch] = useState("");
  const [selectedModalProducts, setSelectedModalProducts] = useState<number[]>([]);
  const [showCollectionBrowseDialog, setShowCollectionBrowseDialog] = useState(false);
  const [modalCollectionSearch, setModalCollectionSearch] = useState("");
  const [selectedModalCollections, setSelectedModalCollections] = useState<number[]>([]);
  const [codeError, setCodeError] = useState<string | null>(null);

  // Get discount type for display
  const currentDiscountType = mode === 'create' ? (discountType || 'amount_off_products') : 
    (discount?.appliesTo === "all_products" || discount?.appliesTo === "specific_products" || discount?.appliesTo === "specific_collections") ? 'amount_off_products' : 'amount_off_order';

  // Get product type category based on discount type
  const getProductTypeCategory = () => {
    switch (currentDiscountType) {
      case "amount_off_products":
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

  // Get discount type title
  const getDiscountTypeTitle = () => {
    switch (currentDiscountType) {
      case "amount_off_products":
        return "Amount off products";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "amount_off_order":
        return "Amount off order";
      case "free_shipping":
        return "Free shipping";
      default:
        return "Amount off products";
    }
  };

  // Fetch collections
  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ['/api/collections'],
  });

  // Fetch products
  const { data: products = [] } = useQuery({
    queryKey: ['/api/products'],
  });

  // Fetch customers
  const { data: customersResponse } = useQuery({
    queryKey: ['/api/customers'],
  });
  
  const customers = customersResponse?.customers || [];

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      code: "",
      name: "",
      title: "",
      description: "",
      type: "percentage",
      value: 0,
      method: "discount_code",
      discountValue: 10,
      discountType: "percentage",
      appliesTo: "all_products",
      eligibility: "all_customers",
      minimumRequirement: "no_minimum",
      maxUses: false,
      maxUsesPerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      selectedCollections: [],
      selectedProducts: [],
      selectedCustomers: [],
      salesChannelAccess: false,
      startDate: new Date().toISOString().split('T')[0],
      startTime: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      hasEndDate: false,
      endDate: new Date().toISOString().split('T')[0],
      endTime: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      isActive: true,
      customerEligibility: "all",
      eligibleProductIds: [],
      eligibleCollectionIds: [],
      eligibleCustomerIds: [],
      isFirstTimeCustomerOnly: false,
      combinable: false,
    },
  });

  // Populate form with discount data when in edit mode
  useEffect(() => {
    if (mode === 'edit' && discount) {
      const formData: ExtendedDiscountForm = {
        code: discount.code || "",
        name: discount.name || "",
        title: discount.title || "",
        description: discount.description || "",
        type: discount.type as "percentage" | "fixed_amount" | "free_shipping",
        value: discount.value || 0,
        method: discount.code ? "discount_code" : "automatic_discount",
        discountValue: discount.value || 0,
        discountType: discount.type === "fixed_amount" ? "fixed_amount" : "percentage",
        appliesTo: discount.appliesTo as "all_products" | "specific_collections" | "specific_products" || "all_products",
        eligibility: "all_customers", // Map from backend data
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        maxUses: !!discount.usageLimit,
        maxUsesPerCustomer: false, // Will need to map from backend
        combineWithProductDiscounts: discount.combinable || false,
        combineWithOrderDiscounts: discount.combinable || false,
        combineWithShippingDiscounts: discount.combinable || false,
        selectedCollections: discount.eligibleCollectionIds || [],
        selectedProducts: discount.eligibleProductIds || [],
        selectedCustomers: [],
        salesChannelAccess: false,
        startDate: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        startTime: discount.startsAt ? new Date(discount.startsAt).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : "00:00",
        hasEndDate: !!discount.expiresAt,
        endDate: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        endTime: discount.expiresAt ? new Date(discount.expiresAt).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : "23:59",
        isActive: discount.isActive,
        customerEligibility: discount.customerEligibility as "all" | "specific_segments" | "specific_customers" || "all",
        eligibleProductIds: discount.eligibleProductIds || [],
        eligibleCollectionIds: discount.eligibleCollectionIds || [],
        eligibleCustomerIds: discount.eligibleCustomerIds || [],
        isFirstTimeCustomerOnly: discount.isFirstTimeCustomerOnly || false,
        combinable: discount.combinable || false,
      };
      
      // Reset form with new data
      form.reset(formData);
    }
  }, [mode, discount, form]);

  const watchMethod = form.watch("method");

  // Generate random code
  const generateRandomCode = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    form.setValue("code", code);
    // Clear any existing error when generating new code
    if (codeError) {
      setCodeError(null);
    }
  };

  // Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      // Transform form data to backend format
      const discountData: Partial<InsertDiscount> = {
        code: data.code,
        name: data.method === "discount_code" ? data.code : data.title,
        title: data.method === "automatic_discount" ? data.title : null,
        description: data.description || null,
        type: data.discountType === "fixed_amount" ? "fixed_amount" : "percentage",
        value: data.discountValue,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? 50 : null,
        usageLimit: data.maxUses ? 100 : null,
        isActive: data.isActive,
        startsAt: new Date(`${data.startDate}T${data.startTime}:00.000Z`),
        expiresAt: data.hasEndDate ? new Date(`${data.endDate}T${data.endTime}:00.000Z`) : null,
        appliesTo: data.appliesTo,
        eligibleProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        customerEligibility: data.customerEligibility,
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers.map(String) : null,
        isFirstTimeCustomerOnly: data.isFirstTimeCustomerOnly,
        combinable: data.combineWithOrderDiscounts || data.combineWithProductDiscounts || data.combineWithShippingDiscounts,
        maximumDiscountAmount: null,
      };

      if (mode === 'create') {
        return apiRequest("/api/discounts", "POST", discountData);
      } else {
        return apiRequest(`/api/discounts/${discount?.id}`, "PUT", discountData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/discounts'] });
      if (mode === 'edit' && discount) {
        queryClient.invalidateQueries({ queryKey: ['/api/discounts', discount.id] });
      }
      toast({
        title: "Success",
        description: mode === 'create' ? "Discount created successfully" : "Discount updated successfully",
      });
      onSuccess();
    },
    onError: (error: any) => {
      console.error("Discount save error:", error);
      
      // Handle specific error cases - check multiple possible error message sources
      const errorMessage = error?.message || error?.response?.data?.message || error?.toString() || "";
      const errorCode = error?.response?.data?.error || error?.error;
      
      if (errorCode === "DUPLICATE_CODE" ||
          errorMessage.includes("duplicate key") || 
          errorMessage.includes("already exists") ||
          errorMessage.includes("unique constraint") ||
          error?.code === '23505') {
        setCodeError("A discount with this name already exists. Try a new name.");
      } else {
        toast({
          title: "Error",
          description: errorMessage || `Failed to ${mode === 'create' ? 'create' : 'update'} discount`,
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: ExtendedDiscountForm) => {
    saveMutation.mutate(data);
  };

  // Filter collections based on search
  const filteredCollections = collections.filter((collection: Collection) =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filter modal collections based on search
  const filteredModalCollections = collections.filter((collection: Collection) => {
    return collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase());
  });

  // Filter products based on search
  const filteredProducts = products.filter((product: any) =>
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  // Filter customers based on search
  const filteredCustomers = customers && Array.isArray(customers) ? customers.filter((customer: any) =>
    customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase())
  ) : [];

  // Handle opening collection browser
  const handleOpenCollectionBrowser = () => {
    setSelectedModalCollections([...form.watch("selectedCollections")]);
    setShowCollectionBrowseDialog(true);
  };

  // Handle confirming collection selection
  const handleConfirmCollectionSelection = () => {
    form.setValue("selectedCollections", selectedModalCollections);
    form.setValue("eligibleCollectionIds", selectedModalCollections);
    setShowCollectionBrowseDialog(false);
    toast({
      title: "Collections Updated",
      description: `${selectedModalCollections.length} collection(s) selected`,
    });
  };

  // Handle opening customer browser
  const handleOpenCustomerBrowser = () => {
    setShowCustomerBrowseDialog(true);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </Button>
          
          <div className="flex items-center space-x-3">
            <h1 className="text-2xl font-bold">
              {form.watch("method") === "discount_code" 
                ? (form.watch("code") || "No discount code yet")
                : (form.watch("title") || "No title yet")
              }
            </h1>
            {form.watch("method") === "discount_code" && form.watch("code") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(form.watch("code"));
                  toast({
                    title: "Copied",
                    description: "Discount code copied to clipboard",
                  });
                }}
                className="h-6 w-6 p-0"
              >
                <Copy className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            {getProductTypeCategory()}
          </Badge>
          <Badge variant="secondary">
            {getDiscountTypeTitle()}
          </Badge>
        </div>
      </div>

      {/* Method label - always show the current method */}
      <div className="flex items-center space-x-2 text-sm text-gray-600">
        <span className="font-medium">
          {form.watch("method") === "discount_code" ? "Code" : "Automatic"}
        </span>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Method Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">{getDiscountTypeTitle()}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="space-y-3">
                  <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Method
                  </FormLabel>
                  <div className="space-y-3">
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
                </div>

                {watchMethod === "discount_code" && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center justify-between">
                            <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                              Discount Code
                            </FormLabel>
                            <button
                              type="button"
                              onClick={generateRandomCode}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              Generate random code
                            </button>
                          </div>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="Enter discount code"
                              onChange={(e) => {
                                field.onChange(e);
                                // Clear error when user starts typing
                                if (codeError) {
                                  setCodeError(null);
                                }
                              }}
                            />
                          </FormControl>
                          <p className="text-sm text-gray-500">
                            Customers must enter this code at checkout.
                          </p>
                          <FormMessage />
                          {codeError && (
                            <div className="flex items-center space-x-2 text-red-600 text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-md p-3">
                              <span className="text-red-600">⚠</span>
                              <span>{codeError}</span>
                            </div>
                          )}
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {watchMethod === "automatic_discount" && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            Title
                          </FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount title" />
                          </FormControl>
                          <p className="text-sm text-gray-500">
                            Customers will see this in their cart and at checkout.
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

          {/* Value Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Value</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-3">
                  <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Discount type
                  </FormLabel>
                  <div className="space-y-2">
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
                        id="fixed_amount"
                        value="fixed_amount"
                        checked={form.watch("discountType") === "fixed_amount"}
                        onChange={(e) => form.setValue("discountType", e.target.value as "fixed_amount")}
                      />
                      <label htmlFor="fixed_amount" className="font-medium">
                        Fixed amount
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <FormField
                    control={form.control}
                    name="discountValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          Discount value
                        </FormLabel>
                        <FormControl>
                          <div className="flex items-center">
                            {form.watch("discountType") === "percentage" && (
                              <span className="text-gray-500 mr-2">%</span>
                            )}
                            {form.watch("discountType") === "fixed_amount" && (
                              <span className="text-gray-500 mr-2">HK$</span>
                            )}
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) => field.onChange(Number(e.target.value))}
                              placeholder="0"
                            />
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

          {/* Rest of the form sections would continue here... */}
          {/* For brevity, I'll add the rest in the next part */}

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? 
                (mode === 'create' ? "Creating..." : "Saving...") : 
                (mode === 'create' ? "Create discount" : "Save discount")
              }
            </Button>
          </div>
        </form>
      </Form>

      {/* Dialogs would go here... */}
    </div>
  );
}