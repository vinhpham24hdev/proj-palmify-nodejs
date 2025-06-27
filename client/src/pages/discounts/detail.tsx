import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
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
import type { InsertDiscount, Collection, Discount } from "@shared/schema";
import { ArrowLeft, Search, Edit, X, Package, Filter, Users, Copy } from "lucide-react";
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

export default function DiscountDetailPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { id } = useParams<{ id: string }>();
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

  // Fetch discount data
  const { data: discount, isLoading: isLoadingDiscount } = useQuery<Discount>({
    queryKey: ['/api/discounts', id],
    enabled: !!id,
  });

  // Get discount type from existing discount data
  const getDiscountType = () => {
    if (!discount) return "amount_off_order";
    
    // Determine discount type based on actual discount properties
    if (discount.type === "free_shipping") {
      return "free_shipping";
    } else if (discount.appliesTo === "all_products" || discount.appliesTo === "specific_products" || discount.appliesTo === "specific_collections") {
      return "amount_off_products";
    } else {
      return "amount_off_order";
    }
  };

  const discountType = getDiscountType();

  // Get product type category based on discount type
  const getProductTypeCategory = () => {
    switch (discountType) {
      case "amount_off_products":
      case "buy_x_get_y":
        return "Product Discount";
      case "amount_off_order":
        return "Order Discount";
      case "free_shipping":
        return "Free Shipping Discount";
      default:
        return "Order Discount";
    }
  };

  // Get discount type title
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
        return "Amount off order";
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
  const { data: customers = [] } = useQuery({
    queryKey: ['/api/customers'],
  });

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

  // Populate form with discount data when loaded
  useEffect(() => {
    if (discount) {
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
  }, [discount, form]);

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

  // Update mutation to handle discount updates
  const updateDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      console.log("=== FORM SUBMISSION DEBUG ===");
      console.log("Form submission data:", data);
      console.log("Form validation errors:", form.formState.errors);
      console.log("Form state isValid:", form.formState.isValid);
      console.log("Form state isSubmitting:", form.formState.isSubmitting);
      console.log("Mutation is pending:", updateDiscountMutation.isPending);

      // Transform form data to backend format
      console.log("=== MUTATION DATA TRANSFORMATION ===");
      console.log("Raw form data:", data);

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

      console.log("Transformed discount data:", discountData);
      console.log("StartsAt type:", typeof discountData.startsAt, discountData.startsAt);
      console.log("ExpiresAt:", discountData.expiresAt);

      return apiRequest(`/api/discounts/${id}`, "PUT", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/discounts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/discounts', id] });
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
    },
    onError: (error: any) => {
      console.error("Discount update error:", error);
      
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
          description: errorMessage || "Failed to update discount",
          variant: "destructive",
        });
      }
    },
  });

  const onSubmit = (data: ExtendedDiscountForm) => {
    console.log("Save button clicked!");
    console.log("Form errors:", form.formState.errors);
    console.log("Form values:", form.getValues());
    console.log("Form is valid:", form.formState.isValid);

    // Check for missing required fields
    const missingFields = [];
    if (!data.name && !data.code && !data.title) {
      missingFields.push("name");
    }

    console.log("Missing required fields:", missingFields);
    console.log("Attempting to update discount...");

    updateDiscountMutation.mutate(data);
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
  const filteredCustomers = customers.filter((customer: any) =>
    customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase())
  );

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

  if (isLoadingDiscount) {
    return <div>Loading...</div>;
  }

  if (!discount) {
    return <div>Discount not found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/admin/discounts")}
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

          {/* Applies to Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Applies to</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="all_products"
                    value="all_products"
                    checked={form.watch("appliesTo") === "all_products"}
                    onChange={(e) => form.setValue("appliesTo", e.target.value as "all_products")}
                  />
                  <label htmlFor="all_products" className="font-medium">
                    All products
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="specific_collections"
                    value="specific_collections"
                    checked={form.watch("appliesTo") === "specific_collections"}
                    onChange={(e) => form.setValue("appliesTo", e.target.value as "specific_collections")}
                  />
                  <label htmlFor="specific_collections" className="font-medium">
                    Specific collections
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="radio"
                    id="specific_products"
                    value="specific_products"
                    checked={form.watch("appliesTo") === "specific_products"}
                    onChange={(e) => form.setValue("appliesTo", e.target.value as "specific_products")}
                  />
                  <label htmlFor="specific_products" className="font-medium">
                    Specific products
                  </label>
                </div>
              </div>

              {form.watch("appliesTo") === "specific_collections" && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Collections</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenCollectionBrowser}
                    >
                      Browse
                    </Button>
                  </div>
                  
                  {form.watch("selectedCollections").length > 0 && (
                    <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        {form.watch("selectedCollections").length} collection(s) selected
                      </p>
                    </div>
                  )}

                  {searchTerm && (
                    <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                      {filteredCollections.length > 0 ? (
                        filteredCollections.map((collection: Collection) => (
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
                            <label htmlFor={`collection-${collection.id}`} className="text-sm font-medium cursor-pointer">
                              {collection.name}
                            </label>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p>No collections found matching "{searchTerm}"</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {form.watch("appliesTo") === "specific_products" && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Products</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsProductBrowserOpen(true)}
                    >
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

          {/* Customer eligibility Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Customer eligibility</CardTitle>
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

              {form.watch("eligibility") === "specific_customers" && (
                <div className="space-y-3 mt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Customers</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleOpenCustomerBrowser}
                    >
                      Browse
                    </Button>
                  </div>

                  {customerSearchTerm && (
                    <div className="space-y-2 max-h-60 overflow-y-auto border rounded-md p-3">
                      {filteredCustomers.length > 0 ? (
                        filteredCustomers.map((customer: any) => (
                          <div key={customer.id} className="flex items-center space-x-2">
                            <Checkbox
                              id={`customer-${customer.id}`}
                              checked={form.watch("selectedCustomers").includes(customer.id)}
                              onCheckedChange={(checked) => {
                                const current = form.watch("selectedCustomers");
                                if (checked) {
                                  form.setValue("selectedCustomers", [...current, customer.id]);
                                } else {
                                  form.setValue("selectedCustomers", current.filter(id => id !== customer.id));
                                }
                              }}
                            />
                            <label htmlFor={`customer-${customer.id}`} className="text-sm font-medium cursor-pointer">
                              {customer.name} ({customer.email})
                            </label>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-8 text-gray-500">
                          <p>No customers found matching "{customerSearchTerm}"</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Purchase requirements Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Purchase requirements</CardTitle>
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
            </CardContent>
          </Card>

          {/* Maximum discount uses Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Maximum discount uses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="limit_uses"
                    checked={form.watch("maxUses")}
                    onCheckedChange={(checked) => form.setValue("maxUses", checked as boolean)}
                  />
                  <label htmlFor="limit_uses" className="font-medium">
                    Limit number of times this discount can be used in total
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="limit_per_customer"
                    checked={form.watch("maxUsesPerCustomer")}
                    onCheckedChange={(checked) => form.setValue("maxUsesPerCustomer", checked as boolean)}
                  />
                  <label htmlFor="limit_per_customer" className="font-medium">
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
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="combine_product_discounts"
                    checked={form.watch("combineWithProductDiscounts")}
                    onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", checked as boolean)}
                  />
                  <label htmlFor="combine_product_discounts" className="font-medium">
                    Combine with product discounts
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="combine_order_discounts"
                    checked={form.watch("combineWithOrderDiscounts")}
                    onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", checked as boolean)}
                  />
                  <label htmlFor="combine_order_discounts" className="font-medium">
                    Combine with order discounts
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="combine_shipping_discounts"
                    checked={form.watch("combineWithShippingDiscounts")}
                    onCheckedChange={(checked) => form.setValue("combineWithShippingDiscounts", checked as boolean)}
                  />
                  <label htmlFor="combine_shipping_discounts" className="font-medium">
                    Combine with shipping discounts
                  </label>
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
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Start date
                      </FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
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
                      <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        Start time
                      </FormLabel>
                      <FormControl>
                        <Input type="time" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="has_end_date"
                  checked={form.watch("hasEndDate")}
                  onCheckedChange={(checked) => form.setValue("hasEndDate", checked as boolean)}
                />
                <label htmlFor="has_end_date" className="font-medium">
                  Set end date
                </label>
              </div>

              {form.watch("hasEndDate") && (
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          End date
                        </FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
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
                        <FormLabel className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          End time
                        </FormLabel>
                        <FormControl>
                          <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/admin/discounts")}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={updateDiscountMutation.isPending}
            >
              {updateDiscountMutation.isPending ? "Saving..." : "Save discount"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Collection Browse Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Collections</DialogTitle>
            <DialogDescription>
              Select collections for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search collections..."
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {selectedModalCollections.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalCollections.length} collection(s) selected
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredModalCollections.length > 0 ? (
                filteredModalCollections.map((collection: Collection) => {
                  const isSelected = selectedModalCollections.includes(collection.id);
                  return (
                    <div
                      key={collection.id}
                      className={`p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${
                        isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'
                      }`}
                      onClick={() => {
                        if (isSelected) {
                          setSelectedModalCollections(prev => prev.filter(id => id !== collection.id));
                        } else {
                          setSelectedModalCollections(prev => [...prev, collection.id]);
                        }
                      }}
                    >
                      <div className="flex items-center space-x-3">
                        <Checkbox
                          checked={isSelected}
                          onChange={() => {}}
                          className="pointer-events-none"
                        />
                        <div className="flex-1">
                          <h4 className="font-medium">{collection.name}</h4>
                          {collection.description && (
                            <p className="text-sm text-gray-600 dark:text-gray-400">{collection.description}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Filter className="h-8 w-8 mx-auto mb-2" />
                  <p>No collections found</p>
                  {modalCollectionSearch && (
                    <p className="text-sm">Try adjusting your search</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCollectionBrowseDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmCollectionSelection}>
              Confirm Selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Customers</DialogTitle>
            <DialogDescription>
              Select customers for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search customers..."
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((customer: any) => (
                  <div key={customer.id} className="flex items-center space-x-3 p-3 border rounded hover:bg-gray-50 dark:hover:bg-gray-800">
                    <Checkbox
                      checked={form.watch("selectedCustomers").includes(customer.id)}
                      onCheckedChange={(checked) => {
                        const current = form.watch("selectedCustomers");
                        if (checked) {
                          form.setValue("selectedCustomers", [...current, customer.id]);
                        } else {
                          form.setValue("selectedCustomers", current.filter(id => id !== customer.id));
                        }
                      }}
                    />
                    <div className="flex-1">
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-sm text-gray-600">{customer.email}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-8 w-8 mx-auto mb-2" />
                  <p>No customers found</p>
                  {customerSearchTerm && (
                    <p className="text-sm">Try adjusting your search</p>
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowCustomerBrowseDialog(false)}
            >
              Cancel
            </Button>
            <Button onClick={() => setShowCustomerBrowseDialog(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Browser Dialog */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Products</DialogTitle>
            <DialogDescription>
              Select products for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search products..."
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {selectedModalProducts.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalProducts.length} product(s) selected
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2">
                {products
                  .filter((product: any) => 
                    product.name.toLowerCase().includes(modalProductSearch.toLowerCase())
                  )
                  .map((product: any) => {
                    const isSelected = selectedModalProducts.includes(product.id);
                    return (
                      <div
                        key={product.id}
                        className={`p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 ${
                          isSelected ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-200 dark:border-gray-700'
                        }`}
                        onClick={() => {
                          if (isSelected) {
                            setSelectedModalProducts(prev => prev.filter(id => id !== product.id));
                          } else {
                            setSelectedModalProducts(prev => [...prev, product.id]);
                          }
                        }}
                      >
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => {}}
                            className="mt-1 pointer-events-none"
                          />
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium">{product.name}</h4>
                            <p className="text-sm font-medium text-green-600 mt-1">
                              ${Number(product.price || 0).toFixed(2)}
                            </p>
                            {product.description && (
                              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{product.description}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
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
                form.setValue("selectedProducts", selectedModalProducts);
                form.setValue("eligibleProductIds", selectedModalProducts);
                setIsProductBrowserOpen(false);
                toast({
                  title: "Products Updated",
                  description: `${selectedModalProducts.length} product(s) selected`,
                });
              }}
            >
              Confirm Selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}