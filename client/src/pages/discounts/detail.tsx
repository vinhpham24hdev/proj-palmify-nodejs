import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Search, Edit, X, Package, Filter, Trash2 } from "lucide-react";
import { z } from "zod";

const extendedDiscountSchema = z.object({
  code: z.string().min(1, "Discount code is required"),
  name: z.string().min(1, "Discount name is required"),
  description: z.string().optional(),
  
  // Core discount fields
  discountType: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  discountValue: z.number().min(0),
  
  // Applies to fields
  appliesTo: z.enum(["all_products", "specific_collections", "specific_products"]).default("all_products"),
  selectedProducts: z.array(z.number()).default([]),
  selectedCollections: z.array(z.number()).default([]),
  
  // Customer eligibility
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  selectedCustomers: z.array(z.string()).default([]),
  
  // Purchase requirements
  minimumRequirement: z.enum(["none", "minimum_purchase_amount", "minimum_quantity"]).default("none"),
  minimumPurchaseAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
  
  // Usage limits
  maxUses: z.boolean().default(false),
  totalUsageLimit: z.number().optional(),
  maxUsesPerCustomer: z.boolean().default(false),
  
  // Combinations
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  
  // Dates
  startDate: z.string().optional(),
  startTime: z.string().optional(),
  hasEndDate: z.boolean().default(false),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
  
  // Channel access
  salesChannelAccess: z.boolean().default(true),
  
  // Status
  isActive: z.boolean().default(true),
});

type ExtendedDiscountForm = z.infer<typeof extendedDiscountSchema>;

export default function DiscountDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  const [isProductBrowserOpen, setIsProductBrowserOpen] = useState(false);
  const [modalProductSearch, setModalProductSearch] = useState("");
  const [selectedModalProducts, setSelectedModalProducts] = useState<number[]>([]);

  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
  });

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
      code: "",
      name: "",
      description: "",
      discountType: "percentage",
      discountValue: 0,
      appliesTo: "all_products",
      selectedProducts: [],
      selectedCollections: [],
      eligibility: "all_customers",
      selectedCustomers: [],
      minimumRequirement: "none",
      minimumPurchaseAmount: 0,
      minimumQuantity: 0,
      maxUses: false,
      totalUsageLimit: 0,
      maxUsesPerCustomer: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      startDate: "",
      startTime: "",
      hasEndDate: false,
      endDate: "",
      endTime: "",
      salesChannelAccess: true,
      isActive: true,
    },
  });

  // Populate form when discount data loads
  useEffect(() => {
    if (discount) {
      const formData = {
        code: discount.code || "",
        name: discount.name || "",
        description: discount.description || "",
        discountType: discount.type === "percentage" ? "percentage" : "fixed_amount",
        discountValue: discount.value || 0,
        appliesTo: discount.appliesTo || "all_products",
        selectedProducts: discount.eligibleProductIds || [],
        selectedCollections: discount.eligibleCollectionIds || [],
        eligibility: discount.customerEligibility === "all" ? "all_customers" : 
                    discount.customerEligibility === "specific_customers" ? "specific_customers" : "specific_customer_segments",
        selectedCustomers: discount.eligibleCustomerIds || [],
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "none",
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

  const updateDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      const startDateTime = data.startDate && data.startTime 
        ? `${data.startDate}T${data.startTime}:00.000Z`
        : null;
      
      const endDateTime = data.hasEndDate && data.endDate && data.endTime 
        ? `${data.endDate}T${data.endTime}:00.000Z`
        : null;

      const discountData = {
        code: data.code,
        name: data.name,
        description: data.description || null,
        type: data.discountType,
        value: data.discountValue,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumPurchaseAmount || null : null,
        usageLimit: data.maxUses ? data.totalUsageLimit || null : null,
        isActive: data.isActive,
        startsAt: startDateTime,
        expiresAt: endDateTime,
        appliesTo: data.appliesTo,
        eligibleProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        customerEligibility: data.eligibility === "all_customers" ? "all" : data.eligibility === "specific_customers" ? "specific_customers" : "customer_groups",
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        isFirstTimeCustomerOnly: false,
        combinable: data.combineWithProductDiscounts || data.combineWithOrderDiscounts || data.combineWithShippingDiscounts,
        maximumDiscountAmount: null,
      };

      return apiRequest(`/api/discounts/${id}`, "PATCH", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update discount",
        variant: "destructive",
      });
    },
  });

  const deleteDiscountMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/discounts/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Discount deleted successfully",
      });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ExtendedDiscountForm) => {
    updateDiscountMutation.mutate(data);
  };

  const filteredProducts = products.filter((product: any) => {
    if (!productSearchTerm) return true;
    const searchLower = productSearchTerm.toLowerCase();
    return (
      product.name.toLowerCase().includes(searchLower) ||
      product.sku?.toLowerCase().includes(searchLower) ||
      product.description?.toLowerCase().includes(searchLower)
    );
  });

  const filteredModalProducts = products.filter((product: any) => {
    if (!modalProductSearch) return true;
    const searchLower = modalProductSearch.toLowerCase();
    return (
      product.name.toLowerCase().includes(searchLower) ||
      product.sku?.toLowerCase().includes(searchLower) ||
      product.description?.toLowerCase().includes(searchLower)
    );
  });

  const filteredCustomers = customers.filter((customer: any) =>
    customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase())
  );

  const filteredCollections = collections.filter((collection: any) =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenProductBrowser = () => {
    setSelectedModalProducts([...form.watch("selectedProducts")]);
    setIsProductBrowserOpen(true);
  };

  const handleConfirmProductSelection = () => {
    form.setValue("selectedProducts", selectedModalProducts);
    setIsProductBrowserOpen(false);
  };

  const watchAppliesTo = form.watch("appliesTo");
  const watchEligibility = form.watch("eligibility");
  const watchMinimumRequirement = form.watch("minimumRequirement");
  const watchMaxUses = form.watch("maxUses");
  const watchMaxUsesPerCustomer = form.watch("maxUsesPerCustomer");
  const watchHasEndDate = form.watch("hasEndDate");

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
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {getDiscountTypeTitle()}
          </h1>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete discount</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this discount? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteDiscountMutation.mutate()}
                className="bg-red-600 hover:bg-red-700"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Form */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Method */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Method</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                    <div className="space-y-0.5">
                      <label className="text-base font-medium">Discount code</label>
                      <p className="text-sm text-gray-600 dark:text-gray-400">
                        Customers must enter this code at checkout
                      </p>
                    </div>
                    <div className="h-4 w-4 rounded-full bg-blue-600" />
                  </div>

                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount code</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Enter discount code" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Value */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="discountType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount value</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="percentage">Percentage</SelectItem>
                              <SelectItem value="fixed_amount">Fixed amount</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="discountValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>&nbsp;</FormLabel>
                          <FormControl>
                            <div className="relative">
                              {form.watch("discountType") === "fixed_amount" && (
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
                                  HK$
                                </span>
                              )}
                              <Input
                                {...field}
                                type="number"
                                min="0"
                                step={form.watch("discountType") === "percentage" ? "1" : "0.01"}
                                placeholder={form.watch("discountType") === "percentage" ? "0" : "0.00"}
                                className={form.watch("discountType") === "fixed_amount" ? "pl-12" : ""}
                                onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                              />
                              {form.watch("discountType") === "percentage" && (
                                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">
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
                </CardContent>
              </Card>

              {/* Applies to */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Applies to</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchAppliesTo === "all_products" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("appliesTo", "all_products")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">All products</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchAppliesTo === "all_products" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchAppliesTo === "specific_collections" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("appliesTo", "specific_collections")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Specific collections</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchAppliesTo === "specific_collections" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchAppliesTo === "specific_products" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("appliesTo", "specific_products")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Specific products</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchAppliesTo === "specific_products" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>
                  </div>

                  {watchAppliesTo === "specific_collections" && (
                    <div className="space-y-4 mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Collections</h4>
                        <Button variant="outline" size="sm">
                          Browse
                        </Button>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search collections"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {filteredCollections.map((collection: any) => {
                          const isSelected = form.watch("selectedCollections").includes(collection.id);
                          return (
                            <div
                              key={collection.id}
                              className="flex items-center space-x-3 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer"
                              onClick={() => {
                                const current = form.getValues("selectedCollections");
                                if (isSelected) {
                                  form.setValue("selectedCollections", current.filter(id => id !== collection.id));
                                } else {
                                  form.setValue("selectedCollections", [...current, collection.id]);
                                }
                              }}
                            >
                              <Checkbox checked={isSelected} />
                              <span className="text-sm">{collection.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {watchAppliesTo === "specific_products" && (
                    <div className="space-y-4 mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Products</h4>
                        <Button variant="outline" size="sm" onClick={handleOpenProductBrowser}>
                          Browse
                        </Button>
                      </div>
                      
                      {form.watch("selectedProducts").length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm text-gray-600 dark:text-gray-400">
                            {form.watch("selectedProducts").length} product{form.watch("selectedProducts").length !== 1 ? 's' : ''} selected
                          </p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {form.watch("selectedProducts").map((productId: number) => {
                              const product = products.find((p: any) => p.id === productId);
                              return product ? (
                                <div key={productId} className="flex items-center justify-between text-sm bg-white dark:bg-gray-800 p-2 rounded border">
                                  <span>{product.name}</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const current = form.getValues("selectedProducts");
                                      form.setValue("selectedProducts", current.filter(id => id !== productId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              ) : null;
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Customer eligibility */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Customer eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchEligibility === "all_customers" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("eligibility", "all_customers")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">All customers</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchEligibility === "all_customers" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchEligibility === "specific_customer_segments" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("eligibility", "specific_customer_segments")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Specific customer segments</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchEligibility === "specific_customer_segments" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchEligibility === "specific_customers" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("eligibility", "specific_customers")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Specific customers</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchEligibility === "specific_customers" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>
                  </div>

                  {watchEligibility === "specific_customers" && (
                    <div className="space-y-4 mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search customers"
                          value={customerSearchTerm}
                          onChange={(e) => setCustomerSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {filteredCustomers.map((customer: any) => {
                          const isSelected = form.watch("selectedCustomers").includes(customer.id);
                          return (
                            <div
                              key={customer.id}
                              className="flex items-center space-x-3 p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded cursor-pointer"
                              onClick={() => {
                                const current = form.getValues("selectedCustomers");
                                if (isSelected) {
                                  form.setValue("selectedCustomers", current.filter(id => id !== customer.id));
                                } else {
                                  form.setValue("selectedCustomers", [...current, customer.id]);
                                }
                              }}
                            >
                              <Checkbox checked={isSelected} />
                              <div className="flex flex-col">
                                <span className="text-sm font-medium">{customer.name}</span>
                                <span className="text-xs text-gray-500">{customer.email}</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Purchase requirements */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Purchase requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchMinimumRequirement === "none" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("minimumRequirement", "none")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">None</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchMinimumRequirement === "none" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchMinimumRequirement === "minimum_purchase_amount" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("minimumRequirement", "minimum_purchase_amount")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Minimum purchase amount</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchMinimumRequirement === "minimum_purchase_amount" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
                    </div>

                    <div 
                      className={`flex items-center justify-between rounded-lg border p-4 cursor-pointer transition-colors ${
                        watchMinimumRequirement === "minimum_quantity" 
                          ? "bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" 
                          : "hover:bg-gray-50 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => form.setValue("minimumRequirement", "minimum_quantity")}
                    >
                      <div className="space-y-0.5">
                        <label className="text-base font-medium cursor-pointer">Minimum quantity of items</label>
                      </div>
                      <div className={`h-4 w-4 rounded-full ${watchMinimumRequirement === "minimum_quantity" ? "bg-blue-600" : "border-2 border-gray-300"}`} />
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

              {/* Maximum discount uses */}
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
                  onClick={() => setLocation("/admin/discounts")}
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

        {/* Right Column - Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">
                  {form.watch("code") ? "Discount code" : "No discount code yet"}
                </CardTitle>
                {form.watch("code") && (
                  <Button variant="ghost" size="sm">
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
                  <Badge variant="secondary">{getDiscountTypeTitle()}</Badge>
                  <Edit className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">Product discount</span>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium">Details</label>
                <ul className="text-sm text-gray-600 dark:text-gray-300 mt-1 space-y-1">
                  <li>• For Online Store</li>
                  <li>• {watchMinimumRequirement === "none" ? "No minimum purchase requirement" : 
                       watchMinimumRequirement === "minimum_purchase_amount" ? `Minimum purchase HK$${form.watch("minimumPurchaseAmount") || 0}` :
                       `Minimum quantity ${form.watch("minimumQuantity") || 0} items`}</li>
                  <li>• {watchEligibility === "all_customers" ? "All customers" : 
                       watchEligibility === "specific_customers" ? `${form.watch("selectedCustomers").length} specific customers` :
                       "Specific customer segments"}</li>
                  <li>• {watchMaxUses ? `Limited to ${form.watch("totalUsageLimit")} uses` : "No usage limits"}</li>
                  <li>• {form.watch("combineWithProductDiscounts") || form.watch("combineWithOrderDiscounts") || form.watch("combineWithShippingDiscounts") ? 
                       "Can combine with other discounts" : "Can't combine with other discounts"}</li>
                  <li>• Active from {form.watch("startDate") ? new Date(form.watch("startDate")).toLocaleDateString() : "today"}</li>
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
                  placeholder="Search products..."
                  value={modalProductSearch}
                  onChange={(e) => setModalProductSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Products List */}
            <div className="flex-1 overflow-y-auto py-4">
              <div className="space-y-2">
                {filteredModalProducts.map((product: any) => {
                  const isSelected = selectedModalProducts.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
                      onClick={() => {
                        if (isSelected) {
                          setSelectedModalProducts(selectedModalProducts.filter(id => id !== product.id));
                        } else {
                          setSelectedModalProducts([...selectedModalProducts, product.id]);
                        }
                      }}
                    >
                      <Checkbox checked={isSelected} />
                      <div className="flex-1">
                        <div className="font-medium">{product.name}</div>
                        <div className="text-sm text-gray-500">
                          {product.sku && `SKU: ${product.sku} • `}
                          HK${product.price}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsProductBrowserOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmProductSelection}>
              Add {selectedModalProducts.length} product{selectedModalProducts.length !== 1 ? 's' : ''}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}