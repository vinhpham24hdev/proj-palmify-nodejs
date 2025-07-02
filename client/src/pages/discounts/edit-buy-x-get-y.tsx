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

// Schema for Buy X get Y discount
const buyXGetYSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  value: z.number().min(0),
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  
  // Buy X Get Y specific fields
  customerBuys: z.enum(["minimum_quantity", "minimum_amount"]).default("minimum_quantity"),
  customerBuysValue: z.number().min(0),
  customerGets: z.enum(["percentage_off", "amount_off", "free"]).default("percentage_off"),
  customerGetsValue: z.number().min(0).optional(),
  customerGetsProductType: z.enum(["all_products", "specific_collections", "specific_products"]).default("specific_products"),
  maxUsesPerOrder: z.number().optional(),
  setMaxUsesPerOrder: z.boolean().default(false),
  
  appliesTo: z.enum(["all_products", "specific_collections", "specific_products"]).default("all_products"),
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  
  maximumUses: z.number().optional(),
  totalUsageLimit: z.number().optional(),
  limitTotalUses: z.boolean().default(false),
  limitOnePerCustomer: z.boolean().default(false),
  combineWithOtherDiscounts: z.boolean().default(false),
  combineWithProductDiscounts: z.boolean().default(false),
  combineWithOrderDiscounts: z.boolean().default(false),
  combineWithShippingDiscounts: z.boolean().default(false),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  setEndDate: z.boolean().default(false),
  selectedProducts: z.array(z.number()).default([]),
  selectedCollections: z.array(z.number()).default([]),
  selectedCustomerGetsProducts: z.array(z.number()).default([]),
  selectedCustomers: z.array(z.number()).default([]),
  selectedSegments: z.array(z.number()).default([]),
  salesChannelAccess: z.boolean().default(true),
});

type BuyXGetYForm = z.infer<typeof buyXGetYSchema>;

export default function EditBuyXGetYPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Product and collection browser states
  const [isProductBrowserOpen, setIsProductBrowserOpen] = useState(false);
  const [isCustomerGetsProductBrowserOpen, setIsCustomerGetsProductBrowserOpen] = useState(false);
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [showCollectionBrowseDialog, setShowCollectionBrowseDialog] = useState(false);
  
  // Search states for browsers
  const [modalProductSearch, setModalProductSearch] = useState("");
  const [modalCollectionSearch, setModalCollectionSearch] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  
  // Selection states for browsers
  const [selectedModalProducts, setSelectedModalProducts] = useState<number[]>([]);
  const [selectedModalCollections, setSelectedModalCollections] = useState<number[]>([]);
  const [selectedCustomerGetsProducts, setSelectedCustomerGetsProducts] = useState<number[]>([]);

  // Fetch existing discount data
  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
    enabled: !!id,
  });

  // Form setup
  const form = useForm<BuyXGetYForm>({
    resolver: zodResolver(buyXGetYSchema),
    defaultValues: {
      method: "discount_code",
      type: "percentage",
      value: 0,
      customerBuys: "minimum_quantity",
      customerBuysValue: 1,
      customerGets: "percentage_off",
      customerGetsValue: 0,
      customerGetsProductType: "specific_products",
      appliesTo: "specific_products",
      eligibility: "all_customers",
      limitTotalUses: false,
      limitOnePerCustomer: false,
      combineWithOtherDiscounts: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      selectedProducts: [],
      selectedCollections: [],
      selectedCustomerGetsProducts: [],
      selectedCustomers: [],
      selectedSegments: [],
      salesChannelAccess: true,
      startsAt: new Date().toISOString().split('T')[0] + 'T00:00',
    },
  });

  // Data queries
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
  });

  const { data: collections = [] } = useQuery({
    queryKey: ["/api/collections"],
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["/api/customers"],
  });

  // Populate form with existing discount data
  useEffect(() => {
    if (discount) {
      // Set browser selection states to match existing discount data
      setSelectedModalProducts((discount as any).eligibleProductIds || []);
      setSelectedModalCollections((discount as any).eligibleCollectionIds || []);
      setSelectedCustomerGetsProducts((discount as any).customerGetsProductIds || []);
      
      // Reset form with discount data
      const discountData = discount as any;
      form.reset({
        code: discountData.code || "",
        name: discountData.name || "",
        title: discountData.name || "",
        description: discountData.description || "",
        type: discountData.type as "percentage" | "fixed_amount",
        value: discountData.value || 0,
        method: discountData.code ? "discount_code" : "automatic_discount",
        customerBuys: discountData.customerBuys as "minimum_quantity" | "minimum_amount" || "minimum_quantity",
        customerBuysValue: discountData.customerBuysValue || 1,
        customerGets: discountData.customerGets as "percentage_off" | "amount_off" | "free" || "percentage_off",
        customerGetsValue: discountData.customerGetsValue || 0,
        customerGetsProductType: "specific_products",
        appliesTo: discountData.appliesTo as "all_products" | "specific_collections" | "specific_products" || "specific_products",
        eligibility: "all_customers",
        limitTotalUses: !!discountData.usageLimit,
        totalUsageLimit: discountData.usageLimit || undefined,
        limitOnePerCustomer: false,
        combineWithOtherDiscounts: discountData.combinable || false,
        combineWithProductDiscounts: false,
        combineWithOrderDiscounts: false,
        combineWithShippingDiscounts: false,
        selectedProducts: discountData.eligibleProductIds || [],
        selectedCollections: discountData.eligibleCollectionIds || [],
        selectedCustomerGetsProducts: discountData.customerGetsProductIds || [],
        selectedCustomers: discountData.eligibleCustomerIds || [],
        selectedSegments: [],
        salesChannelAccess: true,
        startsAt: discountData.startsAt ? new Date(discountData.startsAt).toISOString().split('T')[0] + 'T' + new Date(discountData.startsAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        endsAt: discountData.expiresAt ? new Date(discountData.expiresAt).toISOString().split('T')[0] + 'T' + new Date(discountData.expiresAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        setEndDate: !!discountData.expiresAt,
        setMaxUsesPerOrder: !!discountData.maxUsesPerOrder,
        maxUsesPerOrder: discountData.maxUsesPerOrder || undefined,
      });
    }
  }, [discount, form]);

  // Update discount mutation
  const updateDiscountMutation = useMutation({
    mutationFn: async (data: BuyXGetYForm) => {
      // Map form values to database enum values
      const mapCustomerEligibility = (eligibility: string) => {
        switch (eligibility) {
          case "all_customers":
            return "all";
          case "specific_customers":
            return "specific_customers";
          case "specific_customer_segments":
            return "customer_groups";
          default:
            return "all";
        }
      };

      const mapAppliesTo = (appliesTo: string) => {
        switch (appliesTo) {
          case "all_products":
            return "specific_products"; // Database doesn't have all_products, use specific_products with empty array
          case "specific_products":
            return "specific_products";
          case "specific_collections":
            return "specific_collections";
          default:
            return "specific_products";
        }
      };

      const discountData: InsertDiscount = {
        code: data.code || data.name || "",
        name: data.name || data.code || "",
        description: data.description,
        category: "buy_x_get_y",
        type: data.type,
        value: data.customerGetsValue || 0,
        appliesTo: mapAppliesTo(data.appliesTo),
        eligibleProductIds: data.appliesTo === "all_products" ? null : (data.selectedProducts.length > 0 ? data.selectedProducts : null),
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        customerEligibility: mapCustomerEligibility(data.eligibility),
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        usageLimit: data.totalUsageLimit,
        combinable: data.combineWithOtherDiscounts,
        startsAt: data.startsAt ? new Date(data.startsAt).toISOString() : null,
        expiresAt: data.endsAt ? new Date(data.endsAt).toISOString() : null,
        isActive: true,
        
        // Buy X Get Y specific fields
        customerBuys: data.customerBuys,
        customerBuysValue: data.customerBuysValue,
        customerGets: data.customerGets,
        customerGetsValue: data.customerGetsValue,
        customerGetsProductIds: data.selectedCustomerGetsProducts.length > 0 ? data.selectedCustomerGetsProducts : null,
        maxUsesPerOrder: data.setMaxUsesPerOrder ? data.maxUsesPerOrder : null,
      };

      return apiRequest(`/api/discounts/${id}`, "PUT", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
      toast({
        title: "Success",
        description: "Buy X get Y discount updated successfully",
      });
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

  const onSubmit = (data: BuyXGetYForm) => {
    updateDiscountMutation.mutate(data);
  };

  // Filter functions for browsers
  const filteredProducts = (products as any[]).filter((product: any) =>
    product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
    product.sku?.toLowerCase().includes(modalProductSearch.toLowerCase())
  );

  const filteredModalProducts = filteredProducts;

  const filteredCollections = (collections as any[]).filter((collection: any) =>
    collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase())
  );

  const filteredModalCollections = filteredCollections;

  const filteredCustomers = (customers as any[]).filter((customer: any) =>
    customer.firstName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.lastName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
    customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
  );

  // Browser handlers
  const handleToggleModalProduct = (productId: number) => {
    setSelectedModalProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleToggleModalCollection = (collectionId: number) => {
    setSelectedModalCollections(prev =>
      prev.includes(collectionId)
        ? prev.filter(id => id !== collectionId)
        : [...prev, collectionId]
    );
  };

  const handleToggleCustomerGetsProduct = (productId: number) => {
    setSelectedCustomerGetsProducts(prev =>
      prev.includes(productId)
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const handleConfirmProductSelection = () => {
    form.setValue("selectedProducts", selectedModalProducts);
    setIsProductBrowserOpen(false);
    setModalProductSearch("");
    if (selectedModalProducts.length > 0) {
      toast({
        title: "Products Selected",
        description: `${selectedModalProducts.length} product(s) selected for discount`,
      });
    }
  };

  const handleConfirmCollectionSelection = () => {
    form.setValue("selectedCollections", selectedModalCollections);
    setShowCollectionBrowseDialog(false);
    setModalCollectionSearch("");
    if (selectedModalCollections.length > 0) {
      toast({
        title: "Collections Selected",
        description: `${selectedModalCollections.length} collection(s) selected for discount`,
      });
    }
  };

  const handleConfirmCustomerGetsProductSelection = () => {
    form.setValue("selectedCustomerGetsProducts", selectedCustomerGetsProducts);
    setIsCustomerGetsProductBrowserOpen(false);
    if (selectedCustomerGetsProducts.length > 0) {
      toast({
        title: "Products Selected",
        description: `${selectedCustomerGetsProducts.length} product(s) selected for customer gets`,
      });
    }
  };

  const getDiscountTypeTitle = () => {
    return "Buy X get Y";
  };

  const getProductTypeCategory = () => {
    return "Product Discount";
  };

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
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/admin/discounts")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-2xl font-bold">Edit Buy X get Y discount</h1>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-4">
              
              {/* Method Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{getDiscountTypeTitle()}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">Method</label>
                    <div className="flex gap-6 mt-1">
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="discount_code"
                          value="discount_code"
                          checked={form.watch("method") === "discount_code"}
                          onChange={() => form.setValue("method", "discount_code")}
                          className="w-4 h-4"
                        />
                        <label htmlFor="discount_code" className="text-sm font-medium">
                          Discount code
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="radio"
                          id="automatic_discount"
                          value="automatic_discount"
                          checked={form.watch("method") === "automatic_discount"}
                          onChange={() => form.setValue("method", "automatic_discount")}
                          className="w-4 h-4"
                        />
                        <label htmlFor="automatic_discount" className="text-sm font-medium">
                          Automatic discount
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Conditional field based on method */}
                  {form.watch("method") === "discount_code" && (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount code</FormLabel>
                          <div className="flex items-center space-x-2">
                            <FormControl>
                              <Input
                                placeholder="Enter discount code"
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            {field.value && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="px-2"
                                onClick={() => {
                                  navigator.clipboard.writeText(field.value || "");
                                  toast({
                                    title: "Copied",
                                    description: "Discount code copied to clipboard",
                                  });
                                }}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {form.watch("method") === "automatic_discount" && (
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter title"
                              {...field}
                              value={field.value || ""}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Customer Buys Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Customer buys</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="customerBuys"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_quantity"
                              value="minimum_quantity"
                              checked={field.value === "minimum_quantity"}
                              onChange={() => field.onChange("minimum_quantity")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_quantity" className="text-sm font-medium">
                              Minimum quantity of items
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_amount"
                              value="minimum_amount"
                              checked={field.value === "minimum_amount"}
                              onChange={() => field.onChange("minimum_amount")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_amount" className="text-sm font-medium">
                              Minimum purchase amount
                            </label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="customerBuysValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              className="w-full"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || "")}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="appliesTo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Any items from</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Specific products" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="specific_products">Specific products</SelectItem>
                              <SelectItem value="specific_collections">Specific collections</SelectItem>
                              <SelectItem value="all_products">All products</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Collections selection */}
                  {form.watch("appliesTo") === "specific_collections" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Collections</span>
                      
                      {/* Collections Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search collections"
                            className="pl-10"
                            onClick={() => setShowCollectionBrowseDialog(true)}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCollectionBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {/* Selected Collections Display */}
                      {form.watch("selectedCollections").length > 0 && (
                        <div className="space-y-2">
                          <div className="text-sm text-gray-600">
                            {form.watch("selectedCollections").length} collection(s) selected
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {collections && form.watch("selectedCollections").map((collectionId) => {
                              const collection = (collections as any[]).find(c => c.id === collectionId);
                              if (!collection) return null;
                              return (
                                <Badge key={collectionId} variant="secondary" className="px-2 py-1">
                                  <Filter className="h-3 w-3 mr-1" />
                                  {collection.name}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-4 w-4 p-0 ml-1 hover:bg-destructive hover:text-destructive-foreground"
                                    onClick={() => {
                                      const currentCollections = form.watch("selectedCollections");
                                      form.setValue("selectedCollections", currentCollections.filter(id => id !== collectionId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Products selection */}
                  {form.watch("appliesTo") === "specific_products" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Products</span>
                      
                      {/* Products Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search products"
                            className="pl-10"
                            onClick={() => setIsProductBrowserOpen(true)}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsProductBrowserOpen(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {/* Selected Products Display */}
                      {form.watch("selectedProducts").length > 0 && (
                        <div className="space-y-2">
                          <div className="text-sm text-gray-600">
                            {form.watch("selectedProducts").length} product(s) selected
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {products && form.watch("selectedProducts").map((productId) => {
                              const product = (products as any[]).find(p => p.id === productId);
                              if (!product) return null;
                              return (
                                <Badge key={productId} variant="secondary" className="px-2 py-1">
                                  <Package className="h-3 w-3 mr-1" />
                                  {product.name}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-4 w-4 p-0 ml-1 hover:bg-destructive hover:text-destructive-foreground"
                                    onClick={() => {
                                      const currentProducts = form.watch("selectedProducts");
                                      form.setValue("selectedProducts", currentProducts.filter(id => id !== productId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Customer Gets Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Customer gets</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-600">
                    Customers must add the quantity of items specified below to their cart.
                  </p>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="customerGetsValue"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              className="w-full"
                              {...field}
                              value={field.value || ""}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || "")}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="customerGetsProductType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Any items from</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Specific products" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="specific_products">Specific products</SelectItem>
                              <SelectItem value="specific_collections">Specific collections</SelectItem>
                              <SelectItem value="all_products">All products</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Products/Collections selection for Customer Gets */}
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                        <Input
                          placeholder="Search products"
                          className="pl-10"
                          readOnly
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setIsCustomerGetsProductBrowserOpen(true)}
                      >
                        Browse
                      </Button>
                    </div>

                    {/* Selected Products Display for Customer Gets */}
                    {form.watch("selectedCustomerGetsProducts").length > 0 && (
                      <div className="space-y-2">
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedCustomerGetsProducts").length} product(s) selected for customer gets
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {products && form.watch("selectedCustomerGetsProducts").map((productId) => {
                            const product = (products as any[]).find(p => p.id === productId);
                            if (!product) return null;
                            return (
                              <Badge key={productId} variant="secondary" className="px-2 py-1">
                                <Package className="h-3 w-3 mr-1" />
                                {product.name}
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-4 w-4 p-0 ml-1 hover:bg-destructive hover:text-destructive-foreground"
                                  onClick={() => {
                                    const currentProducts = form.watch("selectedCustomerGetsProducts");
                                    form.setValue("selectedCustomerGetsProducts", currentProducts.filter(id => id !== productId));
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </Badge>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">At a discounted value</h4>
                    
                    <FormField
                      control={form.control}
                      name="customerGets"
                      render={({ field }) => (
                        <FormItem>
                          <div className="space-y-3">
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="radio"
                                  id="percentage_off"
                                  value="percentage_off"
                                  checked={field.value === "percentage_off"}
                                  onChange={() => {
                                    field.onChange("percentage_off");
                                    // Reset value when switching types
                                    form.setValue("customerGetsValue", 0);
                                  }}
                                  className="w-4 h-4"
                                />
                                <label htmlFor="percentage_off" className="text-sm font-medium">
                                  Percentage
                                </label>
                              </div>
                              {form.watch("customerGets") === "percentage_off" && (
                                <div className="ml-6">
                                  <FormField
                                    control={form.control}
                                    name="customerGetsValue"
                                    render={({ field: valueField }) => (
                                      <FormItem>
                                        <FormControl>
                                          <div className="relative w-[150px]">
                                            <Input
                                              type="number"
                                              placeholder="0"
                                              className="pr-8"
                                              {...valueField}
                                              value={valueField.value || ""}
                                              onChange={(e) => {
                                                const value = e.target.value;
                                                valueField.onChange(value === "" ? undefined : parseFloat(value) || 0);
                                              }}
                                            />
                                            <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">%</span>
                                          </div>
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                </div>
                              )}
                            </div>
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2">
                                <input
                                  type="radio"
                                  id="amount_off"
                                  value="amount_off"
                                  checked={field.value === "amount_off"}
                                  onChange={() => {
                                    field.onChange("amount_off");
                                    // Reset value when switching types
                                    form.setValue("customerGetsValue", 0);
                                  }}
                                  className="w-4 h-4"
                                />
                                <label htmlFor="amount_off" className="text-sm font-medium">
                                  Amount off each
                                </label>
                              </div>
                              {form.watch("customerGets") === "amount_off" && (
                                <div className="ml-6">
                                  <FormField
                                    control={form.control}
                                    name="customerGetsValue"
                                    render={({ field: valueField }) => (
                                      <FormItem>
                                        <FormControl>
                                          <div className="relative w-[150px]">
                                            <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">$</span>
                                            <Input
                                              type="number"
                                              placeholder="0.00"
                                              className="pl-8"
                                              {...valueField}
                                              value={valueField.value || ""}
                                              onChange={(e) => {
                                                const value = e.target.value;
                                                valueField.onChange(value === "" ? undefined : parseFloat(value) || 0);
                                              }}
                                            />
                                          </div>
                                        </FormControl>
                                        <FormMessage />
                                      </FormItem>
                                    )}
                                  />
                                  <p className="text-xs text-gray-500 mt-1">
                                    For multiple quantities, the discount amount will be taken off each Y item.
                                  </p>
                                </div>
                              )}
                            </div>
                            <div className="flex items-center space-x-2">
                              <input
                                type="radio"
                                id="free"
                                value="free"
                                checked={field.value === "free"}
                                onChange={() => {
                                  field.onChange("free");
                                  // Set value to 100% for free items
                                  form.setValue("customerGetsValue", 100);
                                }}
                                className="w-4 h-4"
                              />
                              <label htmlFor="free" className="text-sm font-medium">
                                Free
                              </label>
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="setMaxUsesPerOrder"
                        checked={form.watch("setMaxUsesPerOrder")}
                        onCheckedChange={(checked) => {
                          form.setValue("setMaxUsesPerOrder", !!checked);
                          if (!checked) {
                            form.setValue("maxUsesPerOrder", undefined);
                          }
                        }}
                      />
                      <label htmlFor="setMaxUsesPerOrder" className="text-sm font-medium">
                        Set a maximum number of uses per order
                      </label>
                    </div>
                    
                    {form.watch("setMaxUsesPerOrder") && (
                      <div className="ml-6">
                        <FormField
                          control={form.control}
                          name="maxUsesPerOrder"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  className="w-[150px]"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(value === "" ? undefined : parseInt(value) || undefined);
                                  }}
                                />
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

              {/* Customer eligibility Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Eligibility</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="eligibility"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="all_customers"
                              value="all_customers"
                              checked={field.value === "all_customers"}
                              onChange={() => field.onChange("all_customers")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="all_customers" className="text-sm font-medium">
                              All customers
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_customer_segments"
                              value="specific_customer_segments"
                              checked={field.value === "specific_customer_segments"}
                              onChange={() => field.onChange("specific_customer_segments")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_customer_segments" className="text-sm font-medium">
                              Specific customer segments
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_customers"
                              value="specific_customers"
                              checked={field.value === "specific_customers"}
                              onChange={() => field.onChange("specific_customers")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_customers" className="text-sm font-medium">
                              Specific customers
                            </label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Customer segments selection */}
                  {form.watch("eligibility") === "specific_customer_segments" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Customer segments</span>
                      
                      {/* Customer segments Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search customer segments"
                            className="pl-10"
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                        >
                          Browse
                        </Button>
                      </div>

                      {form.watch("selectedSegments") && form.watch("selectedSegments").length > 0 && (
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedSegments").length} segment(s) selected
                        </div>
                      )}
                    </div>
                  )}

                  {/* Customers selection */}
                  {form.watch("eligibility") === "specific_customers" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Customers</span>
                      
                      {/* Customers Search Input with Browse Button */}
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                          <Input
                            placeholder="Search customers"
                            className="pl-10"
                            onClick={() => setShowCustomerBrowseDialog(true)}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowCustomerBrowseDialog(true)}
                        >
                          Browse
                        </Button>
                      </div>

                      {form.watch("selectedCustomers") && form.watch("selectedCustomers").length > 0 && (
                        <div className="space-y-2">
                          <div className="text-sm text-gray-600">
                            {form.watch("selectedCustomers").length} customer(s) selected
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {customers && form.watch("selectedCustomers").map((customerId) => {
                              const customer = (customers as any[]).find(c => c.id === customerId);
                              if (!customer) return null;
                              return (
                                <Badge key={customerId} variant="secondary" className="px-2 py-1">
                                  <Users className="h-3 w-3 mr-1" />
                                  {customer.firstName} {customer.lastName}
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-4 w-4 p-0 ml-1 hover:bg-destructive hover:text-destructive-foreground"
                                    onClick={() => {
                                      const currentCustomers = form.watch("selectedCustomers");
                                      form.setValue("selectedCustomers", currentCustomers.filter(id => id !== customerId));
                                    }}
                                  >
                                    <X className="h-3 w-3" />
                                  </Button>
                                </Badge>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Maximum discount uses Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="limitTotalUses"
                        checked={form.watch("limitTotalUses")}
                        onCheckedChange={(checked) => {
                          form.setValue("limitTotalUses", !!checked);
                          if (!checked) {
                            form.setValue("totalUsageLimit", undefined);
                          }
                        }}
                      />
                      <label htmlFor="limitTotalUses" className="font-medium">
                        Limit number of times this discount can be used in total
                      </label>
                    </div>
                    
                    {form.watch("limitTotalUses") && (
                      <div className="ml-6">
                        <FormField
                          control={form.control}
                          name="totalUsageLimit"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  className="w-[150px]"
                                  {...field}
                                  value={field.value || ""}
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    field.onChange(value === "" ? undefined : parseInt(value) || undefined);
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="limitOnePerCustomer"
                      checked={form.watch("limitOnePerCustomer")}
                      onCheckedChange={(checked) => form.setValue("limitOnePerCustomer", !!checked)}
                    />
                    <label htmlFor="limitOnePerCustomer" className="font-medium">
                      Limit to one use per customer
                    </label>
                  </div>
                </CardContent>
              </Card>

              {/* Combinations Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="combineWithProductDiscounts"
                        checked={form.watch("combineWithProductDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                      />
                      <label htmlFor="combineWithProductDiscounts" className="font-medium">
                        Product discounts
                      </label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="combineWithOrderDiscounts"
                        checked={form.watch("combineWithOrderDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                      />
                      <label htmlFor="combineWithOrderDiscounts" className="font-medium">
                        Order discounts
                      </label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Active dates Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="startsAt"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start date and time</FormLabel>
                        <FormControl>
                          <Input
                            type="datetime-local"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="setEndDate"
                        checked={form.watch("setEndDate")}
                        onCheckedChange={(checked) => {
                          form.setValue("setEndDate", !!checked);
                          if (!checked) {
                            form.setValue("endsAt", undefined);
                          }
                        }}
                      />
                      <label htmlFor="setEndDate" className="font-medium">
                        Set end date
                      </label>
                    </div>

                    {form.watch("setEndDate") && (
                      <FormField
                        control={form.control}
                        name="endsAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End date and time</FormLabel>
                            <FormControl>
                              <Input
                                type="datetime-local"
                                {...field}
                                value={field.value || ""}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              
              {/* Summary Card */}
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
                      <li>• {form.watch("customerBuys")} requirement</li>
                      <li>• {form.watch("eligibility") === "all_customers" ? "All customers" : "Specific customers"}</li>
                      <li>• {form.watch("totalUsageLimit") ? `${form.watch("totalUsageLimit")} use limit` : "No usage limits"}</li>
                      <li>• {form.watch("combineWithOtherDiscounts") ? "Can combine with other discounts" : "Can't combine with other discounts"}</li>
                      <li>• {form.watch("startsAt") ? "Scheduled activation" : "Active from today"}</li>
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
                      <h4 className="text-sm font-medium">Online Store</h4>
                      <p className="text-sm text-gray-500">Available in your online store.</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      Active
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={updateDiscountMutation.isPending}>
                  {updateDiscountMutation.isPending ? "Saving..." : "Save discount"}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Form>

      {/* Product Browser Dialog */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse products</DialogTitle>
            <DialogDescription>
              Search and select products to apply this discount to
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search bar */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search products..."
                  className="pl-10"
                  value={modalProductSearch}
                  onChange={(e) => setModalProductSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Selection summary */}
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="text-sm font-medium">
                {selectedModalProducts.length} product(s) selected
              </div>
            </div>

            {/* Products list */}
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-2">
                {filteredModalProducts.map((product: any) => (
                  <div
                    key={product.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedModalProducts.includes(product.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                    }`}
                    onClick={() => handleToggleModalProduct(product.id)}
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        checked={selectedModalProducts.includes(product.id)}
                        onChange={() => handleToggleModalProduct(product.id)}
                      />
                      <div className="flex-1">
                        <div className="font-medium">{product.name}</div>
                        {product.sku && (
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            SKU: {product.sku}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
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
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Gets Product Browser Dialog */}
      <Dialog open={isCustomerGetsProductBrowserOpen} onOpenChange={setIsCustomerGetsProductBrowserOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse products for customer gets</DialogTitle>
            <DialogDescription>
              Search and select products that customers will get with this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search bar */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search products..."
                  className="pl-10"
                  value={modalProductSearch}
                  onChange={(e) => setModalProductSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Selection summary */}
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="text-sm font-medium">
                {selectedCustomerGetsProducts.length} product(s) selected for customer gets
              </div>
            </div>

            {/* Products list */}
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-2">
                {filteredModalProducts.map((product: any) => (
                  <div
                    key={product.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedCustomerGetsProducts.includes(product.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                    }`}
                    onClick={() => handleToggleCustomerGetsProduct(product.id)}
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        checked={selectedCustomerGetsProducts.includes(product.id)}
                        onChange={() => handleToggleCustomerGetsProduct(product.id)}
                      />
                      <div className="flex-1">
                        <div className="font-medium">{product.name}</div>
                        {product.sku && (
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            SKU: {product.sku}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsCustomerGetsProductBrowserOpen(false);
                setModalProductSearch("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleConfirmCustomerGetsProductSelection}>
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Collection Browser Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse collections</DialogTitle>
            <DialogDescription>
              Search and select collections to apply this discount to
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search bar */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search collections..."
                  className="pl-10"
                  value={modalCollectionSearch}
                  onChange={(e) => setModalCollectionSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Selection summary */}
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="text-sm font-medium">
                {selectedModalCollections.length} collection(s) selected
              </div>
            </div>

            {/* Collections list */}
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-2">
                {filteredModalCollections.map((collection) => (
                  <div
                    key={collection.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedModalCollections.includes(collection.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                    }`}
                    onClick={() => handleToggleModalCollection(collection.id)}
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        checked={selectedModalCollections.includes(collection.id)}
                        onChange={() => handleToggleModalCollection(collection.id)}
                      />
                      <div className="flex-1">
                        <div className="font-medium">{collection.name}</div>
                        {collection.description && (
                          <div className="text-sm text-gray-600 dark:text-gray-400">
                            {collection.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCollectionBrowseDialog(false);
                setModalCollectionSearch("");
              }}
            >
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
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse customers</DialogTitle>
            <DialogDescription>
              Search and select customers to apply this discount to
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Search bar */}
            <div className="mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search customers..."
                  className="pl-10"
                  value={customerSearchTerm}
                  onChange={(e) => setCustomerSearchTerm(e.target.value)}
                />
              </div>
            </div>

            {/* Selection summary */}
            <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="text-sm font-medium">
                {form.watch("selectedCustomers").length} customer(s) selected
              </div>
            </div>

            {/* Customers list */}
            <div className="flex-1 overflow-y-auto">
              <div className="space-y-2">
                {filteredCustomers.map((customer: any) => (
                  <div
                    key={customer.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      form.watch("selectedCustomers").includes(customer.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600"
                    }`}
                    onClick={() => {
                      const current = form.watch("selectedCustomers");
                      if (current.includes(customer.id)) {
                        form.setValue("selectedCustomers", current.filter(id => id !== customer.id));
                      } else {
                        form.setValue("selectedCustomers", [...current, customer.id]);
                      }
                    }}
                  >
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        checked={form.watch("selectedCustomers").includes(customer.id)}
                      />
                      <div className="flex-1">
                        <div className="font-medium">
                          {customer.firstName} {customer.lastName}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {customer.email}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowCustomerBrowseDialog(false);
                setCustomerSearchTerm("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                setShowCustomerBrowseDialog(false);
                setCustomerSearchTerm("");
                toast({
                  title: "Customers Selected",
                  description: `${form.watch("selectedCustomers").length} customer(s) selected for discount`,
                });
              }}
            >
              Confirm selection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}