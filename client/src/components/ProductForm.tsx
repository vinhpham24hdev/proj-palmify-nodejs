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

interface ProductFormProps {
  mode: 'create' | 'edit';
  productId?: string;
  onCancel?: () => void;
}

export function ProductForm({ mode, productId, onCancel }: ProductFormProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const isEditing = mode === 'edit';
  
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

  // Fetch existing product data when editing
  const { data: existingProduct, isLoading: isLoadingProduct, error } = useQuery({
    queryKey: [`/api/products/${productId}`],
    enabled: isEditing && Boolean(productId),
  });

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

  // Extract collection names for display
  const collectionNames = collections.map(collection => collection.name);

  // Initialize form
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
      weight: 0,
      weightUnit: "lb",
      status: "active",
      hasVariants: false,
      variantOptions: [],
      variants: [],
    },
  });

  // Effect to populate form when editing existing product
  useEffect(() => {
    if (existingProduct && isEditing) {
      const product = existingProduct as any;
      console.log('Loading existing product:', product);
      console.log('Product subcategory:', product.subcategory);
      form.reset({
        name: product.name || "",
        sku: product.sku || "",
        description: product.description || "",
        price: product.price || 0,
        comparePrice: product.comparePrice || null,
        costPerItem: product.costPerItem || null,
        trackQuantity: product.trackQuantity ?? true,
        chargeTax: product.chargeTax ?? true,
        stockQuantity: product.stockQuantity || 0,
        continueSelling: product.continueSelling ?? false,
        hasSku: Boolean(product.sku),
        category: product.category || "",
        subcategory: product.subcategory || "",
        type: product.type || "",
        vendor: product.vendor || "",
        brand: product.brand || "",
        collections: product.collections || "",
        tags: product.tags || "",
        themeTemplate: product.themeTemplate || "Default product",
        imageUrl: product.imageUrl || "",
        imageGallery: product.imageGallery || [],
        status: product.status || "active",
        hasVariants: product.hasVariants ?? false,
        variantOptions: product.variantOptions || [],
        variants: product.variants || [],
      });
      
      // Set uploaded images if they exist
      if (product.imageGallery && product.imageGallery.length > 0) {
        setUploadedImages(product.imageGallery);
      }
      
      // Set variant options and generated variants if they exist
      if (product.variantOptions && product.variantOptions.length > 0) {
        setVariantOptions(product.variantOptions);
      }
      
      if (product.variants && product.variants.length > 0) {
        setGeneratedVariants(product.variants);
      }
    }
  }, [existingProduct, isEditing, form]);

  // Generate SKU function
  const generateSKU = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SKU-${result}`;
  };

  // Handle image changes
  const handleImagesChange = (images: string[]) => {
    setUploadedImages(images);
    form.setValue('imageGallery', images);
    if (images.length > 0) {
      form.setValue('imageUrl', images[0]);
    }
  };

  // Helper function to get subcategories for a given category
  const getSubcategoriesForCategory = (categoryName: string): string[] => {
    if (!categories || categories.length === 0) return [];
    
    const category = categories.find((cat: any) => cat.name === categoryName);
    if (!category || !category.subcategories) return [];
    
    return category.subcategories.map((sub: any) => sub.name);
  };

  // Set variant image
  const setVariantImage = (variantIndex: number, imageUrl: string | null) => {
    const updatedVariants = [...generatedVariants];
    updatedVariants[variantIndex].imageUrl = imageUrl;
    setGeneratedVariants(updatedVariants);
    form.setValue('variants', updatedVariants);
  };

  // State for image selector modal
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [currentVariantIndex, setCurrentVariantIndex] = useState<number | null>(null);
  
  // State for delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [variantToDelete, setVariantToDelete] = useState<number | null>(null);

  // Open image selector for variant
  const openImageSelector = (variantIndex: number) => {
    // If we have uploaded images, show a selection dialog
    if (uploadedImages.length > 0) {
      // Open the image selector dialog
      setCurrentVariantIndex(variantIndex);
      setShowImageSelector(true);
    } else {
      // Prompt to upload an image first through the ProductImageUpload component
      alert('Please upload product images first using the Media section above.');
    }
  };

  // Add a new variant option (e.g., Size, Color)
  const addVariantOption = () => {
    if (!optionName || !optionValues) return;
    
    const values = optionValues.split(',').map(val => val.trim()).filter(val => val);
    
    if (values.length === 0) return;
    
    const newOption = {
      name: optionName,
      values
    };
    
    const updatedOptions = [...variantOptions, newOption];
    setVariantOptions(updatedOptions);
    form.setValue('variantOptions', updatedOptions);
    
    // Clear the form fields
    setOptionName('');
    setOptionValues('');
    
    // Generate variants if we have at least one option
    if (updatedOptions.length > 0) {
      generateVariants(updatedOptions);
    }
  };

  // Remove a variant option
  const removeVariantOption = (index: number) => {
    const updatedOptions = [...variantOptions];
    updatedOptions.splice(index, 1);
    setVariantOptions(updatedOptions);
    form.setValue('variantOptions', updatedOptions);
    
    // Update generated variants
    if (updatedOptions.length > 0) {
      generateVariants(updatedOptions);
    } else {
      setGeneratedVariants([]);
      form.setValue('variants', []);
    }
  };
  
  // Initiate delete variant process
  const confirmDeleteVariant = (index: number) => {
    setVariantToDelete(index);
    setShowDeleteConfirm(true);
  };
  
  // Delete a specific variant
  const deleteVariant = () => {
    if (variantToDelete === null) return;
    
    const updatedVariants = [...generatedVariants];
    updatedVariants.splice(variantToDelete, 1);
    setGeneratedVariants(updatedVariants);
    form.setValue('variants', updatedVariants);
    
    // Close the confirmation dialog
    setShowDeleteConfirm(false);
    setVariantToDelete(null);
  };

  // Generate all possible variant combinations
  const generateVariants = (options: Array<{ name: string; values: string[] }>) => {
    // Helper function to generate all combinations
    const generateCombinations = (optionIndex: number, currentCombination: Record<string, string> = {}) => {
      if (optionIndex >= options.length) {
        // Base case: we've processed all options
        return [currentCombination];
      }

      const currentOption = options[optionIndex];
      const combinations: Record<string, string>[] = [];

      currentOption.values.forEach(value => {
        const newCombination = { ...currentCombination, [currentOption.name]: value };
        const nextCombinations = generateCombinations(optionIndex + 1, newCombination);
        combinations.push(...nextCombinations);
      });

      return combinations;
    };

    const variantCombinations = generateCombinations(0);
    
    // Create variant objects from combinations, preserving existing data if possible
    const newVariants = variantCombinations.map(combination => {
      // Create a key for this combination
      const variantKey = Object.entries(combination)
        .map(([name, value]) => `${name}:${value}`)
        .join('|');
      
      // Check if we already have this variant
      const existingVariant = generatedVariants.find(v => {
        const existingKey = Object.entries(v.options)
          .map(([name, value]) => `${name}:${value}`)
          .join('|');
        return existingKey === variantKey;
      });
      
      // Return existing variant or create a new one
      if (existingVariant) {
        return existingVariant;
      } else {
        return {
          id: Math.random().toString(36).substr(2, 9),
          options: combination,
          price: form.getValues().price,
          comparePrice: form.getValues().comparePrice,
          sku: '',
          stockQuantity: 0,
          imageUrl: null
        };
      }
    });
    
    setGeneratedVariants(newVariants);
    form.setValue('variants', newVariants);
  };
  
  // Product save mutation
  const saveProductMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEditing && productId) {
        return apiRequest(`/api/products/${productId}`, "PATCH", data);
      } else {
        return apiRequest("/api/products", "POST", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      
      toast({
        title: isEditing ? "Product updated" : "Product added",
        description: isEditing 
          ? "The product has been updated successfully" 
          : "The product has been added successfully",
      });
      
      if (!isEditing) {
        // Reset form and related states only when adding new product
        form.reset();
        setUploadedImages([]);
      } else {
        // Navigate back to product listing when editing
        setLocation("/admin/products");
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to ${isEditing ? 'update' : 'add'} product: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Handle form submission
  function onSubmit(data: ProductFormValues) {
    // Map form data to API format including compressed images
    const productData = {
      name: data.name,
      sku: data.sku,
      description: data.description || null,
      price: data.price,
      comparePrice: data.comparePrice || null,
      costPerItem: data.costPerItem || null,
      stockQuantity: data.stockQuantity || 0,
      trackQuantity: data.trackQuantity || false,
      chargeTax: data.chargeTax || false,
      continueSelling: data.continueSelling || false,
      category: data.category || null,
      subcategory: data.subcategory || null,
      type: data.type || null,
      vendor: data.vendor || null,
      collections: data.collections || null,
      tags: data.tags || null,
      imageUrl: uploadedImages.length > 0 ? uploadedImages[0] : null,
      imageGallery: uploadedImages,
      variants: generatedVariants,
      isActive: data.status === "active"
    };
    
    console.log('Submitting product with', uploadedImages.length, 'compressed images');
    saveProductMutation.mutate(productData as any);
  }

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      setLocation('/admin/products');
    }
  };

  // Show loading state when fetching existing product
  if (isEditing && isLoadingProduct) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading product...</p>
        </div>
      </div>
    );
  }
  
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
          <span>{isEditing ? 'Edit product' : 'Add product'}</span>
        </div>
      </div>
      
      <div className="border-b pb-3 flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h1 className="text-lg font-medium">{isEditing ? 'Edit product' : 'Add product'}</h1>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline"
            onClick={handleCancel}
          >
            Cancel
          </Button>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={saveProductMutation.isPending}
            className="min-w-[120px]"
          >
            {saveProductMutation.isPending ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></div>
                <span>Saving...</span>
              </div>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </div>

      {/* Delete confirmation dialog */}
      {showDeleteConfirm && variantToDelete !== null && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-md overflow-hidden flex flex-col">
            <div className="p-4 border-b">
              <h3 className="font-medium">Confirm Deletion</h3>
            </div>
            <div className="p-6">
              <p className="mb-4">Are you sure you want to delete this variant? This action cannot be undone.</p>
              {variantToDelete !== null && generatedVariants[variantToDelete] && (
                <div className="bg-gray-50 dark:bg-gray-900 p-3 rounded-md mb-4 text-sm">
                  {Object.entries(generatedVariants[variantToDelete].options).map(([name, value]) => (
                    <div key={name}>
                      <span className="font-medium">{name}:</span> {value}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t flex justify-end space-x-2">
              <Button 
                variant="outline"
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setVariantToDelete(null);
                }}
              >
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={deleteVariant}
              >
                Delete Variant
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Image selector dialog */}
      {showImageSelector && currentVariantIndex !== null && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-medium">Select Image for Variant</h3>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => setShowImageSelector(false)}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Button>
            </div>
            <div className="p-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {uploadedImages.map((image, index) => (
                  <div 
                    key={index} 
                    className={`relative aspect-square rounded-md overflow-hidden border cursor-pointer ${
                      generatedVariants[currentVariantIndex].imageUrl === image ? 'ring-2 ring-primary' : ''
                    }`}
                    onClick={() => {
                      setVariantImage(currentVariantIndex, image);
                      setShowImageSelector(false);
                    }}
                  >
                    <img src={image} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 border-t flex justify-between">
              <Button 
                variant="outline"
                onClick={() => {
                  setVariantImage(currentVariantIndex, null);
                  setShowImageSelector(false);
                }}
              >
                Remove Image
              </Button>
              <Button 
                onClick={() => {
                  setShowImageSelector(false);
                  alert('Please upload images using the Media section in the product form above.');
                }}
              >
                Upload New
              </Button>
            </div>
          </div>
        </div>
      )}

      <Form {...form}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Basic Info */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-6">
                  <div>
                    <Label htmlFor="name">Title</Label>
                    <Input 
                      id="name"
                      placeholder="Short sleeve t-shirt" 
                      {...form.register("name")}
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                    <div className="flex gap-2 mt-1">
                      <Input 
                        id="sku"
                        placeholder="SKU-12345" 
                        {...form.register("sku")}
                        className="flex-1"
                      />
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => form.setValue("sku", generateSKU())}
                      >
                        Generate
                      </Button>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Unique identifier for inventory tracking
                    </p>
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
                  />
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-medium mb-4">Pricing</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">Price</Label>
                    <Input 
                      id="price"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...form.register("price", { valueAsNumber: true })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="comparePrice">Compare-at price</Label>
                    <Input 
                      id="comparePrice"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      {...form.register("comparePrice", { valueAsNumber: true })}
                      className="mt-1"
                    />
                  </div>
                </div>
                
                <div className="mt-4">
                  <Label htmlFor="costPerItem">Cost per item</Label>
                  <Input 
                    id="costPerItem"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    {...form.register("costPerItem", { valueAsNumber: true })}
                    className="mt-1"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    For margin calculations and reporting
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Inventory */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-medium mb-4">Inventory</h3>
                
                <div className="space-y-4">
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
                        min="0"
                        placeholder="0"
                        {...form.register("stockQuantity", { valueAsNumber: true })}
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
                </div>
              </CardContent>
            </Card>

            {/* Shipping */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-medium mb-4">Shipping</h3>
                <div className="space-y-4">
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="isPhysicalProduct"
                      checked={form.watch("isPhysicalProduct")}
                      onCheckedChange={(checked) => form.setValue("isPhysicalProduct", !!checked)}
                    />
                    <Label htmlFor="isPhysicalProduct">This is a physical product</Label>
                  </div>
                  
                  {form.watch("isPhysicalProduct") && (
                    <div className="flex gap-2">
                      <div className="flex-1">
                        <Label htmlFor="weight">Weight</Label>
                        <Input 
                          id="weight"
                          type="number"
                          step="0.01"
                          placeholder="0.0"
                          {...form.register("weight", { valueAsNumber: true })}
                          className="mt-1"
                        />
                      </div>
                      <div className="w-24">
                        <Label htmlFor="weightUnit">Unit</Label>
                        <Select 
                          value={form.watch("weightUnit")} 
                          onValueChange={(value) => form.setValue("weightUnit", value)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="lb">lb</SelectItem>
                            <SelectItem value="oz">oz</SelectItem>
                            <SelectItem value="kg">kg</SelectItem>
                            <SelectItem value="g">g</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Variants */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium">Variants</h3>
                  <Switch
                    checked={form.watch("hasVariants")}
                    onCheckedChange={(checked) => {
                      form.setValue("hasVariants", checked);
                      if (!checked) {
                        setVariantOptions([]);
                        setGeneratedVariants([]);
                        form.setValue("variantOptions", []);
                        form.setValue("variants", []);
                      }
                    }}
                  />
                </div>
                
                {form.watch("hasVariants") && (
                  <div className="space-y-6">
                    {/* Variant options */}
                    <div className="space-y-4">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Option name (e.g., Size)"
                          value={optionName}
                          onChange={(e) => setOptionName(e.target.value)}
                          className="flex-1"
                        />
                        <Input
                          placeholder="Values (e.g., Small, Medium, Large)"
                          value={optionValues}
                          onChange={(e) => setOptionValues(e.target.value)}
                          className="flex-1"
                        />
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={addVariantOption}
                          disabled={!optionName || !optionValues}
                        >
                          Add Option
                        </Button>
                      </div>
                      
                      {variantOptions.length > 0 && (
                        <div className="space-y-2">
                          {variantOptions.map((option, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-md">
                              <div>
                                <span className="font-medium">{option.name}: </span>
                                {option.values.join(', ')}
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeVariantOption(index)}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Generated variants */}
                    {generatedVariants.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="font-medium">Generated Variants</h4>
                        <div className="space-y-3">
                          {generatedVariants.map((variant, index) => (
                            <div key={index} className="p-4 border rounded-lg">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="text-sm font-medium">
                                    {Object.entries(variant.options).map(([name, value]) => `${name}: ${value}`).join(' / ')}
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => confirmDeleteVariant(index)}
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </Button>
                                </div>
                              </div>
                              
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                  <Label>Price</Label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={variant.price || ''}
                                    onChange={(e) => {
                                      const updatedVariants = [...generatedVariants];
                                      updatedVariants[index].price = parseFloat(e.target.value) || 0;
                                      setGeneratedVariants(updatedVariants);
                                      form.setValue('variants', updatedVariants);
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label>Compare Price</Label>
                                  <Input
                                    type="number"
                                    step="0.01"
                                    value={variant.comparePrice || ''}
                                    onChange={(e) => {
                                      const updatedVariants = [...generatedVariants];
                                      updatedVariants[index].comparePrice = parseFloat(e.target.value) || null;
                                      setGeneratedVariants(updatedVariants);
                                      form.setValue('variants', updatedVariants);
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label>SKU</Label>
                                  <Input
                                    value={variant.sku || ''}
                                    onChange={(e) => {
                                      const updatedVariants = [...generatedVariants];
                                      updatedVariants[index].sku = e.target.value;
                                      setGeneratedVariants(updatedVariants);
                                      form.setValue('variants', updatedVariants);
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label>Stock</Label>
                                  <Input
                                    type="number"
                                    min="0"
                                    value={variant.stockQuantity || ''}
                                    onChange={(e) => {
                                      const updatedVariants = [...generatedVariants];
                                      updatedVariants[index].stockQuantity = parseInt(e.target.value) || 0;
                                      setGeneratedVariants(updatedVariants);
                                      form.setValue('variants', updatedVariants);
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                              
                              <div className="mt-4 flex items-center gap-2">
                                <div className="flex-1">
                                  <Label>Variant Image</Label>
                                  <div className="mt-1 flex items-center gap-2">
                                    {variant.imageUrl ? (
                                      <img src={variant.imageUrl} alt="Variant" className="w-12 h-12 object-cover rounded" />
                                    ) : (
                                      <div className="w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded flex items-center justify-center">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                      </div>
                                    )}
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openImageSelector(index)}
                                    >
                                      {variant.imageUrl ? 'Change' : 'Select'} Image
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            {/* Status */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-medium mb-4">Product status</h3>
                <Select 
                  value={form.watch("status")} 
                  onValueChange={(value) => form.setValue("status", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Product organization */}
            <Card>
              <CardContent className="pt-6">
                <h3 className="text-lg font-medium mb-4">Product organization</h3>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="type">Product type</Label>
                    <Input 
                      id="type"
                      placeholder="e.g., T-shirt"
                      {...form.register("type")}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <Input 
                      id="vendor"
                      placeholder="e.g., Nike"
                      {...form.register("vendor")}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select 
                      value={form.watch("category") || ""} 
                      onValueChange={(value) => {
                        form.setValue("category", value);
                        form.setValue("subcategory", ""); // Reset subcategory when category changes
                      }}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category: any) => (
                          <SelectItem key={category.id} value={category.name}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {form.watch("category") && getSubcategoriesForCategory(form.watch("category")).length > 0 && (
                    <div>
                      <Label htmlFor="subcategory">Subcategory</Label>
                      <Select 
                        value={form.watch("subcategory") || ""} 
                        onValueChange={(value) => form.setValue("subcategory", value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select subcategory" />
                        </SelectTrigger>
                        <SelectContent>
                          {getSubcategoriesForCategory(form.watch("category")).map((subcategory: string) => (
                            <SelectItem key={subcategory} value={subcategory}>
                              {subcategory}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div>
                    <Label htmlFor="brand">Brand</Label>
                    <Input 
                      id="brand"
                      placeholder="e.g., Nike"
                      {...form.register("brand")}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="collections">Collections</Label>
                    <Input 
                      id="collections"
                      placeholder="e.g., Summer Collection"
                      {...form.register("collections")}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="tags">Tags</Label>
                    <Input 
                      id="tags"
                      placeholder="e.g., summer, casual, cotton"
                      {...form.register("tags")}
                      className="mt-1"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Form>
    </div>
  );
}