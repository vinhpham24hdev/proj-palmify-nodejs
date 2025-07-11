import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "wouter";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { ProductImageUpload } from "@/components/ProductImageUpload";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@/types";

// Variant option schema
const variantOptionSchema = z.object({
  name: z.string().min(1, { message: "Option name is required" }),
  values: z.array(z.string()).min(1, { message: "At least one option value is required" }),
});

// Variant schema
const variantSchema = z.object({
  id: z.string().optional(),
  options: z.record(z.string()),
  price: z.coerce.number().min(0).optional(),
  comparePrice: z.coerce.number().min(0).nullable().optional(),
  sku: z.string().optional(),
  stockQuantity: z.coerce.number().int().min(0).optional(),
  imageUrl: z.string().nullable().optional(),
});

// Create a product form schema
const productFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  sku: z.string().min(3, { message: "SKU must be at least 3 characters" }),
  description: z.string().nullable().optional(),
  price: z.coerce.number().min(0.01, { message: "Price must be greater than 0" }),
  comparePrice: z.coerce.number().min(0).nullable().optional(),
  costPerItem: z.coerce.number().min(0).nullable().optional(),
  trackQuantity: z.boolean().default(true),
  chargeTax: z.boolean().default(true),
  stockQuantity: z.coerce.number().int().min(0, { message: "Stock quantity must be a positive number" }).optional(),
  continueSelling: z.boolean().default(false),
  hasSku: z.boolean().default(false),
  category: z.string().nullable().optional(),
  subcategory: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  collections: z.string().nullable().optional(),
  tags: z.string().nullable().optional(),
  themeTemplate: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  imageGallery: z.array(z.string()).optional(),
  isPhysicalProduct: z.boolean().default(true),
  weight: z.number().min(0, "Weight must be a positive number").optional(),
  weightUnit: z.string().default("lb"),
  status: z.string().default("active"),
  hasVariants: z.boolean().default(false),
  variantOptions: z.array(variantOptionSchema).optional(),
  variants: z.array(variantSchema).optional(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function CreateProduct() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  // Since this is a create page, existingProduct is always null
  const existingProduct = null;
  const isEditing = false;
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  
  // State for variant management
  const [variantOptions, setVariantOptions] = useState<Array<{ name: string; values: string[] }>>([]);
  const [showVariantForm, setShowVariantForm] = useState(false);
  const [optionName, setOptionName] = useState("");
  const [optionValues, setOptionValues] = useState("");
  const [generatedVariants, setGeneratedVariants] = useState<any[]>([]);
  
  // State for tag management
  const [tagInput, setTagInput] = useState("");
  const [availableTags, setAvailableTags] = useState<string[]>(['sale', 'new', 'featured', 'seasonal', 'limited', 'bestseller']);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  
  // State for vendor management
  const [vendorInput, setVendorInput] = useState("");
  const [availableVendors, setAvailableVendors] = useState<string[]>(['Nike', 'Apple', 'Samsung', 'Adidas', 'Sony', 'LG']);
  const [showVendorSuggestions, setShowVendorSuggestions] = useState(false);

  // State for collection management
  const [collectionInput, setCollectionInput] = useState("");
  const [showCollectionSuggestions, setShowCollectionSuggestions] = useState(false);

  // State for brand management
  const [brandInput, setBrandInput] = useState("");
  const [showBrandSuggestions, setShowBrandSuggestions] = useState(false);

  // Fetch categories for dropdown
  const { data: categories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ['/api/categories'],
  });

  // Fetch collections for dropdown
  const { data: collections = [], isLoading: isLoadingCollections } = useQuery<Array<{id: number, name: string}>>({
    queryKey: ['/api/collections'],
  });

  // Fetch brands for dropdown
  const { data: brands = [], isLoading: isLoadingBrands } = useQuery<Array<{id: number, name: string, isActive: boolean}>>({
    queryKey: ['/api/brands'],
  });

  // Extract active brand names for display
  const activeBrandNames = brands.filter(brand => brand.isActive).map(brand => brand.name);

  // Initialize form with default values for creating
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      price: 0,
      comparePrice: null,
      costPerItem: null,
      trackQuantity: true,
      chargeTax: true,
      stockQuantity: 0,
      continueSelling: false,
      hasSku: false,
      category: "",
      subcategory: "",
      type: "",
      vendor: "",
      brand: "",
      collections: "",
      tags: "",
      themeTemplate: "Default product",
      imageUrl: "",
      imageGallery: [],
      isPhysicalProduct: true,
      weight: null,
      weightUnit: "lb",
      status: "active",
      hasVariants: false,
      variantOptions: [],
      variants: [],
    },
  });

  // Mutation for creating product
  const saveProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("/api/products", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Product created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      setLocation("/admin/products");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create product",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: ProductFormValues) => {
    const formData = {
      ...data,
      imageUrl: uploadedImages[0] || null,
      imageGallery: uploadedImages,
      variantOptions: variantOptions,
      variants: generatedVariants,
    };

    saveProductMutation.mutate(formData);
  };

  // Handle image upload
  const handleImagesChange = (images: string[]) => {
    setUploadedImages(images);
    if (images.length > 0) {
      form.setValue("imageUrl", images[0]);
      form.setValue("imageGallery", images);
    }
  };

  // Generate SKU automatically from product name
  const generateSKU = (name: string) => {
    return name
      .toUpperCase()
      .replace(/[^A-Z0-9\s]/g, '')
      .split(' ')
      .map(word => word.substring(0, 3))
      .join('')
      .substring(0, 10) + '-' + Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  };

  // Watch for product name changes to auto-generate SKU
  const productName = form.watch("name");
  useEffect(() => {
    if (productName && !form.getValues("sku")) {
      form.setValue("sku", generateSKU(productName));
    }
  }, [productName, form]);

  return (
    <div className="p-6">
      <div className="mb-4">
        <div className="flex items-center text-sm mb-4">
          <Link href="/admin/products" className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
            Products
          </Link>
          <svg className="h-4 w-4 mx-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
          <span>Add product</span>
        </div>
      </div>
      
      <div className="border-b pb-3 flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h1 className="text-2xl font-semibold">Add product</h1>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline"
            onClick={() => setLocation('/admin/products')}
          >
            Cancel
          </Button>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={saveProductMutation.isPending}
          >
            {saveProductMutation.isPending ? 'Creating...' : 'Save product'}
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content Column */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <Label htmlFor="name">Title</Label>
                    <Input
                      id="name"
                      {...form.register("name")}
                      placeholder="Short sleeve t-shirt"
                      className="mt-1"
                    />
                    {form.formState.errors.name && (
                      <p className="text-red-500 text-sm mt-1">{form.formState.errors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="description">Description</Label>
                    <div className="mt-1">
                      <RichTextEditor
                        value={form.watch("description") || ""}
                        onChange={(content) => {
                          form.setValue("description", content);
                        }}
                        placeholder="Enter product description..."
                      />
                    </div>
                  </div>
                  
                  <ProductImageUpload
                    currentImages={uploadedImages}
                    onImagesChange={handleImagesChange}
                    disabled={saveProductMutation.isPending}
                    maxImages={10}
                  />
                  
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select 
                      onValueChange={(value) => form.setValue("category", value)}
                      value={form.watch("category") || ""}
                      disabled={isLoadingCategories}
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue placeholder={isLoadingCategories ? "Loading categories..." : "Choose a product category"} />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.length === 0 && !isLoadingCategories ? (
                          <SelectItem value="">No categories available</SelectItem>
                        ) : (
                          categories.map((category: any) => (
                            <SelectItem key={category.id} value={category.name}>
                              {category.name}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Pricing */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Pricing</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price">Price</Label>
                      <Input
                        id="price"
                        type="number"
                        step="0.01"
                        {...form.register("price", { valueAsNumber: true })}
                        placeholder="0.00"
                        className="mt-1"
                      />
                      {form.formState.errors.price && (
                        <p className="text-red-500 text-sm mt-1">{form.formState.errors.price.message}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="comparePrice">Compare-at price</Label>
                      <Input
                        id="comparePrice"
                        type="number"
                        step="0.01"
                        {...form.register("comparePrice", { valueAsNumber: true })}
                        placeholder="0.00"
                        className="mt-1"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="costPerItem">Cost per item</Label>
                    <Input
                      id="costPerItem"
                      type="number"
                      step="0.01"
                      {...form.register("costPerItem", { valueAsNumber: true })}
                      placeholder="0.00"
                      className="mt-1"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="chargeTax"
                      checked={form.watch("chargeTax")}
                      onCheckedChange={(checked) => form.setValue("chargeTax", !!checked)}
                    />
                    <Label htmlFor="chargeTax">Charge tax on this product</Label>
                  </div>
                </CardContent>
              </Card>

              {/* Inventory */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Inventory</h3>
                  
                  <div>
                    <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                    <Input
                      id="sku"
                      {...form.register("sku")}
                      placeholder="Auto-generated from product name"
                      className="mt-1"
                    />
                    {form.formState.errors.sku && (
                      <p className="text-red-500 text-sm mt-1">{form.formState.errors.sku.message}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="trackQuantity"
                      checked={form.watch("trackQuantity")}
                      onCheckedChange={(checked) => form.setValue("trackQuantity", !!checked)}
                    />
                    <Label htmlFor="trackQuantity">Track quantity</Label>
                  </div>

                  {form.watch("trackQuantity") && (
                    <div>
                      <Label htmlFor="stockQuantity">Quantity</Label>
                      <Input
                        id="stockQuantity"
                        type="number"
                        {...form.register("stockQuantity", { valueAsNumber: true })}
                        placeholder="0"
                        className="mt-1"
                      />
                    </div>
                  )}

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="continueSelling"
                      checked={form.watch("continueSelling")}
                      onCheckedChange={(checked) => form.setValue("continueSelling", !!checked)}
                    />
                    <Label htmlFor="continueSelling">Continue selling when out of stock</Label>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Product Status */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-medium mb-4">Product status</h3>
                  <Select 
                    onValueChange={(value) => form.setValue("status", value)}
                    value={form.watch("status")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </CardContent>
              </Card>

              {/* Product Organization */}
              <Card>
                <CardContent className="p-6 space-y-4">
                  <h3 className="text-lg font-medium">Product organization</h3>
                  
                  <div>
                    <Label htmlFor="type">Product type</Label>
                    <Input
                      id="type"
                      {...form.register("type")}
                      placeholder="e.g., T-Shirt"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <Input
                      id="vendor"
                      {...form.register("vendor")}
                      placeholder="e.g., Nike"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="brand">Brand</Label>
                    <Input
                      id="brand"
                      {...form.register("brand")}
                      placeholder="e.g., Nike"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="collections">Collections</Label>
                    <Input
                      id="collections"
                      {...form.register("collections")}
                      placeholder="e.g., Summer,Featured"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="tags">Tags</Label>
                    <Input
                      id="tags"
                      {...form.register("tags")}
                      placeholder="e.g., sale,new,featured"
                      className="mt-1"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}