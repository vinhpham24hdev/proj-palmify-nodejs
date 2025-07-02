import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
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

export default function BuyXGetYPage() {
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

  // Create discount mutation
  const createDiscountMutation = useMutation({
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

      return apiRequest("/api/discounts", "POST", discountData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Buy X get Y discount created successfully",
      });
      setLocation("/admin/discounts");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create discount",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BuyXGetYForm) => {
    createDiscountMutation.mutate(data);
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
        <h1 className="text-2xl font-bold">Create Buy X get Y discount</h1>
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

                      {form.watch("selectedCustomers").length > 0 && (
                        <div className="text-sm text-gray-600">
                          {form.watch("selectedCustomers").length} customer(s) selected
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
                        checked={form.watch("limitTotalUses")}
                        onCheckedChange={(checked) => {
                          form.setValue("limitTotalUses", !!checked);
                          if (!checked) {
                            form.setValue("totalUsageLimit", undefined);
                          }
                        }}
                      />
                      <label className="text-sm font-medium">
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
                      checked={form.watch("limitOnePerCustomer")}
                      onCheckedChange={(checked) => form.setValue("limitOnePerCustomer", !!checked)}
                    />
                    <label className="text-sm font-medium">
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
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithProductDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithProductDiscounts", !!checked)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <label className="text-sm font-medium block">
                          Product discounts
                        </label>
                        {form.watch("combineWithProductDiscounts") && (
                          <p className="text-xs text-gray-500 mt-1">
                            Each eligible item in the cart may receive up to one product discount
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithOrderDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithOrderDiscounts", !!checked)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <label className="text-sm font-medium block">
                          Order discounts
                        </label>
                        {form.watch("combineWithOrderDiscounts") && (
                          <p className="text-xs text-gray-500 mt-1">
                            All eligible order discounts will apply in addition to eligible product discounts
                          </p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-start space-x-2">
                      <Checkbox
                        checked={form.watch("combineWithShippingDiscounts")}
                        onCheckedChange={(checked) => form.setValue("combineWithShippingDiscounts", !!checked)}
                        className="mt-0.5"
                      />
                      <div className="flex-1">
                        <label className="text-sm font-medium block">
                          Shipping discounts
                        </label>
                        {form.watch("combineWithShippingDiscounts") && (
                          <p className="text-xs text-gray-500 mt-1">
                            The largest eligible shipping discount will apply in addition to eligible product discounts
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-md border">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      This discount won't combine with any other discount at checkout
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Active dates Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active dates</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="startsAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start date</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              {...field}
                              value={field.value ? field.value.split('T')[0] : ''}
                              onChange={(e) => {
                                const date = e.target.value;
                                const currentTime = field.value ? field.value.split('T')[1] || '00:00' : '00:00';
                                field.onChange(date ? `${date}T${currentTime}` : '');
                              }}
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
                          <FormLabel>Start time (CDT)</FormLabel>
                          <FormControl>
                            <Input
                              type="time"
                              value={field.value ? field.value.split('T')[1] || '' : ''}
                              onChange={(e) => {
                                const time = e.target.value;
                                const currentDate = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                field.onChange(time ? `${currentDate}T${time}` : '');
                              }}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {/* Set end date checkbox */}
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={form.watch("setEndDate")}
                      onCheckedChange={(checked) => {
                        form.setValue("setEndDate", !!checked);
                        if (!checked) {
                          form.setValue("endsAt", "");
                        }
                      }}
                    />
                    <label className="text-sm font-medium">
                      Set end date
                    </label>
                  </div>
                  
                  {/* End date fields - only show when checkbox is checked */}
                  {form.watch("setEndDate") && (
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="endsAt"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End date</FormLabel>
                            <FormControl>
                              <Input
                                type="date"
                                {...field}
                                value={field.value ? field.value.split('T')[0] : ''}
                                onChange={(e) => {
                                  const date = e.target.value;
                                  const currentTime = field.value ? field.value.split('T')[1] || '00:00' : '00:00';
                                  field.onChange(date ? `${date}T${currentTime}` : '');
                                }}
                              />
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
                            <FormLabel>End time (CDT)</FormLabel>
                            <FormControl>
                              <Input
                                type="time"
                                value={field.value ? field.value.split('T')[1] || '' : ''}
                                onChange={(e) => {
                                  const time = e.target.value;
                                  const currentDate = field.value ? field.value.split('T')[0] : new Date().toISOString().split('T')[0];
                                  field.onChange(time ? `${currentDate}T${time}` : '');
                                }}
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
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="text-lg font-medium">
                        {form.watch("method") === "discount_code" && form.watch("code") 
                          ? form.watch("code")
                          : form.watch("method") === "automatic_discount" && form.watch("title")
                          ? form.watch("title") 
                          : form.watch("method") === "discount_code" 
                          ? "No discount code yet"
                          : "No title yet"
                        }
                      </h3>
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

          {/* Action Buttons */}
          <div className="flex items-center justify-between pt-6 border-t">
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
            >
              {createDiscountMutation.isPending ? "Creating..." : "Save discount"}
            </Button>
          </div>
        </form>
      </Form>
      {/* Product Browser Modal - Same as amount-off-products */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Products</DialogTitle>
            <DialogDescription>
              Choose products to apply this discount to. You can search and filter products below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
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

            {selectedModalProducts.length > 0 && (
              <div className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md my-3">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {selectedModalProducts.length} product(s) selected
                </p>
              </div>
            )}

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
                        onChange={() => {}}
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
      {/* Customer Browse Dialog - Same as amount-off-products */}
      <Dialog open={showCustomerBrowseDialog} onOpenChange={setShowCustomerBrowseDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Customers</DialogTitle>
            <DialogDescription>
              Choose customers to apply this discount to. You can search and filter customers below.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col">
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

            {form.watch("selectedCustomers").length > 0 && (
              <div className="py-3 px-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md my-3">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {form.watch("selectedCustomers").length} customer(s) selected
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 gap-2 p-2">
                {customers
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
                          onChange={() => {}}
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
                  })}
              </div>

              {customers.filter((customer: any) =>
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
      {/* Collections Browse Dialog - Same as amount-off-products */}
      <Dialog open={showCollectionBrowseDialog} onOpenChange={setShowCollectionBrowseDialog}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Collections</DialogTitle>
            <DialogDescription>
              Search and select collections to apply this discount to
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search collections..."
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {selectedModalCollections.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                  {selectedModalCollections.length} collection(s) selected
                </p>
              </div>
            )}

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
                        onChange={() => {}}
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

      {/* Customer Gets Product Browse Dialog */}
      <Dialog open={isCustomerGetsProductBrowserOpen} onOpenChange={setIsCustomerGetsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Browse Products</DialogTitle>
            <DialogDescription>
              Select products that customers get in this buy X get Y discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search products..."
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {selectedCustomerGetsProducts.length > 0 && (
              <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                  {selectedCustomerGetsProducts.length} product(s) selected
                </p>
              </div>
            )}

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {products && Array.isArray(products) && products
                  .filter((product: any) =>
                    product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
                    (product.sku && product.sku.toLowerCase().includes(modalProductSearch.toLowerCase()))
                  )
                  .map((product: any) => {
                    const isSelected = selectedCustomerGetsProducts.includes(product.id);
                    return (
                      <div
                        key={product.id}
                        className={`flex items-start p-3 border rounded-lg cursor-pointer transition-colors ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                        onClick={() => {
                          setSelectedCustomerGetsProducts(prev => 
                            isSelected 
                              ? prev.filter(id => id !== product.id)
                              : [...prev, product.id]
                          );
                        }}
                      >
                        <Checkbox
                          checked={isSelected}
                          onChange={() => {}}
                          className="mr-3 mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm truncate">{product.name}</h3>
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
                    );
                  })}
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
    </div>
  );
}