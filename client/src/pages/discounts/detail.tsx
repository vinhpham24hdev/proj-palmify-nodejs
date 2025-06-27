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
import { insertDiscountSchema } from "@shared/schema";
import type { InsertDiscount, Collection } from "@shared/schema";
import { ArrowLeft, Search, Edit, X, Package, Filter, Trash2 } from "lucide-react";
import { z } from "zod";

// Extended form schema matching the add page
const extendedDiscountSchema = z.object({
  // Required base fields
  code: z.string().min(1, "Discount code is required"),
  name: z.string().min(1, "Discount name is required"),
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
  
  // Usage and timing
  maxUses: z.boolean().default(false),
  totalUsageLimit: z.number().optional(),
  limitOnePerCustomer: z.boolean().default(false),
  hasStartDate: z.boolean().default(false),
  startDate: z.string().optional(),
  startTime: z.string().optional(),
  hasEndDate: z.boolean().default(false),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
  
  // Product/Collection/Customer selections
  selectedProducts: z.array(z.number()).default([]),
  selectedCollections: z.array(z.number()).default([]),
  selectedCustomers: z.array(z.string()).default([]),
  
  // Combination settings
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  
  // Active status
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
      type: "percentage",
      value: 0,
      method: "discount_code",
      discountValue: 0,
      discountType: "percentage",
      appliesTo: "all_products",
      eligibility: "all_customers",
      minimumRequirement: "no_minimum",
      minimumPurchaseAmount: 0,
      minimumQuantity: 0,
      maxUses: false,
      totalUsageLimit: 0,
      limitOnePerCustomer: false,
      hasStartDate: false,
      startDate: "",
      startTime: "",
      hasEndDate: false,
      endDate: "",
      endTime: "",
      selectedProducts: [],
      selectedCollections: [],
      selectedCustomers: [],
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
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
        type: discount.type || "percentage",
        value: discount.value || 0,
        method: discount.code ? "discount_code" : "automatic_discount",
        discountValue: discount.value || 0,
        discountType: discount.type === "percentage" ? "percentage" : "fixed_amount",
        appliesTo: discount.appliesTo || "all_products",
        eligibility: discount.customerEligibility || "all_customers",
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "no_minimum",
        minimumPurchaseAmount: discount.minimumOrderAmount || 0,
        minimumQuantity: 0,
        maxUses: Boolean(discount.usageLimit),
        totalUsageLimit: discount.usageLimit || 0,
        limitOnePerCustomer: false,
        hasStartDate: Boolean(discount.startsAt),
        startDate: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] : "",
        startTime: discount.startsAt ? new Date(discount.startsAt).toTimeString().slice(0, 5) : "",
        hasEndDate: Boolean(discount.expiresAt),
        endDate: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] : "",
        endTime: discount.expiresAt ? new Date(discount.expiresAt).toTimeString().slice(0, 5) : "",
        selectedProducts: discount.eligibleProductIds || [],
        selectedCollections: discount.eligibleCollectionIds || [],
        selectedCustomers: discount.eligibleCustomerIds || [],
        combineWithProductDiscounts: Boolean(discount.combinable),
        combineWithOrderDiscounts: Boolean(discount.combinable),
        combineWithShippingDiscounts: Boolean(discount.combinable),
        isActive: discount.isActive,
      };
      
      form.reset(formData);
    }
  }, [discount, form]);

  const updateDiscountMutation = useMutation({
    mutationFn: async (data: ExtendedDiscountForm) => {
      const startDateTime = data.hasStartDate && data.startDate && data.startTime 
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
        appliesTo: data.appliesTo === "specific_products" ? "specific_products" : "specific_collections",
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

  // Get discount type for title
  const getDiscountTypeTitle = () => {
    if (!discount) return "Discount Details";
    
    if (discount.type === "free_shipping") return "Free shipping";
    if (discount.appliesTo === "specific_products") return "Amount off products";
    return "Amount off order";
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(productSearchTerm.toLowerCase())
  );

  const filteredCustomers = customers.filter(customer =>
    customer.name.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.email.toLowerCase().includes(customerSearchTerm.toLowerCase())
  );

  const filteredCollections = collections.filter(collection =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <div className="flex items-center gap-2 mt-1">
            <Badge variant={discount.isActive ? "default" : "secondary"}>
              {discount.isActive ? "Active" : "Inactive"}
            </Badge>
            {discount.code && (
              <Badge variant="outline">
                {discount.code}
              </Badge>
            )}
          </div>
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
              {/* General Information */}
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

                  <FormField
                    control={form.control}
                    name="method"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-sm font-medium">Method</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select method" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="discount_code">Discount code</SelectItem>
                            <SelectItem value="automatic_discount">Automatic discount</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("method") === "discount_code" && (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            Discount Code
                          </FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount code" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Value Section */}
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
                          <FormLabel className="text-sm font-medium">Type</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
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
                          <FormLabel className="text-sm font-medium">
                            {form.watch("discountType") === "percentage" ? "Percentage (%)" : "Amount (HK$)"}
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="0"
                              step={form.watch("discountType") === "percentage" ? "1" : "0.01"}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Applies To */}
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
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select what this applies to" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all_products">All products</SelectItem>
                            <SelectItem value="specific_collections">Specific collections</SelectItem>
                            <SelectItem value="specific_products">Specific products</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("appliesTo") === "specific_collections" && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search collections..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
                        {filteredCollections.map((collection) => {
                          const isSelected = form.watch("selectedCollections").includes(collection.id);
                          return (
                            <div
                              key={collection.id}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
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

                  {form.watch("appliesTo") === "specific_products" && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search products..."
                          value={productSearchTerm}
                          onChange={(e) => setProductSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
                        {filteredProducts.map((product) => {
                          const isSelected = form.watch("selectedProducts").includes(product.id);
                          return (
                            <div
                              key={product.id}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
                              onClick={() => {
                                const current = form.getValues("selectedProducts");
                                if (isSelected) {
                                  form.setValue("selectedProducts", current.filter(id => id !== product.id));
                                } else {
                                  form.setValue("selectedProducts", [...current, product.id]);
                                }
                              }}
                            >
                              <Checkbox checked={isSelected} />
                              <span className="text-sm">{product.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Minimum Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Minimum requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="minimumRequirement"
                    render={({ field }) => (
                      <FormItem>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select minimum requirement" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="no_minimum">No minimum requirements</SelectItem>
                            <SelectItem value="minimum_purchase_amount">Minimum purchase amount</SelectItem>
                            <SelectItem value="minimum_quantity">Minimum quantity of items</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("minimumRequirement") === "minimum_purchase_amount" && (
                    <FormField
                      control={form.control}
                      name="minimumPurchaseAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            Minimum purchase amount (HK$)
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="0"
                              step="0.01"
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch("minimumRequirement") === "minimum_quantity" && (
                    <FormField
                      control={form.control}
                      name="minimumQuantity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm font-medium">
                            Minimum quantity
                          </FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="1"
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Customer Eligibility */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Customer eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="eligibility"
                    render={({ field }) => (
                      <FormItem>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select customer eligibility" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="all_customers">All customers</SelectItem>
                            <SelectItem value="specific_customer_segments">Specific customer segments</SelectItem>
                            <SelectItem value="specific_customers">Specific customers</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {form.watch("eligibility") === "specific_customers" && (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search customers..."
                          value={customerSearchTerm}
                          onChange={(e) => setCustomerSearchTerm(e.target.value)}
                          className="pl-10"
                        />
                      </div>
                      <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1">
                        {filteredCustomers.map((customer) => {
                          const isSelected = form.watch("selectedCustomers").includes(customer.id);
                          return (
                            <div
                              key={customer.id}
                              className="flex items-center space-x-2 p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded cursor-pointer"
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

              {/* Usage Limits */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Usage limits</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="maxUses"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Limit number of times this discount can be used in total
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />

                  {form.watch("maxUses") && (
                    <FormField
                      control={form.control}
                      name="totalUsageLimit"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              min="1"
                              placeholder="Usage limit"
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  <FormField
                    control={form.control}
                    name="limitOnePerCustomer"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Limit to one use per customer
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Active Dates */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="hasStartDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Set start date and time
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />

                  {form.watch("hasStartDate") && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">Start date</FormLabel>
                            <FormControl>
                              <Input {...field} type="date" />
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
                            <FormLabel className="text-sm font-medium">Start time</FormLabel>
                            <FormControl>
                              <Input {...field} type="time" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  <FormField
                    control={form.control}
                    name="hasEndDate"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                        <FormControl>
                          <Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>
                            Set end date and time
                          </FormLabel>
                        </div>
                      </FormItem>
                    )}
                  />

                  {form.watch("hasEndDate") && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">End date</FormLabel>
                            <FormControl>
                              <Input {...field} type="date" />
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
                            <FormLabel className="text-sm font-medium">End time</FormLabel>
                            <FormControl>
                              <Input {...field} type="time" />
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
              <CardTitle className="text-lg">Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Type and method</p>
                <p className="font-medium">
                  {form.watch("method") === "discount_code" ? "Discount code" : "Automatic discount"} •{" "}
                  {form.watch("discountType") === "percentage" 
                    ? `${form.watch("discountValue")}% off` 
                    : `HK$${form.watch("discountValue")} off`
                  }
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Applies to</p>
                <p className="font-medium">
                  {form.watch("appliesTo") === "all_products" && "All products"}
                  {form.watch("appliesTo") === "specific_collections" && `${form.watch("selectedCollections").length} collections`}
                  {form.watch("appliesTo") === "specific_products" && `${form.watch("selectedProducts").length} products`}
                </p>
              </div>

              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Customer eligibility</p>
                <p className="font-medium">
                  {form.watch("eligibility") === "all_customers" && "All customers"}
                  {form.watch("eligibility") === "specific_customers" && `${form.watch("selectedCustomers").length} customers`}
                  {form.watch("eligibility") === "specific_customer_segments" && "Specific segments"}
                </p>
              </div>

              {form.watch("minimumRequirement") !== "no_minimum" && (
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-300">Minimum requirements</p>
                  <p className="font-medium">
                    {form.watch("minimumRequirement") === "minimum_purchase_amount" && 
                      `Minimum purchase of HK$${form.watch("minimumPurchaseAmount")}`
                    }
                    {form.watch("minimumRequirement") === "minimum_quantity" && 
                      `Minimum ${form.watch("minimumQuantity")} items`
                    }
                  </p>
                </div>
              )}

              <div>
                <p className="text-sm text-gray-600 dark:text-gray-300">Status</p>
                <Badge variant={form.watch("isActive") ? "default" : "secondary"}>
                  {form.watch("isActive") ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center text-gray-500">
                <Package className="h-8 w-8 mx-auto mb-2" />
                <p className="text-sm">Usage statistics will appear here once the discount is used</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}