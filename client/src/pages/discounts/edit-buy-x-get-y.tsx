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
      setSelectedModalProducts(discount.eligibleProductIds || []);
      setSelectedModalCollections(discount.eligibleCollectionIds || []);
      
      // Reset form with discount data
      form.reset({
        code: discount.code || "",
        name: discount.name || "",
        title: discount.name || "",
        description: discount.description || "",
        type: discount.type as "percentage" | "fixed_amount",
        value: discount.value || 0,
        method: "discount_code",
        customerBuys: "minimum_quantity",
        customerBuysValue: 1,
        customerGets: "percentage_off",
        customerGetsValue: discount.value || 0,
        customerGetsProductType: "specific_products",
        appliesTo: discount.appliesTo as "all_products" | "specific_collections" | "specific_products" || "specific_products",
        eligibility: "all_customers",
        limitTotalUses: !!discount.usageLimit,
        totalUsageLimit: discount.usageLimit || undefined,
        limitOnePerCustomer: false,
        combineWithOtherDiscounts: discount.combinable || false,
        combineWithProductDiscounts: false,
        combineWithOrderDiscounts: false,
        combineWithShippingDiscounts: false,
        selectedProducts: discount.eligibleProductIds || [],
        selectedCollections: discount.eligibleCollectionIds || [],
        selectedCustomerGetsProducts: [],
        selectedCustomers: discount.eligibleCustomerIds || [],
        selectedSegments: [],
        salesChannelAccess: true,
        startsAt: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] + 'T' + new Date(discount.startsAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        endsAt: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] + 'T' + new Date(discount.expiresAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        setEndDate: !!discount.expiresAt,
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
        value: data.value,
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
  const filteredProducts = products.filter((product: any) =>
    product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
    product.sku?.toLowerCase().includes(modalProductSearch.toLowerCase())
  );

  const filteredModalProducts = filteredProducts;

  const filteredCollections = collections.filter((collection: Collection) =>
    collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase())
  );

  const filteredModalCollections = filteredCollections;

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
                          <div className="flex items-center gap-2">
                            <FormControl>
                              <Input
                                placeholder="Enter discount code"
                                {...field}
                                onChange={(e) => {
                                  field.onChange(e);
                                  form.setValue("name", e.target.value);
                                }}
                              />
                            </FormControl>
                            {field.value && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                onClick={() => {
                                  navigator.clipboard.writeText(field.value || "");
                                  toast({
                                    title: "Copied",
                                    description: "Discount code copied to clipboard",
                                  });
                                }}
                              >
                                <Copy className="h-3 w-3" />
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
                              placeholder="Enter discount title"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                form.setValue("name", e.target.value);
                              }}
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
                            {field.value === "minimum_quantity" && (
                              <FormField
                                control={form.control}
                                name="customerBuysValue"
                                render={({ field: valueField }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        {...valueField}
                                        onChange={(e) => valueField.onChange(Number(e.target.value))}
                                        min="1"
                                        placeholder="1"
                                        className="w-24"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            )}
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
                            {field.value === "minimum_amount" && (
                              <div className="flex items-center gap-1">
                                <span className="text-sm">$</span>
                                <FormField
                                  control={form.control}
                                  name="customerBuysValue"
                                  render={({ field: valueField }) => (
                                    <FormItem>
                                      <FormControl>
                                        <Input
                                          type="number"
                                          {...valueField}
                                          onChange={(e) => valueField.onChange(Number(e.target.value))}
                                          min="0"
                                          placeholder="0.00"
                                          className="w-24"
                                        />
                                      </FormControl>
                                    </FormItem>
                                  )}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                              <SelectItem value="specific_products">Any items from</SelectItem>
                              <SelectItem value="specific_collections">Specific collections</SelectItem>
                              <SelectItem value="all_products">All products</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                            onClick={() => {
                              setSelectedModalCollections(form.watch("selectedCollections"));
                              setShowCollectionBrowseDialog(true);
                            }}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedModalCollections(form.watch("selectedCollections"));
                            setShowCollectionBrowseDialog(true);
                          }}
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
                            onClick={() => {
                              setSelectedModalProducts(form.watch("selectedProducts"));
                              setIsProductBrowserOpen(true);
                            }}
                            readOnly
                          />
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedModalProducts(form.watch("selectedProducts"));
                            setIsProductBrowserOpen(true);
                          }}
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
                  {/* Product Type Selection */}
                  <div className="space-y-2">
                    <FormField
                      control={form.control}
                      name="customerGetsProductType"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="specific_products">Specific products</SelectItem>
                                <SelectItem value="specific_collections">Specific collections</SelectItem>
                                <SelectItem value="all_products">All products</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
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
                          onClick={() => {
                            setSelectedCustomerGetsProducts(form.watch("selectedCustomerGetsProducts"));
                            setIsCustomerGetsProductBrowserOpen(true);
                          }}
                          readOnly
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedCustomerGetsProducts(form.watch("selectedCustomerGetsProducts"));
                          setIsCustomerGetsProductBrowserOpen(true);
                        }}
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
                                  onChange={() => field.onChange("percentage_off")}
                                  className="w-4 h-4"
                                />
                                <label htmlFor="percentage_off" className="text-sm font-medium">Percentage</label>
                                {field.value === "percentage_off" && (
                                  <div className="flex items-center gap-2">
                                    <FormField
                                      control={form.control}
                                      name="customerGetsValue"
                                      render={({ field: valueField }) => (
                                        <FormItem>
                                          <FormControl>
                                            <div className="flex items-center">
                                              <Input
                                                type="number"
                                                {...valueField}
                                                onChange={(e) => valueField.onChange(Number(e.target.value))}
                                                min="0"
                                                max="100"
                                                placeholder="0"
                                                className="w-20"
                                              />
                                              <span className="ml-1 text-sm">%</span>
                                            </div>
                                          </FormControl>
                                        </FormItem>
                                      )}
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center space-x-2">
                                <input
                                  type="radio"
                                  id="amount_off"
                                  value="amount_off"
                                  checked={field.value === "amount_off"}
                                  onChange={() => field.onChange("amount_off")}
                                  className="w-4 h-4"
                                />
                                <label htmlFor="amount_off" className="text-sm font-medium">Amount off each</label>
                                {field.value === "amount_off" && (
                                  <div className="flex items-center gap-2">
                                    <FormField
                                      control={form.control}
                                      name="customerGetsValue"
                                      render={({ field: valueField }) => (
                                        <FormItem>
                                          <FormControl>
                                            <div className="flex items-center">
                                              <span className="mr-1 text-sm">$</span>
                                              <Input
                                                type="number"
                                                {...valueField}
                                                onChange={(e) => valueField.onChange(Number(e.target.value))}
                                                min="0"
                                                placeholder="0.00"
                                                className="w-24"
                                              />
                                            </div>
                                          </FormControl>
                                        </FormItem>
                                      )}
                                    />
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
                                <label htmlFor="free" className="text-sm font-medium">Free</label>
                              </div>
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <FormField
                          control={form.control}
                          name="setMaxUsesPerOrder"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal">
                                Set a maximum number of uses per order
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      {form.watch("setMaxUsesPerOrder") && (
                        <FormField
                          control={form.control}
                          name="maxUsesPerOrder"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(Number(e.target.value))}
                                  min="1"
                                  placeholder="1"
                                  className="w-32"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Customer Eligibility Card */}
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
                            <label htmlFor="all_customers" className="text-sm font-medium">All customers</label>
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
                            <label htmlFor="specific_customer_segments" className="text-sm font-medium">Specific customer segments</label>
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
                            <label htmlFor="specific_customers" className="text-sm font-medium">Specific customers</label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Customer Search for specific customers */}
                  {form.watch("eligibility") === "specific_customers" && (
                    <div className="space-y-2">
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
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Maximum Discount Uses Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Maximum discount uses</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="limitTotalUses"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Limit number of times this discount can be used in total
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    {form.watch("limitTotalUses") && (
                      <FormField
                        control={form.control}
                        name="totalUsageLimit"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  field.onChange(value === "" ? undefined : Number(value));
                                }}
                                value={field.value ?? ""}
                                min="1"
                                className="w-32"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="limitOnePerCustomer"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Limit to one use per customer
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Combinations Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Combinations</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithProductDiscounts"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="text-sm font-normal">
                            Product discounts
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <FormField
                      control={form.control}
                      name="combineWithOrderDiscounts"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="text-sm font-normal">
                            Order discounts
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Active Dates Card */}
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
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <FormField
                        control={form.control}
                        name="setEndDate"
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormLabel className="text-sm font-normal">
                              Set end date
                            </FormLabel>
                          </FormItem>
                        )}
                      />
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
                  <CardTitle className="text-lg">Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between items-start">
                      <h3 className="font-medium">{getDiscountTypeTitle()}</h3>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {form.watch("method") === "discount_code" ? 
                        form.watch("code") || "No discount code yet" : 
                        form.watch("title") || "No title yet"}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {form.watch("method") === "discount_code" ? "Code" : "Automatic"}
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Type</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded dark:bg-gray-700 dark:text-gray-200">
                        {getProductTypeCategory()}
                      </span>
                      <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded dark:bg-blue-900 dark:text-blue-200">
                        {getDiscountTypeTitle()}
                      </span>
                    </div>
                  </div>
                  
                  <div>
                    <h4 className="text-sm font-medium">Details</h4>
                    <ul className="text-sm text-gray-600 mt-1 space-y-1">
                      <li>• For Buy X get Y purchases</li>
                      <li>• Can't combine with other discounts</li>
                      <li>• Active from {form.watch("startsAt") ? new Date(form.watch("startsAt") || "").toLocaleDateString() : "start date"}</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <div className="space-y-2">
                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={updateDiscountMutation.isPending}
                >
                  {updateDiscountMutation.isPending ? "Saving..." : "Save discount"}
                </Button>
                <Button 
                  type="button" 
                  variant="outline" 
                  className="w-full"
                  onClick={() => setLocation("/admin/discounts")}
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </form>
      </Form>

      {/* Product Browser Dialog for Customer Buys */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select products for customer buys</DialogTitle>
            <DialogDescription>
              Choose products that customers must purchase to qualify for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search products..."
                className="pl-10"
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
              />
            </div>

            {/* Selection Summary */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedModalProducts.length} product(s) selected for customer buys
              </p>
            </div>

            {/* Products Grid */}
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredProducts.map((product: any) => (
                  <div
                    key={product.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      selectedModalProducts.includes(product.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                    }`}
                    onClick={() => handleToggleModalProduct(product.id)}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center dark:bg-gray-800">
                        <Package className="h-6 w-6 text-gray-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm text-gray-900 dark:text-white truncate">
                          {product.name}
                        </h3>
                        {product.sku && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            SKU: {product.sku}
                          </p>
                        )}
                        {product.price && (
                          <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
                            HK${product.price}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No products found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {modalProductSearch ? `No products match "${modalProductSearch}"` : "No products available"}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-shrink-0">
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

      {/* Product Browser Dialog for Customer Gets */}
      <Dialog open={isCustomerGetsProductBrowserOpen} onOpenChange={setIsCustomerGetsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select products for customer gets</DialogTitle>
            <DialogDescription>
              Choose products that customers will receive as discount rewards
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search products..."
                className="pl-10"
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
              />
            </div>

            {/* Selection Summary */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedCustomerGetsProducts.length} product(s) selected for customer gets
              </p>
            </div>

            {/* Products Grid */}
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {products && Array.isArray(products) && products
                  .filter((product: any) =>
                    product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
                    (product.sku && product.sku.toLowerCase().includes(modalProductSearch.toLowerCase()))
                  )
                  .map((product: any) => (
                    <div
                      key={product.id}
                      className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                        selectedCustomerGetsProducts.includes(product.id)
                          ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                          : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                      }`}
                      onClick={() => {
                        setSelectedCustomerGetsProducts(prev => 
                          prev.includes(product.id)
                            ? prev.filter(id => id !== product.id)
                            : [...prev, product.id]
                        );
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center dark:bg-gray-800">
                          <Package className="h-6 w-6 text-gray-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm text-gray-900 dark:text-white truncate">
                            {product.name}
                          </h3>
                          {product.sku && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              SKU: {product.sku}
                            </p>
                          )}
                          {product.price && (
                            <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
                              HK${product.price}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>

              {products && Array.isArray(products) && products
                .filter((product: any) =>
                  product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
                  (product.sku && product.sku.toLowerCase().includes(modalProductSearch.toLowerCase()))
                )
                .length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Package className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No products found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {modalProductSearch ? `No products match "${modalProductSearch}"` : "No products available"}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-shrink-0">
            <Button
              variant="outline"
              onClick={() => {
                setIsCustomerGetsProductBrowserOpen(false);
                setModalProductSearch("");
              }}
            >
              Cancel
            </Button>
            <Button onClick={() => {
              // Update form with selected products for customer gets
              form.setValue("selectedCustomerGetsProducts", selectedCustomerGetsProducts);
              setIsCustomerGetsProductBrowserOpen(false);
              setModalProductSearch("");
              toast({
                title: "Products selected",
                description: `${selectedCustomerGetsProducts.length} products selected for customer gets.`,
              });
            }}>
              Confirm Selection ({selectedCustomerGetsProducts.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Collections Browser Dialog */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select collections</DialogTitle>
            <DialogDescription>
              Choose collections for the discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search collections..."
                className="pl-10"
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
              />
            </div>

            {/* Selection Summary */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedModalCollections.length} collection(s) selected
              </p>
            </div>

            {/* Collections List */}
            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredModalCollections.map((collection: Collection) => (
                <div
                  key={collection.id}
                  className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                    selectedModalCollections.includes(collection.id)
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                  }`}
                  onClick={() => handleToggleModalCollection(collection.id)}
                >
                  <div className="flex items-center gap-3">
                    <Filter className="h-5 w-5 text-gray-400" />
                    <div>
                      <h3 className="font-medium text-sm">{collection.name}</h3>
                      {collection.description && (
                        <p className="text-xs text-gray-500 mt-1">{collection.description}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {filteredModalCollections.length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Filter className="h-12 w-12 text-gray-400 mb-4" />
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
            <Button onClick={handleConfirmCollectionSelection}>
              Confirm Selection ({selectedModalCollections.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Customer Browse Dialog */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select customers</DialogTitle>
            <DialogDescription>
              Choose specific customers for this discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search customers..."
                className="pl-10"
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
              />
            </div>

            {/* Selection Summary */}
            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {form.watch("selectedCustomers").length} customer(s) selected
              </p>
            </div>

            {/* Customers List */}
            <div className="flex-1 overflow-y-auto space-y-2">
              {customers && Array.isArray(customers) && (customers as any[])
                .filter((customer: any) =>
                  customer.firstName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.lastName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                )
                .map((customer: any) => (
                  <div
                    key={customer.id}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.watch("selectedCustomers").includes(customer.id)
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                    }`}
                    onClick={() => {
                      const currentCustomers = form.watch("selectedCustomers");
                      const newCustomers = currentCustomers.includes(customer.id)
                        ? currentCustomers.filter(id => id !== customer.id)
                        : [...currentCustomers, customer.id];
                      form.setValue("selectedCustomers", newCustomers);
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <Users className="h-5 w-5 text-gray-400" />
                      <div>
                        <h3 className="font-medium text-sm">
                          {customer.firstName} {customer.lastName}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">{customer.email}</p>
                      </div>
                    </div>
                  </div>
                ))}

              {customers && Array.isArray(customers) && (customers as any[])
                .filter((customer: any) =>
                  customer.firstName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.lastName?.toLowerCase().includes(customerSearchTerm.toLowerCase()) ||
                  customer.email?.toLowerCase().includes(customerSearchTerm.toLowerCase())
                )
                .length === 0 && (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <Users className="h-12 w-12 text-gray-400 mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                    No customers found
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400">
                    {customerSearchTerm ? `No customers match "${customerSearchTerm}"` : "No customers available"}
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-shrink-0">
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
              toast({
                title: "Customers selected",
                description: `${form.watch("selectedCustomers").length} customers selected.`,
              });
            }}>
              Confirm Selection ({form.watch("selectedCustomers").length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}