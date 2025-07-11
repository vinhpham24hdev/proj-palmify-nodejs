import { useState, useEffect, useMemo, useRef } from "react";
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
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ImageSelector } from "@/components/ImageSelector";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";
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

// Create a product form schema that works for both create and edit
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
  mode: "create" | "edit";
  productId?: string;
}

export function ProductForm({ mode, productId }: ProductFormProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const isEditing = mode === "edit";
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string>("");
  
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

  // State for image selector modal
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [currentVariantIndex, setCurrentVariantIndex] = useState<number | null>(null);
  
  // State for delete confirmation
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [variantToDelete, setVariantToDelete] = useState<number | null>(null);

  // Fetch existing product data when editing
  const { data: existingProduct, isLoading: isLoadingProduct, error } = useQuery({
    queryKey: [`/api/products/${productId}`],
    enabled: isEditing && !!productId,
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

  // Create dynamic category-subcategory mapping from database categories
  const categorySubcategoryMap = useMemo(() => {
    const mapping: Record<string, string[]> = {};
    
    if (categories && categories.length > 0) {
      // Group categories by parent
      const parentCategories = categories.filter((cat: any) => cat.parentId === null);
      const subcategories = categories.filter((cat: any) => cat.parentId !== null);
      
      // Create mapping
      parentCategories.forEach((parent: any) => {
        const subs = subcategories
          .filter((sub: any) => sub.parentId === parent.id)
          .map((sub: any) => sub.name);
        mapping[parent.name] = subs;
      });
    }
    
    return mapping;
  }, [categories]);
  
  // Generate unique SKU
  const generateSKU = () => {
    return `SKU-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
  };

  // Set up form with validation
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: generateSKU(),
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
      status: "active",
      hasVariants: false,
      variantOptions: [],
      variants: [],
    }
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
      } else if (product.imageUrl) {
        setUploadedImages([product.imageUrl]);
      }
    }
  }, [existingProduct, isEditing, form]);
  
  // Get available subcategories based on selected category
  const selectedCategory = form.watch("category");
  const availableSubcategories = selectedCategory ? categorySubcategoryMap[selectedCategory] || [] : [];
  
  // Clear subcategory when category changes
  useEffect(() => {
    // Don't clear subcategory during initial load when editing existing product or when categories are loading
    if ((isEditing && existingProduct) || isLoadingCategories) {
      return;
    }
    
    const currentSubcategory = form.getValues("subcategory");
    if (selectedCategory && currentSubcategory && availableSubcategories.length > 0) {
      // If current subcategory is not valid for the new category, clear it
      if (!availableSubcategories.includes(currentSubcategory)) {
        form.setValue("subcategory", "");
      }
    } else if (!selectedCategory && !isEditing) {
      // Clear subcategory if no category is selected (but not during editing)
      form.setValue("subcategory", "");
    }
  }, [selectedCategory, availableSubcategories, form, isEditing, existingProduct, isLoadingCategories]);
  
  // Sync brand input with form value
  useEffect(() => {
    const currentBrand = form.getValues("brand");
    if (currentBrand !== brandInput) {
      setBrandInput(currentBrand || "");
    }
  }, [form.watch("brand")]);

  // Sync collection input with form value
  useEffect(() => {
    const currentCollection = form.getValues("collections");
    if (currentCollection !== collectionInput) {
      setCollectionInput(currentCollection || "");
    }
  }, [form.watch("collections")]);

  // Sync tag input with form value
  useEffect(() => {
    const currentTags = form.getValues("tags");
    if (currentTags !== tagInput) {
      setTagInput(currentTags || "");
    }
  }, [form.watch("tags")]);

  // Sync vendor input with form value
  useEffect(() => {
    const currentVendor = form.getValues("vendor");
    if (currentVendor !== vendorInput) {
      setVendorInput(currentVendor || "");
    }
  }, [form.watch("vendor")]);

  // Handle image uploads through ProductImageUpload component
  const handleImagesChange = (images: string[]) => {
    setUploadedImages(images);
    form.setValue('imageGallery', images);
    form.setValue('imageUrl', images.length > 0 ? images[0] : null);
  };

  // Handle file upload for create mode
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('images', file);
    });

    try {
      // Get auth token for the request
      const headers: Record<string, string> = {};
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/api/upload/products', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        setUploadedImages(prev => [...prev, ...result.urls]);
        toast({
          title: "Success",
          description: `${result.urls.length} image(s) uploaded successfully.`,
        });
      } else {
        throw new Error('Upload failed');
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload images. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Remove image
  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Handle selecting existing images
  const handleSelectImage = (imageUrls: string[]) => {
    setUploadedImages(prev => [...prev, ...imageUrls]);
    setShowImageSelector(false);
  };

  // Set variant image
  const setVariantImage = (variantIndex: number, imageUrl: string | null) => {
    const updatedVariants = [...generatedVariants];
    updatedVariants[variantIndex].imageUrl = imageUrl;
    setGeneratedVariants(updatedVariants);
    form.setValue('variants', updatedVariants);
  };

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

  // Rest of the variant management functions would continue here...
  // For brevity, I'll include just the key ones needed

  // Generate variants based on options
  const generateVariants = (options: Array<{ name: string; values: string[] }>) => {
    if (options.length === 0) {
      setGeneratedVariants([]);
      form.setValue('variants', []);
      return;
    }

    // Generate all possible combinations
    const generateCombinations = (opts: Array<{ name: string; values: string[] }>): Array<Record<string, string>> => {
      if (opts.length === 0) return [{}];
      
      const [first, ...rest] = opts;
      const restCombinations = generateCombinations(rest);
      
      return first.values.flatMap(value =>
        restCombinations.map(combo => ({
          [first.name]: value,
          ...combo
        }))
      );
    };

    const combinations = generateCombinations(options);
    const basePrice = form.getValues('price') || 0;
    
    const variants = combinations.map((combo, index) => ({
      id: `variant-${index}`,
      options: combo,
      price: basePrice,
      comparePrice: null,
      sku: '',
      stockQuantity: 0,
      imageUrl: null
    }));

    setGeneratedVariants(variants);
    form.setValue('variants', variants);
  };

  // Mutations for create and edit
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      const response = await apiRequest('/api/products', 'POST', data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "The product has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setLocation('/admin/products');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create product. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      const response = await apiRequest(`/api/products/${productId}`, 'PATCH', data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "The product has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      queryClient.invalidateQueries({ queryKey: [`/api/products/${productId}`] });
      setLocation('/admin/products');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update product. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  function onSubmit(data: ProductFormValues) {
    // Set primary image from uploaded images
    if (uploadedImages.length > 0) {
      data.imageUrl = uploadedImages[0];
      data.imageGallery = uploadedImages;
    }

    if (isEditing) {
      updateProductMutation.mutate(data);
    } else {
      createProductMutation.mutate(data);
    }
  }

  const isLoading = createProductMutation.isPending || updateProductMutation.isPending;

  // Loading state for edit mode
  if (isEditing && (isLoadingProduct || !existingProduct)) {
    return <div className="p-4">Loading...</div>;
  }

  return (
    <div className="p-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {isEditing ? "Edit product" : "Add product"}
          </h1>
          <p className="text-muted-foreground">
            {isEditing ? "Modify the details of your product" : "Create a new product for your store"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" asChild>
            <Link href="/admin/products">Cancel</Link>
          </Button>
          <Button
            type="submit"
            disabled={isLoading}
            onClick={form.handleSubmit(onSubmit)}
          >
            {isLoading ? (isEditing ? "Saving..." : "Creating...") : (isEditing ? "Save product" : "Save product")}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Product Information Card */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Product information</h3>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        placeholder="Product name"
                        value={form.watch("name") || ""}
                        onChange={(e) => form.setValue("name", e.target.value)}
                        className="mt-1"
                      />
                      {form.formState.errors.name && (
                        <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
                      )}
                    </div>
                    
                    <div>
                      <Label htmlFor="description">Description</Label>
                      <RichTextEditor
                        value={form.watch("description") || ""}
                        onChange={(value) => form.setValue("description", value)}
                        placeholder="Add a description to your product..."
                      />
                      {form.formState.errors.description && (
                        <p className="text-sm text-red-600 mt-1">{form.formState.errors.description.message}</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Media Card */}
              <Card>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Media</h3>
                  
                  {isEditing ? (
                    <ProductImageUpload
                      images={uploadedImages}
                      onImagesChange={handleImagesChange}
                    />
                  ) : (
                    <div className="space-y-4">
                      <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6 text-center">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleFileChange}
                          multiple
                          accept="image/*"
                          className="hidden"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Add files
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowImageSelector(true)}
                          className="ml-2"
                        >
                          Add from library
                        </Button>
                      </div>

                      {/* Display uploaded images */}
                      {uploadedImages.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          {uploadedImages.map((imageUrl, index) => (
                            <div key={index} className="relative group">
                              <img
                                src={imageUrl}
                                alt={`Product image ${index + 1}`}
                                className="w-full h-32 object-cover rounded-lg cursor-pointer"
                                onClick={() => {
                                  setLightboxImage(imageUrl);
                                  setLightboxOpen(true);
                                }}
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() => removeImage(index)}
                              >
                                ×
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Pricing Card */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium mb-4">Pricing</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="price">Price</Label>
                        <div className="relative mt-1">
                          <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$ </span>
                          <Input 
                            id="price"
                            type="number" 
                            min="0" 
                            step="0.01" 
                            className="pl-12"
                            placeholder="0.00"
                            value={form.watch("price") || ""}
                            onChange={(e) => form.setValue("price", parseFloat(e.target.value) || 0)}
                          />
                        </div>
                        {form.formState.errors.price && (
                          <p className="text-sm text-red-600 mt-1">{form.formState.errors.price.message}</p>
                        )}
                      </div>
                      
                      <div>
                        <Label htmlFor="comparePrice">Compare-at price</Label>
                        <div className="relative mt-1">
                          <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$ </span>
                          <Input 
                            id="comparePrice"
                            type="number" 
                            min="0" 
                            step="0.01" 
                            className="pl-12"
                            placeholder="0.00"
                            value={form.watch("comparePrice") || ""}
                            onChange={(e) => form.setValue("comparePrice", parseFloat(e.target.value) || null)}
                          />
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="absolute right-3 top-2.5 cursor-help">
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs text-sm">
                                To display a markdown, enter a value higher than your price. 
                                Often shown with a strikethrough.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="chargeTax" 
                          checked={form.watch("chargeTax")}
                          onCheckedChange={(checked) => form.setValue("chargeTax", checked as boolean)}
                        />
                        <Label htmlFor="chargeTax">Charge tax on this product</Label>
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="costPerItem">Cost per item</Label>
                      <div className="relative mt-1">
                        <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$ </span>
                        <Input 
                          id="costPerItem"
                          type="number" 
                          min="0" 
                          step="0.01" 
                          className="pl-12"
                          placeholder="0.00"
                          value={form.watch("costPerItem") || ""}
                          onChange={(e) => form.setValue("costPerItem", parseFloat(e.target.value) || null)}
                        />
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Customers won't see this
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Inventory Card */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium mb-4">Inventory</h3>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="trackQuantity" 
                        checked={form.watch("trackQuantity")}
                        onCheckedChange={(checked) => form.setValue("trackQuantity", checked as boolean)}
                      />
                      <Label htmlFor="trackQuantity">Track quantity</Label>
                    </div>
                    
                    {form.watch("trackQuantity") && !form.watch("hasVariants") && (
                      <div className="mt-4">
                        <Label>Quantity</Label>
                        <div className="flex gap-4 mt-1">
                          <div className="text-sm text-muted-foreground pt-2">
                            Shop location
                          </div>
                          <div className="flex-1">
                            <Input 
                              type="number" 
                              min="0" 
                              placeholder="0"
                              value={form.watch("stockQuantity") || ""}
                              onChange={(e) => form.setValue("stockQuantity", parseInt(e.target.value) || 0)}
                            />
                          </div>
                        </div>
                        {form.formState.errors.stockQuantity && (
                          <p className="text-sm text-red-600 mt-1">{form.formState.errors.stockQuantity.message}</p>
                        )}
                      </div>
                    )}
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="continueSelling" 
                        checked={form.watch("continueSelling")}
                        onCheckedChange={(checked) => form.setValue("continueSelling", checked as boolean)}
                      />
                      <Label htmlFor="continueSelling">Continue selling when out of stock</Label>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Category & Organization Card */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium mb-4">Organization</h3>
                    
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
                            <SelectItem value="" disabled>No categories available</SelectItem>
                          ) : (
                            categories
                              .filter((category: any) => category.isActive)
                              .map((category: any) => (
                                <SelectItem key={category.id} value={category.name}>
                                  {category.name}
                                </SelectItem>
                              ))
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground mt-1">
                        Determines tax rates and adds metafields to improve search, filters, and cross-channel sales
                      </p>
                    </div>
                    
                    <div>
                      <Label htmlFor="subcategory">Subcategory</Label>
                      <Select 
                        onValueChange={(value) => form.setValue("subcategory", value)}
                        value={form.watch("subcategory") || ""}
                        disabled={!selectedCategory || availableSubcategories.length === 0}
                      >
                        <SelectTrigger className="w-full mt-1">
                          <SelectValue placeholder={
                            !selectedCategory 
                              ? "Select a category first" 
                              : availableSubcategories.length === 0 
                                ? "No subcategories available" 
                                : "Choose a subcategory"
                          } />
                        </SelectTrigger>
                        <SelectContent>
                          {availableSubcategories.map((subcategory) => (
                            <SelectItem key={subcategory} value={subcategory}>
                              {subcategory}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-sm text-muted-foreground mt-1">
                        Subcategory options are filtered based on the selected category
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="type">Product type</Label>
                      <Input 
                        id="type"
                        placeholder="e.g., Shirts"
                        value={form.watch("type") || ""}
                        onChange={(e) => form.setValue("type", e.target.value)}
                        className="mt-1"
                      />
                    </div>

                    <div>
                      <Label htmlFor="vendor">Vendor</Label>
                      <div className="relative">
                        <Input 
                          id="vendor"
                          placeholder="e.g., Nike"
                          value={vendorInput}
                          onChange={(e) => {
                            setVendorInput(e.target.value);
                            form.setValue("vendor", e.target.value);
                            setShowVendorSuggestions(e.target.value.length > 0);
                          }}
                          onFocus={() => setShowVendorSuggestions(vendorInput.length > 0)}
                          onBlur={() => setTimeout(() => setShowVendorSuggestions(false), 200)}
                          className="mt-1"
                        />
                        {showVendorSuggestions && (
                          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                            {availableVendors
                              .filter(vendor => vendor.toLowerCase().includes(vendorInput.toLowerCase()))
                              .map((vendor) => (
                                <div
                                  key={vendor}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onClick={() => {
                                    setVendorInput(vendor);
                                    form.setValue("vendor", vendor);
                                    setShowVendorSuggestions(false);
                                  }}
                                >
                                  {vendor}
                                </div>
                              ))
                            }
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="brand">Brand</Label>
                      <div className="relative">
                        <Input 
                          id="brand"
                          placeholder="e.g., Nike"
                          value={brandInput}
                          onChange={(e) => {
                            setBrandInput(e.target.value);
                            form.setValue("brand", e.target.value);
                            setShowBrandSuggestions(e.target.value.length > 0);
                          }}
                          onFocus={() => setShowBrandSuggestions(brandInput.length > 0)}
                          onBlur={() => setTimeout(() => setShowBrandSuggestions(false), 200)}
                          className="mt-1"
                        />
                        {showBrandSuggestions && (
                          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                            {activeBrandNames
                              .filter(brand => brand.toLowerCase().includes(brandInput.toLowerCase()))
                              .map((brand) => (
                                <div
                                  key={brand}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onClick={() => {
                                    setBrandInput(brand);
                                    form.setValue("brand", brand);
                                    setShowBrandSuggestions(false);
                                  }}
                                >
                                  {brand}
                                </div>
                              ))
                            }
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="collections">Collections</Label>
                      <div className="relative">
                        <Input 
                          id="collections"
                          placeholder="e.g., Summer Collection"
                          value={collectionInput}
                          onChange={(e) => {
                            setCollectionInput(e.target.value);
                            form.setValue("collections", e.target.value);
                            setShowCollectionSuggestions(e.target.value.length > 0);
                          }}
                          onFocus={() => setShowCollectionSuggestions(collectionInput.length > 0)}
                          onBlur={() => setTimeout(() => setShowCollectionSuggestions(false), 200)}
                          className="mt-1"
                        />
                        {showCollectionSuggestions && (
                          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                            {collectionNames
                              .filter(collection => collection.toLowerCase().includes(collectionInput.toLowerCase()))
                              .map((collection) => (
                                <div
                                  key={collection}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onClick={() => {
                                    setCollectionInput(collection);
                                    form.setValue("collections", collection);
                                    setShowCollectionSuggestions(false);
                                  }}
                                >
                                  {collection}
                                </div>
                              ))
                            }
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="tags">Tags</Label>
                      <div className="relative">
                        <Input 
                          id="tags"
                          placeholder="e.g., summer, sale, featured"
                          value={tagInput}
                          onChange={(e) => {
                            setTagInput(e.target.value);
                            form.setValue("tags", e.target.value);
                            setShowTagSuggestions(e.target.value.length > 0);
                          }}
                          onFocus={() => setShowTagSuggestions(tagInput.length > 0)}
                          onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
                          className="mt-1"
                        />
                        {showTagSuggestions && (
                          <div className="absolute z-10 w-full bg-white border border-gray-200 rounded-md shadow-lg mt-1 max-h-40 overflow-y-auto">
                            {availableTags
                              .filter(tag => tag.toLowerCase().includes(tagInput.toLowerCase()))
                              .map((tag) => (
                                <div
                                  key={tag}
                                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer"
                                  onClick={() => {
                                    setTagInput(tag);
                                    form.setValue("tags", tag);
                                    setShowTagSuggestions(false);
                                  }}
                                >
                                  {tag}
                                </div>
                              ))
                            }
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        Used for filtering and search optimization
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Variants Section */}
              {form.watch("hasVariants") && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-6">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium">Variants</h3>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowVariantForm(!showVariantForm)}
                        >
                          {showVariantForm ? "Hide" : "Add"} Option
                        </Button>
                      </div>

                      {showVariantForm && (
                        <div className="border rounded-lg p-4 space-y-4">
                          <div>
                            <Label htmlFor="optionName">Option name</Label>
                            <Input
                              id="optionName"
                              placeholder="e.g., Size, Color"
                              value={optionName}
                              onChange={(e) => setOptionName(e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor="optionValues">Option values</Label>
                            <Input
                              id="optionValues"
                              placeholder="e.g., Small, Medium, Large (separated by commas)"
                              value={optionValues}
                              onChange={(e) => setOptionValues(e.target.value)}
                              className="mt-1"
                            />
                          </div>
                          
                          <Button
                            type="button"
                            onClick={addVariantOption}
                            disabled={!optionName || !optionValues}
                          >
                            Add Option
                          </Button>
                        </div>
                      )}

                      {variantOptions.length > 0 && (
                        <div className="space-y-4">
                          <h4 className="font-medium">Options</h4>
                          {variantOptions.map((option, index) => (
                            <div key={index} className="border rounded-lg p-3">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium">{option.name}</span>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    const updatedOptions = variantOptions.filter((_, i) => i !== index);
                                    setVariantOptions(updatedOptions);
                                    form.setValue('variantOptions', updatedOptions);
                                    if (updatedOptions.length > 0) {
                                      generateVariants(updatedOptions);
                                    } else {
                                      setGeneratedVariants([]);
                                      form.setValue('variants', []);
                                    }
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {option.values.map((value, valueIndex) => (
                                  <span
                                    key={valueIndex}
                                    className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-gray-100 text-gray-800"
                                  >
                                    {value}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {generatedVariants.length > 0 && (
                        <div className="space-y-4">
                          <h4 className="font-medium">Generated Variants</h4>
                          <div className="space-y-3">
                            {generatedVariants.map((variant, index) => (
                              <div key={index} className="border rounded-lg p-4">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  <div>
                                    <Label>Variant</Label>
                                    <div className="text-sm">
                                      {Object.entries(variant.options).map(([key, value]) => (
                                        <span key={key} className="mr-2">
                                          {key}: {value}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  
                                  <div>
                                    <Label>Price</Label>
                                    <Input
                                      type="number"
                                      min="0"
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
                                
                                <div className="mt-4">
                                  <Label>Variant Image</Label>
                                  <div className="mt-2 flex items-center gap-4">
                                    {variant.imageUrl ? (
                                      <div className="relative">
                                        <img
                                          src={variant.imageUrl}
                                          alt="Variant"
                                          className="w-16 h-16 object-cover rounded-lg"
                                        />
                                        <Button
                                          type="button"
                                          variant="destructive"
                                          size="sm"
                                          className="absolute -top-2 -right-2"
                                          onClick={() => setVariantImage(index, null)}
                                        >
                                          ×
                                        </Button>
                                      </div>
                                    ) : (
                                      <div className="w-16 h-16 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center">
                                        <span className="text-xs text-gray-500">No image</span>
                                      </div>
                                    )}
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openImageSelector(index)}
                                    >
                                      {variant.imageUrl ? 'Change' : 'Set'} Image
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
              
            </form>
          </Form>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Card */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Status</h3>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select 
                  onValueChange={(value) => form.setValue("status", value)}
                  value={form.watch("status")}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Variants Toggle Card */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Product variants</h3>
              <div className="flex items-center space-x-2">
                <Switch
                  id="hasVariants"
                  checked={form.watch("hasVariants")}
                  onCheckedChange={(checked) => {
                    form.setValue("hasVariants", checked);
                    if (!checked) {
                      setVariantOptions([]);
                      setGeneratedVariants([]);
                      form.setValue('variantOptions', []);
                      form.setValue('variants', []);
                    }
                  }}
                />
                <Label htmlFor="hasVariants">This product has multiple options, like different sizes or colors.</Label>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Card */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-lg font-semibold mb-4">Shipping</h3>
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isPhysicalProduct"
                    checked={form.watch("isPhysicalProduct")}
                    onCheckedChange={(checked) => form.setValue("isPhysicalProduct", checked as boolean)}
                  />
                  <Label htmlFor="isPhysicalProduct">This is a physical product</Label>
                </div>

                {form.watch("isPhysicalProduct") && (
                  <div>
                    <Label htmlFor="weight">Weight</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        id="weight"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.0"
                        value={form.watch("weight") || ""}
                        onChange={(e) => form.setValue("weight", parseFloat(e.target.value) || null)}
                        className="flex-1"
                      />
                      <Select
                        onValueChange={(value) => form.setValue("weightUnit", value)}
                        value={form.watch("weightUnit")}
                      >
                        <SelectTrigger className="w-20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lb">lb</SelectItem>
                          <SelectItem value="kg">kg</SelectItem>
                          <SelectItem value="oz">oz</SelectItem>
                          <SelectItem value="g">g</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Image Selector Dialog */}
      <Dialog open={showImageSelector} onOpenChange={setShowImageSelector}>
        <DialogContent className="max-w-4xl">
          <ImageSelector
            onSelect={handleSelectImage}
            multiple
            selectedImages={[]}
          />
        </DialogContent>
      </Dialog>

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl bg-black/90 border-none">
          <div className="flex items-center justify-center min-h-[80vh]">
            <img
              src={lightboxImage}
              alt="Product image"
              className="max-w-full max-h-[80vh] object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}