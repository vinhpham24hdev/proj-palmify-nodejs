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
import type { InsertDiscount, Collection, Discount } from "@shared/schema";
import { ArrowLeft, Search, Edit, X, Package, Filter, Users, Copy } from "lucide-react";
import { z } from "zod";

// Extended form schema for the UI - EXACT SAME AS ADD PAGE
const extendedDiscountSchema = z.object({
  // Required base fields
  code: z.string().min(1, "Discount code is required"),
  name: z.string().min(1, "Discount name is required"),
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
  selectedCustomers: z.array(z.number()).default([]),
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

export default function DiscountDetail() {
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

  // Fetch discount data
  const { data: discount, isLoading } = useQuery({
    queryKey: ["/api/discounts", discountId],
    enabled: !!discountId,
  });

  // Fetch collections data
  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  // Fetch products data
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  // Fetch customers data
  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  const form = useForm<ExtendedDiscountForm>({
    resolver: zodResolver(extendedDiscountSchema),
    defaultValues: {
      code: "",
      name: "",
      title: "",
      description: "",
      method: "discount_code",
      discountType: "percentage",
      discountValue: 0,
      appliesTo: "all_products",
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
      minimumQuantity: 1,
      startDate: new Date().toISOString().split('T')[0],
      startTime: "22:49",
      hasEndDate: false,
      endDate: new Date().toISOString().split('T')[0],
      endTime: "22:49",
    },
  });

  // Populate form when discount data loads
  useEffect(() => {
    if (discount) {
      const formData = {
        code: discount.code || "",
        name: discount.name || "",
        title: discount.title || "",
        description: discount.description || "",
        method: discount.code ? "discount_code" : "automatic_discount",
        discountType: discount.type === "percentage" ? "percentage" : "fixed_amount",
        discountValue: discount.value || 0,
        appliesTo: discount.appliesTo || "all_products",
        selectedProducts: discount.eligibleProductIds || [],
        selectedCollections: discount.eligibleCollectionIds || [],
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                    discount.customerEligibility === "specific_customers" ? "specific_customers" : "specific_customer_segments",
        selectedCustomers: discount.eligibleCustomerIds || [],
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumPurchaseAmount: discount.minimumOrderAmount || 0,
        minimumQuantity: 0,
        maxUses: Boolean(discount.usageLimit),
        totalUsageLimit: discount.usageLimit || 0,
        maxUsesPerCustomer: false,
        combineWithProductDiscounts: Boolean(discount.combinable),
        combineWithOrderDiscounts: Boolean(discount.combinable),
        combineWithShippingDiscounts: Boolean(discount.combinable),
        startDate: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] : "",
        startTime: discount.startsAt ? new Date(discount.startsAt).toTimeString().slice(0, 5) : "",
        hasEndDate: Boolean(discount.expiresAt),
        endDate: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] : "",
        endTime: discount.expiresAt ? new Date(discount.expiresAt).toTimeString().slice(0, 5) : "",
        salesChannelAccess: true,
        isActive: discount.isActive,
      };
      
      form.reset(formData);
      
      // Also set modal selections
      setSelectedModalProducts(discount.eligibleProductIds || []);
      setSelectedModalCollections(discount.eligibleCollectionIds || []);
    }
  }, [discount, form]);

  // Get the proper discount type title based on the modal options
  const getDiscountTypeTitle = () => {
    if (!discount) return "Discount Details";
    
    // Based on the modal options: Amount off products, Buy X get Y, Amount off order, Free shipping
    if (discount.type === "free_shipping") return "Free shipping";
    if (discount.appliesTo === "specific_products" || discount.appliesTo === "specific_collections" || discount.appliesTo === "all_products") {
      return "Amount off products";
    }
    return "Amount off order";
  };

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

  const updateDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      // Transform UI data to API format
      const apiData = {
        code: data.method === "discount_code" ? data.code : null,
        name: data.name,
        title: data.method === "automatic_discount" ? data.title : null,
        description: data.description || null,
        type: data.discountType,
        value: data.discountValue,
        appliesTo: data.appliesTo,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumPurchaseAmount : null,
        usageLimit: data.maxUses ? data.totalUsageLimit : null,
        combinable: data.combineWithProductDiscounts || data.combineWithOrderDiscounts || data.combineWithShippingDiscounts,
        customerEligibility: data.eligibility === "all_customers" ? "all" : 
                            data.eligibility === "specific_customers" ? "specific_customers" : "customer_groups",
        eligibleProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        startsAt: data.startDate && data.startTime ? new Date(`${data.startDate}T${data.startTime}:00`) : null,
        expiresAt: data.hasEndDate && data.endDate && data.endTime ? new Date(`${data.endDate}T${data.endTime}:00`) : null,
        isActive: data.isActive,
      };

      return apiRequest(`/api/discounts/${discountId}`, "PATCH", apiData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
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

  const onSubmit = (data: ExtendedDiscountForm) => {
    updateDiscountMutation.mutate(data);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Discount code copied to clipboard",
    });
  };

  const handleOpenProductBrowser = () => {
    setSelectedModalProducts(form.getValues("selectedProducts"));
    setIsProductBrowserOpen(true);
  };

  const handleOpenCollectionBrowser = () => {
    setSelectedModalCollections(form.getValues("selectedCollections"));
    setShowCollectionBrowseDialog(true);
  };

  const handleConfirmProductSelection = () => {
    form.setValue("selectedProducts", selectedModalProducts);
    setIsProductBrowserOpen(false);
    toast({
      title: "Products Updated",
      description: `${selectedModalProducts.length} product(s) selected`,
    });
  };

  const handleConfirmCollectionSelection = () => {
    form.setValue("selectedCollections", selectedModalCollections);
    setShowCollectionBrowseDialog(false);
    toast({
      title: "Collections Updated", 
      description: `${selectedModalCollections.length} collection(s) selected`,
    });
  };

  // Filter functions
  const filteredProducts = products.filter((product: any) => {
    if (!productSearchTerm) return false;
    const searchLower = productSearchTerm.toLowerCase();
    return product.name.toLowerCase().includes(searchLower);
  });

  const filteredCollections = collections.filter((collection: Collection) => {
    if (!searchTerm) return form.watch("selectedCollections").includes(collection.id);
    const searchLower = searchTerm.toLowerCase();
    return collection.name.toLowerCase().includes(searchLower);
  });

  const filteredModalProducts = products.filter((product: any) => {
    if (!modalProductSearch) return true;
    const searchLower = modalProductSearch.toLowerCase();
    return product.name.toLowerCase().includes(searchLower);
  });

  const filteredModalCollections = collections.filter((collection: Collection) => {
    if (!modalCollectionSearch) return true;
    const searchLower = modalCollectionSearch.toLowerCase();
    return collection.name.toLowerCase().includes(searchLower);
  });

  if (isLoading) {
    return <div className="container mx-auto p-6">Loading...</div>;
  }

  if (!discount) {
    return <div className="container mx-auto p-6">Discount not found</div>;
  }

  const displayTitle = () => {
    if (watchMethod === "discount_code") {
      const code = form.watch("code");
      return code || "No discount code yet";
    } else {
      const title = form.watch("title");
      return title || "No title yet";
    }
  };

  const getMethodLabel = () => {
    return watchMethod === "discount_code" ? "Code" : "Automatic";
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/admin/discounts")}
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
                  <CardTitle className="text-lg">{getDiscountTypeTitle()}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 block">Method</label>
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
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Maximum discount uses */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="limit-number-of-times"
                        checked={watchMaxUses}
                        onCheckedChange={(checked) => form.setValue("maxUses", !!checked)}
                      />
                      <label htmlFor="limit-number-of-times" className="font-medium">
                        Limit number of times this discount can be used in total
                      </label>
                    </div>
                    
                    {watchMaxUses && (
                      <div className="ml-6 space-y-3">
                        <FormField
                          control={form.control}
                          name="totalUsageLimit"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  {...field}
                                  type="number"
                                  placeholder=""
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "") {
                                      field.onChange(undefined);
                                    } else {
                                      field.onChange(Number(value));
                                    }
                                  }}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="limit-to-one-use-per-customer"
                        checked={watchMaxUsesPerCustomer}
                        onCheckedChange={(checked) => form.setValue("maxUsesPerCustomer", !!checked)}
                      />
                      <label htmlFor="limit-to-one-use-per-customer" className="font-medium">
                        Limit to one use per customer
                      </label>
                    </div>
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
                        id="combine-product-discounts"
                        checked={form.watch("combineWithProductDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                      />
                      <label htmlFor="combine-product-discounts" className="font-medium">
                        Product discounts
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="combine-order-discounts"
                        checked={form.watch("combineWithOrderDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                      />
                      <label htmlFor="combine-order-discounts" className="font-medium">
                        Order discounts
                      </label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="combine-shipping-discounts"
                        checked={form.watch("combineWithShippingDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithShippingDiscounts", !!checked)}
                      />
                      <label htmlFor="combine-shipping-discounts" className="font-medium">
                        Shipping discounts
                      </label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Active dates */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start date</FormLabel>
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
                            <FormLabel>Start time</FormLabel>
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
                        id="set-end-date"
                        checked={watchHasEndDate}
                        onCheckedChange={(checked) => form.setValue("hasEndDate", !!checked)}
                      />
                      <label htmlFor="set-end-date" className="font-medium">
                        Set end date
                      </label>
                    </div>

                    {watchHasEndDate && (
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="endDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End date</FormLabel>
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
                              <FormLabel>End time</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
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

              <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setLocation("/admin/discounts")}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateDiscountMutation.isPending}>
                  {updateDiscountMutation.isPending ? "Saving..." : "Save discount"}
                </Button>
              </div>
            </form>
          </Form>
        </div>

        {/* Right Column - Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-medium text-lg">{displayTitle()}</h3>
                  {watchMethod === "discount_code" && form.watch("code") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(form.watch("code"))}
                      className="h-6 w-6 p-0 ml-1"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  )}
                </div>
                {watchMethod === "discount_code" && (
                  <p className="text-sm text-gray-500 mt-1">Code</p>
                )}
                {watchMethod === "automatic_discount" && (
                  <p className="text-sm text-gray-500 mt-1">Automatic</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="outline" className="text-xs">
                    {getDiscountTypeTitle()}
                  </Badge>
                </div>
              </div>
              
              <div className="pt-4 border-t">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Type</span>
                    <span>{form.watch("discountType") === "percentage" ? "Percentage" : "Fixed amount"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Value</span>
                    <span>
                      {form.watch("discountType") === "percentage" ? 
                        `${form.watch("discountValue") || 0}%` : 
                        `$${(form.watch("discountValue") || 0).toFixed(2)}`
                      }
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Applies to</span>
                    <span className="capitalize">{form.watch("appliesTo")?.replace("_", " ")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Minimum requirements</span>
                    <span className="capitalize">{form.watch("minimumRequirement")?.replace("_", " ")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Customer eligibility</span>
                    <span className="capitalize">{form.watch("eligibility")?.replace("_", " ")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Usage limits</span>
                    <span>{form.watch("maxUses") ? "Limited" : "Unlimited"}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Active dates</span>
                    <span>{form.watch("hasEndDate") ? "Scheduled" : "No end date"}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Product Browser Dialog */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Browse products</DialogTitle>
            <DialogDescription>
              Search and select products to apply this discount to
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search products..."
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Selection Summary */}
            {selectedModalProducts.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalProducts.length} product(s) selected
                </p>
              </div>
            )}

            {/* Products List */}
            <div className="max-h-96 overflow-y-auto border rounded-lg">
              <div className="divide-y">
                {filteredModalProducts.map((product: any) => (
                  <div key={product.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        id={`modal-product-${product.id}`}
                        checked={selectedModalProducts.includes(product.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedModalProducts([...selectedModalProducts, product.id]);
                          } else {
                            setSelectedModalProducts(selectedModalProducts.filter(id => id !== product.id));
                          }
                        }}
                        className="mt-1"
                      />
                      <div className="flex-1 min-w-0">
                        <label htmlFor={`modal-product-${product.id}`} className="font-medium cursor-pointer block">
                          {product.name}
                        </label>
                        <p className="text-sm text-gray-500 mt-1">{product.description}</p>
                        <p className="text-sm font-medium text-green-600 mt-2">
                          ${Number(product.price || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
                {filteredModalProducts.length === 0 && (
                  <div className="p-8 text-center text-gray-500">
                    <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p>No products found</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProductBrowserOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmProductSelection}>
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Collection Browser Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Browse collections</DialogTitle>
            <DialogDescription>
              Search and select collections to apply this discount to
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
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
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalCollections.length} collection(s) selected
                </p>
              </div>
            )}

            {/* Collections List */}
            <div className="max-h-80 overflow-y-auto space-y-2">
              {filteredModalCollections.map((collection: Collection) => {
                return (
                  <div key={collection.id} className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
                       onClick={() => {
                         if (selectedModalCollections.includes(collection.id)) {
                           setSelectedModalCollections(selectedModalCollections.filter(id => id !== collection.id));
                         } else {
                           setSelectedModalCollections([...selectedModalCollections, collection.id]);
                         }
                       }}>
                    <Checkbox
                      checked={selectedModalCollections.includes(collection.id)}
                      onChange={() => {}} // Handled by parent div click
                    />
                    <div className="flex-1">
                      <div className="font-medium">{collection.name}</div>
                    </div>
                  </div>
                );
              })}
              {filteredModalCollections.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <p>No collections found</p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCollectionBrowseDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmCollectionSelection}>
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Browser Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Browse customers</DialogTitle>
            <DialogDescription>
              Search and select customers who can use this discount
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search customers..."
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Selection Summary */}
            {form.watch("selectedCustomers").length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {form.watch("selectedCustomers").length} customer(s) selected
                </p>
              </div>
            )}

            {/* Customers List */}
            <div className="max-h-80 overflow-y-auto space-y-2">
              {customers
                .filter((customer: any) => {
                  if (!customerSearchTerm) return true;
                  return (
                    customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                    customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                  );
                })
                .map((customer: any) => (
                  <div
                    key={customer.id}
                    className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
                    onClick={() => {
                      const selectedCustomers = form.getValues("selectedCustomers");
                      if (selectedCustomers.includes(customer.id)) {
                        form.setValue("selectedCustomers", selectedCustomers.filter(id => id !== customer.id));
                      } else {
                        form.setValue("selectedCustomers", [...selectedCustomers, customer.id]);
                      }
                    }}
                  >
                    <Checkbox
                      checked={form.watch("selectedCustomers").includes(customer.id)}
                      onChange={() => {}} // Handled by parent div click
                    />
                    <div className="flex-1">
                      <div className="font-medium">{customer.name}</div>
                      <div className="text-sm text-gray-500">{customer.email}</div>
                    </div>
                  </div>
                ))}
              {customers.filter((customer: any) => {
                if (!customerSearchTerm) return true;
                return (
                  customer.name?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                );
              }).length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Users className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p>No customers found</p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCustomerBrowseDialog(false)}>
              Cancel
            </Button>
            <Button onClick={() => setShowCustomerBrowseDialog(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}