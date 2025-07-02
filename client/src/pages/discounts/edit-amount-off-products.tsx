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
import { ArrowLeft, Search, X, Package, Filter, Users, Copy } from "lucide-react";
import { z } from "zod";

// Schema for Amount off products discount
const amountOffProductsSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed_amount"]).default("percentage"),
  value: z.number().min(0),
  method: z.enum(["discount_code", "automatic_discount"]).default("discount_code"),
  appliesTo: z.enum(["all_products", "specific_collections", "specific_products"]).default("all_products"),
  eligibility: z.enum(["all_customers", "specific_customer_segments", "specific_customers"]).default("all_customers"),
  minimumRequirement: z.enum(["none", "minimum_purchase_amount", "minimum_quantity_items"]).default("none"),
  minimumAmount: z.number().optional(),
  minimumQuantity: z.number().optional(),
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
  selectedCustomers: z.array(z.number()).default([]),
  salesChannelAccess: z.boolean().default(true),
});

type AmountOffProductsForm = z.infer<typeof amountOffProductsSchema>;

export default function EditAmountOffProductsPage() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Browser states
  const [isProductBrowserOpen, setIsProductBrowserOpen] = useState(false);
  const [showCustomerBrowseDialog, setShowCustomerBrowseDialog] = useState(false);
  const [showCollectionBrowseDialog, setShowCollectionBrowseDialog] = useState(false);
  
  // Search states
  const [modalProductSearch, setModalProductSearch] = useState("");
  const [modalCollectionSearch, setModalCollectionSearch] = useState("");
  const [customerSearchTerm, setCustomerSearchTerm] = useState("");
  
  // Selection states
  const [selectedModalProducts, setSelectedModalProducts] = useState<number[]>([]);
  const [selectedModalCollections, setSelectedModalCollections] = useState<number[]>([]);

  // Fetch existing discount data
  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
    enabled: !!id,
  });

  // Form setup
  const form = useForm<AmountOffProductsForm>({
    resolver: zodResolver(amountOffProductsSchema),
    defaultValues: {
      method: "discount_code",
      type: "percentage",
      value: 0,
      appliesTo: "all_products",
      eligibility: "all_customers",
      minimumRequirement: "none",
      limitTotalUses: false,
      limitOnePerCustomer: false,
      combineWithOtherDiscounts: false,
      combineWithProductDiscounts: false,
      combineWithOrderDiscounts: false,
      combineWithShippingDiscounts: false,
      selectedProducts: [],
      selectedCollections: [],
      selectedCustomers: [],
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
      form.reset({
        code: discount.code || "",
        name: discount.name || "",
        title: discount.name || "",
        description: discount.description || "",
        type: discount.type as "percentage" | "fixed_amount",
        value: discount.value || 0,
        method: "discount_code",
        appliesTo: discount.appliesTo as "all_products" | "specific_collections" | "specific_products" || "all_products",
        eligibility: "all_customers",
        minimumRequirement: discount.minimumOrderAmount ? "minimum_purchase_amount" : "none",
        minimumAmount: discount.minimumOrderAmount || undefined,
        limitTotalUses: !!discount.usageLimit,
        totalUsageLimit: discount.usageLimit || undefined,
        limitOnePerCustomer: false,
        combineWithOtherDiscounts: discount.combinable || false,
        combineWithProductDiscounts: false,
        combineWithOrderDiscounts: false,
        combineWithShippingDiscounts: false,
        selectedProducts: discount.eligibleProductIds || [],
        selectedCollections: discount.eligibleCollectionIds || [],
        selectedCustomers: discount.eligibleCustomerIds || [],
        salesChannelAccess: true,
        startsAt: discount.startsAt ? new Date(discount.startsAt).toISOString().split('T')[0] + 'T' + new Date(discount.startsAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        endsAt: discount.expiresAt ? new Date(discount.expiresAt).toISOString().split('T')[0] + 'T' + new Date(discount.expiresAt).toTimeString().split(' ')[0].substring(0, 5) : undefined,
        setEndDate: !!discount.expiresAt,
      });
    }
  }, [discount, form]);

  // Update discount mutation
  const updateDiscountMutation = useMutation({
    mutationFn: async (data: AmountOffProductsForm) => {
      const mapCustomerEligibility = (eligibility: string) => {
        switch (eligibility) {
          case "all_customers": return "all";
          case "specific_customers": return "specific_customers";
          case "specific_customer_segments": return "customer_groups";
          default: return "all";
        }
      };

      const mapAppliesTo = (appliesTo: string) => {
        switch (appliesTo) {
          case "all_products": return "specific_products";
          case "specific_products": return "specific_products";
          case "specific_collections": return "specific_collections";
          default: return "specific_products";
        }
      };

      const discountData: InsertDiscount = {
        code: data.method === "discount_code" ? data.code : undefined,
        name: data.method === "discount_code" ? data.code : data.title,
        title: data.title,
        description: data.description,
        category: "amount_off_products",
        type: data.type,
        value: data.value,
        appliesTo: mapAppliesTo(data.appliesTo),
        customerEligibility: mapCustomerEligibility(data.eligibility),
        eligibleProductIds: data.selectedProducts.length > 0 ? data.selectedProducts : null,
        eligibleCollectionIds: data.selectedCollections.length > 0 ? data.selectedCollections : null,
        eligibleCustomerIds: data.selectedCustomers.length > 0 ? data.selectedCustomers : null,
        minimumOrderAmount: data.minimumRequirement === "minimum_purchase_amount" ? data.minimumAmount : null,
        usageLimit: data.limitTotalUses ? data.totalUsageLimit : null,
        combinable: data.combineWithOtherDiscounts,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        expiresAt: data.setEndDate && data.endsAt ? new Date(data.endsAt) : null,
        isActive: true,
      };

      return apiRequest(`/api/discounts/${id}`, "PUT", discountData);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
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

  const onSubmit = (data: AmountOffProductsForm) => {
    updateDiscountMutation.mutate(data);
  };

  const getDiscountTypeTitle = () => {
    return "Amount off products";
  };

  const getProductTypeCategory = () => {
    return "Product Discount";
  };

  const filteredProducts = products && Array.isArray(products) ? 
    (products as any[]).filter((product: any) =>
      product.name.toLowerCase().includes(modalProductSearch.toLowerCase()) ||
      (product.sku && product.sku.toLowerCase().includes(modalProductSearch.toLowerCase()))
    ) : [];

  const filteredCollections = collections && Array.isArray(collections) ? 
    (collections as any[]).filter((collection: Collection) =>
      collection.name.toLowerCase().includes(modalCollectionSearch.toLowerCase())
    ) : [];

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
        <h1 className="text-2xl font-bold">Edit amount off products discount</h1>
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
                        <label htmlFor="discount_code" className="text-sm">Discount code</label>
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
                        <label htmlFor="automatic_discount" className="text-sm">Automatic discount</label>
                      </div>
                    </div>
                  </div>

                  {/* Discount Code/Title Field */}
                  {form.watch("method") === "discount_code" ? (
                    <FormField
                      control={form.control}
                      name="code"
                      render={({ field }) => (
                        <FormItem>
                          <div className="flex items-center gap-2">
                            <FormLabel>Discount code</FormLabel>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                          </div>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount code" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ) : (
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter discount title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </CardContent>
              </Card>

              {/* Discount Value Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Discount value</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="type"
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
                    
                    <FormField
                      control={form.control}
                      name="value"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <div className="relative">
                              {form.watch("type") === "percentage" && (
                                <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">%</span>
                              )}
                              {form.watch("type") === "fixed_amount" && (
                                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-sm text-gray-500">$</span>
                              )}
                              <Input
                                type="number"
                                {...field}
                                onChange={(e) => field.onChange(Number(e.target.value))}
                                min="0"
                                max={form.watch("type") === "percentage" ? "100" : undefined}
                                placeholder="0"
                                className={form.watch("type") === "fixed_amount" ? "pl-8" : "pr-8"}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Applies To Card */}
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
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="all_products"
                              value="all_products"
                              checked={field.value === "all_products"}
                              onChange={() => field.onChange("all_products")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="all_products" className="text-sm">All products</label>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_collections"
                              value="specific_collections"
                              checked={field.value === "specific_collections"}
                              onChange={() => field.onChange("specific_collections")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_collections" className="text-sm">Specific collections</label>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="specific_products"
                              value="specific_products"
                              checked={field.value === "specific_products"}
                              onChange={() => field.onChange("specific_products")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="specific_products" className="text-sm">Specific products</label>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Collections selection */}
                  {form.watch("appliesTo") === "specific_collections" && (
                    <div className="space-y-2">
                      <span className="text-sm font-medium">Collections</span>
                      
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
                            <label htmlFor="all_customers" className="text-sm">All customers</label>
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
                            <label htmlFor="specific_customer_segments" className="text-sm">Specific customer segments</label>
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
                            <label htmlFor="specific_customers" className="text-sm">Specific customers</label>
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

              {/* Minimum Purchase Requirements Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Minimum purchase requirements</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="minimumRequirement"
                    render={({ field }) => (
                      <FormItem>
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="none"
                              value="none"
                              checked={field.value === "none"}
                              onChange={() => field.onChange("none")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="none" className="text-sm">No minimum requirements</label>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <input
                              type="radio"
                              id="minimum_purchase_amount"
                              value="minimum_purchase_amount"
                              checked={field.value === "minimum_purchase_amount"}
                              onChange={() => field.onChange("minimum_purchase_amount")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_purchase_amount" className="text-sm">Minimum purchase amount ($)</label>
                            {field.value === "minimum_purchase_amount" && (
                              <FormField
                                control={form.control}
                                name="minimumAmount"
                                render={({ field: amountField }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        {...amountField}
                                        onChange={(e) => amountField.onChange(Number(e.target.value))}
                                        min="0"
                                        placeholder="0.00"
                                        className="w-32"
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
                              id="minimum_quantity_items"
                              value="minimum_quantity_items"
                              checked={field.value === "minimum_quantity_items"}
                              onChange={() => field.onChange("minimum_quantity_items")}
                              className="w-4 h-4"
                            />
                            <label htmlFor="minimum_quantity_items" className="text-sm">Minimum quantity of items</label>
                            {field.value === "minimum_quantity_items" && (
                              <FormField
                                control={form.control}
                                name="minimumQuantity"
                                render={({ field: quantityField }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input
                                        type="number"
                                        {...quantityField}
                                        onChange={(e) => quantityField.onChange(Number(e.target.value))}
                                        min="1"
                                        placeholder="1"
                                        className="w-32"
                                      />
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            )}
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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

      {/* Product Browser Dialog */}
      <Dialog open={isProductBrowserOpen} onOpenChange={setIsProductBrowserOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Select products</DialogTitle>
            <DialogDescription>
              Choose products for the discount
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col min-h-0">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search products..."
                className="pl-10"
                value={modalProductSearch}
                onChange={(e) => setModalProductSearch(e.target.value)}
              />
            </div>

            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedModalProducts.length} product(s) selected
              </p>
            </div>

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
                    onClick={() => {
                      setSelectedModalProducts(prev => 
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
            <Button onClick={() => {
              form.setValue("selectedProducts", selectedModalProducts);
              setIsProductBrowserOpen(false);
              setModalProductSearch("");
              toast({
                title: "Products selected",
                description: `${selectedModalProducts.length} products selected.`,
              });
            }}>
              Confirm Selection ({selectedModalProducts.length})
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
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search collections..."
                className="pl-10"
                value={modalCollectionSearch}
                onChange={(e) => setModalCollectionSearch(e.target.value)}
              />
            </div>

            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {selectedModalCollections.length} collection(s) selected
              </p>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2">
              {filteredCollections.map((collection: Collection) => (
                <div
                  key={collection.id}
                  className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                    selectedModalCollections.includes(collection.id)
                      ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                      : "border-gray-200 hover:border-gray-300 dark:border-gray-700"
                  }`}
                  onClick={() => {
                    setSelectedModalCollections(prev => 
                      prev.includes(collection.id)
                        ? prev.filter(id => id !== collection.id)
                        : [...prev, collection.id]
                    );
                  }}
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

              {filteredCollections.length === 0 && (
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
            <Button onClick={() => {
              form.setValue("selectedCollections", selectedModalCollections);
              setShowCollectionBrowseDialog(false);
              setModalCollectionSearch("");
              toast({
                title: "Collections selected",
                description: `${selectedModalCollections.length} collections selected.`,
              });
            }}>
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
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search customers..."
                className="pl-10"
                value={customerSearchTerm}
                onChange={(e) => setCustomerSearchTerm(e.target.value)}
              />
            </div>

            <div className="mb-4 p-3 bg-gray-50 rounded-lg dark:bg-gray-800">
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {form.watch("selectedCustomers").length} customer(s) selected
              </p>
            </div>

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