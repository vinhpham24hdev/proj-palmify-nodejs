import { useState, useEffect } from "react";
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
import type { InsertDiscount, Collection } from "@shared/schema";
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
  value: z.number().min(0),
  
  // Extended UI fields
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
  selectedCustomers: z.array(z.string()).default([]),
  salesChannelAccess: z.boolean().default(false),
  startDate: z.string().default(new Date().toISOString().split('T')[0]),
  startTime: z.string().default("10:49"),
  hasEndDate: z.boolean().default(false),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
  isActive: z.boolean().default(true),
  
  // Optional fields from discount schema
  minimumOrderAmount: z.number().optional(),
  maximumDiscountAmount: z.number().optional(),
  usageLimit: z.number().optional(),
  startsAt: z.date().optional(),
  expiresAt: z.date().optional(),
  customerEligibility: z.enum(["all", "specific_customers", "customer_groups"]).default("all"),
  eligibleProductIds: z.array(z.number()).optional(),
  eligibleCollectionIds: z.array(z.number()).optional(),
  eligibleCustomerIds: z.array(z.number()).optional(),
  isFirstTimeCustomerOnly: z.boolean().default(false),
  combinable: z.boolean().default(false),
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

export default function DiscountDetailPage() {
  const params = useParams();
  const discountId = params.id;
  const [, setLocation] = useLocation();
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

  // Get discount type from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const discountType = urlParams.get('type') || 'amount_off_products';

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
        return "Product Discount";
    }
  };

  // Get page title showing actual code or title
  const getPageTitle = () => {
    if (!discount) return "Loading...";
    
    const method = form.watch("method");
    const code = form.watch("code");
    const title = form.watch("title");
    
    if (method === "discount_code") {
      return code || "No discount code yet";
    } else {
      return title || "No title yet";
    }
  };

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: productsResponse } = useQuery({
    queryKey: ["/api/products"],
  });
  
  const products = productsResponse?.products || [];

  const { data: customersResponse } = useQuery({
    queryKey: ["/api/customers"],
  });
  
  const customers = customersResponse?.customers || [];

  // Fetch discount data for editing
  const { data: discount, isLoading: isLoadingDiscount } = useQuery({
    queryKey: [`/api/discounts/${discountId}`],
    enabled: !!discountId,
  });

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      // Required fields
      name: "",
      code: "",
      title: "",
      description: "",
      type: "percentage",
      value: 0,
      
      // UI fields
      method: "discount_code",
      discountType: "percentage",
      discountValue: 10,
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
      minimumPurchaseAmount: undefined,
      minimumQuantity: undefined,
      startDate: new Date().toISOString().split('T')[0],
      startTime: "22:49",
      hasEndDate: false,
      endDate: new Date().toISOString().split('T')[0],
      endTime: "22:49",
      
      // Optional schema fields
      minimumOrderAmount: undefined,
      maximumDiscountAmount: undefined,
      usageLimit: undefined,
      startsAt: undefined,
      expiresAt: undefined,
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
      console.log("Discount data received:", discount);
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
        eligibility: "all_customers",
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumPurchaseAmount: discount.minimumOrderAmount || undefined,
        minimumQuantity: undefined,
        maxUses: !!discount.usageLimit,
        maxUsesPerCustomer: false,
        totalUsageLimit: discount.usageLimit || undefined,
        customerUsageLimit: undefined,
        combineWithProductDiscounts: discount.combinable || false,
        combineWithOrderDiscounts: discount.combinable || false,
        combineWithShippingDiscounts: discount.combinable || false,
        selectedCollections: discount.eligibleCollectionIds || [],
        selectedProducts: discount.eligibleProductIds || [],
        selectedCustomers: discount.eligibleCustomerIds || [],
        salesChannelAccess: false,
        startDate: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        startTime: discount.startsAt ? new Date(discount.startsAt).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : "10:49",
        hasEndDate: !!discount.expiresAt,
        endDate: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        endTime: discount.expiresAt ? new Date(discount.expiresAt).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }) : "22:49",
        isActive: discount.isActive,
        minimumOrderAmount: discount.minimumOrderAmount || undefined,
        maximumDiscountAmount: discount.maximumDiscountAmount || undefined,
        usageLimit: discount.usageLimit || undefined,
        startsAt: discount.startsAt ? new Date(discount.startsAt) : undefined,
        expiresAt: discount.expiresAt ? new Date(discount.expiresAt) : undefined,
        customerEligibility: discount.customerEligibility as "all" | "specific_customers" | "customer_groups" || "all",
        eligibleProductIds: discount.eligibleProductIds || [],
        eligibleCollectionIds: discount.eligibleCollectionIds || [],
        eligibleCustomerIds: discount.eligibleCustomerIds || [],
        isFirstTimeCustomerOnly: discount.isFirstTimeCustomerOnly || false,
        combinable: discount.combinable || false,
      };
      
      form.reset(formData);
    }
  }, [discount, form]);

  const watchMethod = form.watch("method");
  const watchAppliesTo = form.watch("appliesTo");
  const watchEligibility = form.watch("eligibility");
  const watchMinimumRequirement = form.watch("minimumRequirement");
  const watchMaxUses = form.watch("maxUses");
  const watchMaxUsesPerCustomer = form.watch("maxUsesPerCustomer");
  const watchHasEndDate = form.watch("hasEndDate");

  const generateRandomCode = () => {
    const code = Math.random().toString(36).substring(2, 8).toUpperCase() + Date.now().toString().slice(-3);
    form.setValue("code", code);
  };

  const createDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      console.log("=== MUTATION DATA TRANSFORMATION ===");
      console.log("Raw form data:", data);
      
      // Transform the form data to match the API schema
      const startDateTime = data.startDate && data.startTime 
        ? new Date(`${data.startDate}T${data.startTime}:00`) 
        : new Date();
      
      const endDateTime = data.hasEndDate && data.endDate && data.endTime 
        ? new Date(`${data.endDate}T${data.endTime}:00`) 
        : null;

      const discountData = {
        code: data.method === "discount_code" ? data.code : null,
        name: data.method === "discount_code" ? data.code : data.title,
        title: data.method === "automatic_discount" ? data.title : null,
        description: data.description || null,
        type: data.discountType, // "percentage" or "fixed_amount"  
        value: data.discountValue,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumPurchaseAmount || null : null,
        usageLimit: data.maxUses ? data.totalUsageLimit || null : null,
        isActive: data.isActive,
        startsAt: startDateTime,
        expiresAt: endDateTime,
        appliesTo: data.appliesTo === "specific_products" ? "specific_products" : "specific_collections",
        eligibleProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        customerEligibility: data.eligibility === "all_customers" ? "all" : data.eligibility === "specific_customers" ? "specific_customers" : "customer_groups",
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        isFirstTimeCustomerOnly: false,
        combinable: data.combineWithProductDiscounts || data.combineWithOrderDiscounts || data.combineWithShippingDiscounts,
        maximumDiscountAmount: null,
      };

      return apiRequest(`/api/discounts/${discountId}`, "PUT", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${discountId}`] });
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      console.error("Discount creation error:", error);
      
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
    console.log("=== FORM SUBMISSION DEBUG ===");
    console.log("Form submission data:", data);
    console.log("Form validation errors:", form.formState.errors);
    console.log("Form state isValid:", form.formState.isValid);
    console.log("Form state isSubmitting:", form.formState.isSubmitting);
    console.log("Mutation is pending:", createDiscountMutation.isPending);
    
    // Check for any missing required fields
    const requiredFields = ['name', 'code', 'discountValue'];
    const missingFields = requiredFields.filter(field => !data[field as keyof ExtendedDiscountForm]);
    if (missingFields.length > 0) {
      console.log("Missing required fields:", missingFields);
    }
    
    console.log("Attempting to create discount...");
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

  const filteredModalProducts = products.filter((product: any) => {
    if (!modalProductSearch) return true;
    const searchLower = modalProductSearch.toLowerCase();
    return (
      product.name.toLowerCase().includes(searchLower) ||
      product.sku?.toLowerCase().includes(searchLower) ||
      product.description?.toLowerCase().includes(searchLower)
    );
  });

  const handleOpenProductBrowser = () => {
    setSelectedModalProducts([...form.watch("selectedProducts")]);
    setIsProductBrowserOpen(true);
  };

  const handleConfirmProductSelection = () => {
    form.setValue("selectedProducts", selectedModalProducts);
    setIsProductBrowserOpen(false);
    setModalProductSearch("");
    toast({
      title: "Products selected",
      description: `${selectedModalProducts.length} products have been selected for this discount.`,
    });
  };

  const handleToggleModalProduct = (productId: number) => {
    setSelectedModalProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleOpenCollectionBrowser = () => {
    setSelectedModalCollections([...form.watch("selectedCollections")]);
    setShowCollectionBrowseDialog(true);
  };

  const handleConfirmCollectionSelection = () => {
    form.setValue("selectedCollections", selectedModalCollections);
    setShowCollectionBrowseDialog(false);
    setModalCollectionSearch("");
    toast({
      title: "Collections selected",
      description: `${selectedModalCollections.length} collections have been selected for this discount.`,
    });
  };

  const handleToggleModalCollection = (collectionId: number) => {
    setSelectedModalCollections(prev => 
      prev.includes(collectionId) 
        ? prev.filter(id => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  const filteredModalCollections = collections.filter((collection: Collection) => {
    if (!modalCollectionSearch) return true;
    const searchLower = modalCollectionSearch.toLowerCase();
    return collection.name.toLowerCase().includes(searchLower);
  });

  // Show loading state while fetching discount data
  if (isLoadingDiscount) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading discount details...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLocation("/admin/discounts")}
            className="p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {getPageTitle()}
          </h1>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              // Create a duplicate discount
              const duplicateData = {
                ...form.getValues(),
                code: form.getValues("code") + "-copy",
                name: form.getValues("name") + " (Copy)"
              };
              // Navigate to add page with pre-filled data
              setLocation("/admin/discounts/add?type=amount_off_products");
            }}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border-0 rounded-lg px-4 py-2 text-sm font-medium h-9"
          >
            Duplicate
          </Button>
          
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              const currentStatus = form.getValues("isActive");
              form.setValue("isActive", !currentStatus);
              form.handleSubmit(onSubmit)();
            }}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border-0 rounded-lg px-4 py-2 text-sm font-medium h-9"
          >
            {form.watch("isActive") ? "Deactivate" : "Activate"}
          </Button>
          
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setLocation("/admin/discounts")}
            className="bg-gray-100 hover:bg-gray-200 text-gray-700 border-0 rounded-lg px-4 py-2 text-sm font-medium h-9"
          >
            Cancel
          </Button>
          
          <Button
            type="submit"
            size="sm"
            onClick={form.handleSubmit(onSubmit)}
            disabled={createDiscountMutation.isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white border-0 rounded-lg px-4 py-2 text-sm font-medium h-9"
          >
            {createDiscountMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">


              {/* Method Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{getDiscountTypeTitle()}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 block">Method</label>
                    <div className="flex items-center gap-8">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="discount_code"
                          value="discount_code"
                          checked={form.watch("method") === "discount_code"}
                          onChange={(e) => form.setValue("method", e.target.value as "discount_code")}
                          className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                        <label htmlFor="discount_code" className="font-medium text-gray-900 dark:text-gray-100">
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
                          className="w-4 h-4 text-blue-600 border-gray-300 focus:ring-blue-500"
                        />
                        <label htmlFor="automatic_discount" className="font-medium text-gray-900 dark:text-gray-100">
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
                            <FormLabel className="text-sm font-medium">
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
                </CardContent>
              </Card>

              {/* Discount Value */}
              <Card>
                <CardHeader>
                  <CardTitle>Discount value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-4">
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem className="flex-1">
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
                        <FormItem className="flex-1">
                          <FormControl>
                            <div className="relative">
                              {form.watch("type") === "fixed_amount" && (
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                              )}
                              <Input
                                type="number"
                                min="0"
                                step={form.watch("type") === "percentage" ? "1" : "0.01"}
                                placeholder="0"
                                className={form.watch("type") === "fixed_amount" ? "pl-6 w-[198px]" : "w-[198px]"}
                                {...field}
                                value={field.value || ""}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                              />
                              {form.watch("type") === "percentage" && (
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">%</span>
                              )}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                        <Button variant="outline" type="button" onClick={handleOpenCollectionBrowser}>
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
                        <Button variant="outline" type="button" onClick={handleOpenProductBrowser}>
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
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                            <Input
                              placeholder="Search customers..."
                              value={customerSearchTerm}
                              onChange={(e) => setCustomerSearchTerm(e.target.value)}
                              className="pl-10"
                            />
                          </div>
                          <Button 
                            variant="outline" 
                            type="button"
                            onClick={() => setShowCustomerBrowseDialog(true)}
                          >
                            Browse
                          </Button>
                        </div>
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
                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="minimum_purchase_amount"
                          value="minimum_purchase_amount"
                          checked={form.watch("minimumRequirement") === "minimum_purchase_amount"}
                          onChange={(e) => form.setValue("minimumRequirement", e.target.value as "minimum_purchase_amount")}
                        />
                        <label htmlFor="minimum_purchase_amount" className="font-medium">Minimum purchase amount ($)</label>
                      </div>
                      
                      {watchMinimumRequirement === "minimum_purchase_amount" && (
                        <div className="ml-6 space-y-3">
                          <FormField
                            control={form.control}
                            name="minimumPurchaseAmount"
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <div className="relative max-w-32">
                                    <span className="absolute left-2 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium flex items-center h-full">
                                      $
                                    </span>
                                    <Input
                                      {...field}
                                      type="number"
                                      placeholder="0.00"
                                      className="pl-6 text-left w-full flex items-center"
                                      value={field.value === undefined ? '' : field.value}
                                      onChange={(e) => {
                                        const value = e.target.value;
                                        if (value === '' || value === null) {
                                          field.onChange(undefined);
                                        } else {
                                          const numValue = parseFloat(value);
                                          field.onChange(isNaN(numValue) ? undefined : numValue);
                                        }
                                      }}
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

                                min="1"
                                className="max-w-32"
                                value={field.value === undefined ? '' : field.value}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (value === '' || value === null) {
                                    field.onChange(undefined);
                                  } else {
                                    const numValue = parseInt(value);
                                    field.onChange(isNaN(numValue) ? undefined : numValue);
                                  }
                                }}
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
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={watchMaxUses}
                      onCheckedChange={(checked) => form.setValue("maxUses", !!checked)}
                    />
                    <label className="font-medium">
                      Limit number of times this discount can be used in total
                    </label>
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
                              value={field.value === undefined ? '' : field.value}
                              onChange={(e) => {
                                const value = e.target.value;
                                if (value === '' || value === null) {
                                  field.onChange(undefined);
                                } else {
                                  const numValue = parseFloat(value);
                                  field.onChange(isNaN(numValue) ? undefined : numValue);
                                }
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={watchMaxUsesPerCustomer}
                      onCheckedChange={(checked) => form.setValue("maxUsesPerCustomer", !!checked)}
                    />
                    <label className="font-medium">
                      Limit to one use per customer
                    </label>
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
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithProductDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                      />
                      <div className="space-y-1">
                        <label className="font-medium">
                          Product discounts
                        </label>
                        {form.watch("combineWithProductDiscounts") && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            Each eligible item in the cart may receive up to one product discount
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithOrderDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                      />
                      <div className="space-y-1">
                        <label className="font-medium">
                          Order discounts
                        </label>
                        {form.watch("combineWithOrderDiscounts") && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            All eligible order discounts will apply in addition to eligible product discounts
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithShippingDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithShippingDiscounts", !!checked)}
                      />
                      <div className="space-y-1">
                        <label className="font-medium">
                          Shipping discounts
                        </label>
                        {form.watch("combineWithShippingDiscounts") && (
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            The largest eligible shipping discount will apply in addition to eligible product discounts
                          </p>
                        )}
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
                  onClick={() => setLocation("/admin/discounts")}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createDiscountMutation.isPending}
                  onClick={(e) => {
                    console.log("Save button clicked!");
                    console.log("Form errors:", form.formState.errors);
                    console.log("Form values:", form.getValues());
                    console.log("Form is valid:", form.formState.isValid);
                    // Let the form submission proceed normally
                  }}
                >
                  {createDiscountMutation.isPending ? "Saving..." : "Save discount"}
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
                {discount && (
                  <span
                    className="inline-flex items-center px-4 py-2 rounded-full bg-green-200 text-green-800 pt-[2px] pb-[2px] pl-[12px] pr-[12px] font-bold text-[12px]"
                  >
                    {discount.isActive ? "Active" : "Inactive"}
                  </span>
                )}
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
              <CardTitle className="text-lg">Performance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <ul className="text-sm text-gray-600 dark:text-gray-300 space-y-1">
                  <li>• {discount?.usedCount || 0} used</li>
                </ul>
              </div>
              <div>
                <a 
                  href="#" 
                  className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                  onClick={(e) => {
                    e.preventDefault();
                    // TODO: Navigate to sales by discount report
                  }}
                >
                  View the sales by discount report
                </a>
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
      {/* Product Browser Modal */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Products</DialogTitle>
            <DialogDescription>
              Choose products to apply this discount to. You can search and filter products below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search Bar */}
            <div className="pb-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search products by name, SKU, or description..."
                  value={modalProductSearch}
                  onChange={(e) => setModalProductSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Selection Summary */}
            {selectedModalProducts.length > 0 && (
              <div className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md my-3">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalProducts.length} product(s) selected
                </p>
              </div>
            )}

            {/* Products List */}
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2 p-2">
                {filteredModalProducts.map((product: any) => {
                  const isSelected = selectedModalProducts.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                      onClick={() => handleToggleModalProduct(product.id)}
                    >
                      <Checkbox
                        checked={isSelected}
                        onChange={() => {}} // Handled by parent onClick
                        className="mr-3"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h3 className="font-medium text-sm truncate">{product.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                SKU: {product.sku}
                              </span>
                              <span className="text-xs font-medium text-green-600 dark:text-green-400">
                                ${product.price.toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </div>
                        {product.description && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 overflow-hidden" style={{
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical'
                          }}>
                            {product.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredModalProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No products found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                    {modalProductSearch 
                      ? "Try adjusting your search terms or browse all products."
                      : "No products available to select."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsProductBrowserOpen(false);
                setModalProductSearch("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmProductSelection}>
              Confirm Selection ({selectedModalProducts.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Customers</DialogTitle>
            <DialogDescription>
              Choose customers to apply this discount to. You can search and filter customers below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search Bar */}
            <div className="pb-4 border-b">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search customers by name or email..."
                  value={customerSearchTerm}
                  onChange={(e) => setCustomerSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Selection Summary */}
            {form.watch("selectedCustomers").length > 0 && (
              <div className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md my-3">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {form.watch("selectedCustomers").length} customer(s) selected
                </p>
              </div>
            )}

            {/* Customers List */}
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2 p-2">
                {customers && Array.isArray(customers) ? customers
                  .filter((customer: any) =>
                    customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                    customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                  )
                  .map((customer: any) => {
                    const isSelected = form.watch("selectedCustomers").includes(customer.id);
                    return (
                      <div
                        key={customer.id}
                        className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                        onClick={() => {
                          const selectedCustomers = form.getValues("selectedCustomers");
                          if (selectedCustomers.includes(customer.id)) {
                            form.setValue(
                              "selectedCustomers",
                              selectedCustomers.filter((id: number) => id !== customer.id)
                            );
                          } else {
                            form.setValue("selectedCustomers", [...selectedCustomers, customer.id]);
                          }
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          onChange={() => {}} // Handled by parent onClick
                          className="mr-3"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <h3 className="font-medium text-sm truncate">{customer.name}</h3>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {customer.email}
                                </span>
                                {customer.totalSpent && (
                                  <span className="text-xs font-medium text-green-600 dark:text-green-400">
                                    Total: HK${customer.totalSpent}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {customer.phone && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                              Phone: {customer.phone}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  }) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No customers available
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                    Customers data is not available or there was an error loading the data.
                  </p>
                </div>
              )}
              </div>

              {customers && Array.isArray(customers) && customers.filter((customer: any) =>
                customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
              ).length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No customers found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 max-w-sm">
                    {customerSearchTerm 
                      ? "Try adjusting your search terms or browse all customers."
                      : "No customers available to select."}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t pt-4">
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
            }}>
              Confirm Selection ({form.watch("selectedCustomers").length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Collections Browse Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Collections</DialogTitle>
            <DialogDescription>
              Search and select collections to apply this discount to
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search collections..."
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Selection Summary */}
            {selectedModalCollections.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                  {selectedModalCollections.length} collection(s) selected
                </p>
              </div>
            )}

            {/* Collections Grid */}
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-3">
                {filteredModalCollections.map((collection: Collection) => {
                  const isSelected = selectedModalCollections.includes(collection.id);
                  return (
                    <div
                      key={collection.id}
                      className={`flex items-center p-3 border rounded-lg cursor-pointer transition-colors ${
                        isSelected 
                          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                      onClick={() => handleToggleModalCollection(collection.id)}
                    >
                      <Checkbox
                        checked={isSelected}
                        onChange={() => {}} // Handled by parent onClick
                        className="mr-3"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm truncate">{collection.name}</h3>
                        {collection.description && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                            {collection.description}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {filteredModalCollections.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No collections found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {modalCollectionSearch ? `No collections match "${modalCollectionSearch}"` : "No collections available"}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-shrink-0">
            <Button
              variant="outline"
              onClick={() => {
                setShowCollectionBrowseDialog(false);
                setModalCollectionSearch("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => {
              handleConfirmCollectionSelection();
              setModalCollectionSearch("");
            }}>
              Confirm Selection ({selectedModalCollections.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}