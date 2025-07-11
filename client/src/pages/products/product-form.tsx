import { useState, useRef, useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ImageSelector } from "@/components/ImageSelector";
import { supabase } from "@/lib/supabase";

// Define the product form schema
const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().nullable().optional(),
  price: z.number().min(0, "Price must be a positive number"),
  comparePrice: z.number().min(0).optional().nullable(),
  costPerItem: z.number().min(0).optional().nullable(),
  category: z.string().nullable().optional(),
  subcategory: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  brand: z.string().nullable().optional(),
  collections: z.string().nullable().optional(),
  tags: z.string().nullable().optional(),
  sku: z.string().optional(),
  stockQuantity: z.number().min(0, "Stock quantity must be a positive number"),
  trackQuantity: z.boolean().default(true),
  continueSelling: z.boolean().default(false),
  isActive: z.boolean().default(true),
  chargeTax: z.boolean().default(true),
  hasVariants: z.boolean().default(false),
  hasSku: z.boolean().default(false),
  isPhysicalProduct: z.boolean().default(true),
  weight: z.number().min(0, "Weight must be a positive number").optional(),
  weightUnit: z.string().default("lb"),
  imageUrl: z.string().nullable().optional(),
  imageGallery: z.array(z.string()).optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
  mode: 'create' | 'edit';
  productId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function ProductForm({ mode, productId, onSuccess, onCancel }: ProductFormProps) {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string>("");

  const isEditing = mode === 'edit' && productId;

  // State for variant management
  const [variantOptions, setVariantOptions] = useState<Array<{ name: string; values: string[] }>>([]);
  const [optionName, setOptionName] = useState("");
  const [optionValues, setOptionValues] = useState("");
  const [generatedVariants, setGeneratedVariants] = useState<any[]>([]);

  // State for collection management
  const [collectionInput, setCollectionInput] = useState("");
  const [showCollectionSuggestions, setShowCollectionSuggestions] = useState(false);

  // Fetch existing product data when editing
  const { data: existingProduct, isLoading: isLoadingProduct } = useQuery({
    queryKey: [`/api/products/${productId}`],
    enabled: Boolean(isEditing && productId),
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

  // Set up form with validation
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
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
      sku: "",
      imageUrl: "",
      imageGallery: [],
      isActive: true,
      hasVariants: false,
      isPhysicalProduct: true,
      weight: undefined,
      weightUnit: "lb",
    }
  });

  // Effect to populate form when editing existing product
  useEffect(() => {
    if (existingProduct && isEditing) {
      const product = existingProduct as any;
      form.reset({
        name: product.name || "",
        description: product.description || "",
        price: product.price || 0,
        comparePrice: product.comparePrice || null,
        costPerItem: product.costPerItem || null,
        stockQuantity: product.stockQuantity || 0,
        trackQuantity: product.trackQuantity ?? true,
        chargeTax: product.chargeTax ?? true,
        continueSelling: product.continueSelling ?? false,
        hasSku: Boolean(product.sku),
        category: product.category || "",
        subcategory: product.subcategory || "",
        type: product.type || "",
        vendor: product.vendor || "",
        brand: product.brand || "",
        collections: product.collections || "",
        tags: product.tags || "",
        sku: product.sku || "",
        imageUrl: product.imageUrl || "",
        imageGallery: product.imageGallery || [],
        isActive: product.isActive ?? true,
        hasVariants: product.hasVariants ?? false,
        isPhysicalProduct: product.isPhysicalProduct ?? true,
        weight: product.weight || undefined,
        weightUnit: product.weightUnit || "lb",
      });
      
      // Set uploaded images if they exist
      if (product.imageGallery && product.imageGallery.length > 0) {
        setUploadedImages(product.imageGallery);
      } else if (product.imageUrl) {
        setUploadedImages([product.imageUrl]);
      }
    }
  }, [existingProduct, isEditing, form]);

  // Get subcategories for selected category
  const selectedCategory = form.watch("category");
  const subcategories = useMemo(() => {
    const category = categories.find((cat: any) => cat.name === selectedCategory);
    return category?.subcategories || [];
  }, [categories, selectedCategory]);

  // Product save mutation
  const saveProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const url = isEditing ? `/api/products/${productId}` : '/api/products';
      const method = isEditing ? 'PATCH' : 'POST';
      
      return apiRequest(url, method, productData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      if (isEditing) {
        queryClient.invalidateQueries({ queryKey: [`/api/products/${productId}`] });
      }
      
      toast({
        title: "Success",
        description: `Product ${isEditing ? 'updated' : 'created'} successfully`,
      });

      if (onSuccess) {
        onSuccess();
      } else {
        setLocation('/admin/products');
      }
    },
    onError: (error: any) => {
      console.error("Error saving product:", error);
      toast({
        title: "Error", 
        description: error.message || `Failed to ${isEditing ? 'update' : 'create'} product`,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ProductFormValues) => {
    // Map form data to API format
    const productData = {
      name: data.name,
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
      brand: data.brand || null,
      collections: data.collections || null,
      tags: data.tags || null,
      sku: data.sku || null,
      imageUrl: uploadedImages.length > 0 ? uploadedImages[0] : null,
      imageGallery: uploadedImages,
      isActive: data.isActive,
      hasVariants: data.hasVariants || false,
      isPhysicalProduct: data.isPhysicalProduct ?? true,
      weight: data.weight || null,
      weightUnit: data.weightUnit || "lb",
    };
    
    saveProductMutation.mutate(productData);
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
    } else {
      setLocation('/admin/products');
    }
  };

  // Handle file upload
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('images', file);
      });

      const response = await fetch('/api/upload/products', {
        method: 'POST',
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

  // Get subcategories based on selected category
  const getSubcategories = (category: string | null) => {
    if (!category) return [];
    const subcategoryMap: Record<string, string[]> = {
      "Electronics": ["Smartphones", "Laptops", "Tablets", "Accessories"],
      "Beauty": ["Skincare", "Makeup", "Hair Care", "Fragrance"],
      "Fashion": ["Clothing", "Shoes", "Accessories", "Jewelry"],
      "Home": ["Furniture", "Decor", "Kitchen", "Bedding"],
    };
    return subcategoryMap[category] || [];
  };

  // Add variant option
  const addVariantOption = () => {
    if (!optionName.trim() || !optionValues.trim()) return;
    
    const values = optionValues.split(',').map(v => v.trim()).filter(Boolean);
    if (values.length === 0) return;
    
    const newOption = { name: optionName.trim(), values };
    setVariantOptions(prev => [...prev, newOption]);
    setOptionName("");
    setOptionValues("");
  };

  // Add collection
  const addCollection = () => {
    if (!collectionInput.trim()) return;
    
    const currentCollections = form.watch("collections") || "";
    const collectionsArray = currentCollections.split(',').filter(Boolean);
    
    if (!collectionsArray.includes(collectionInput.trim())) {
      const newCollections = [...collectionsArray, collectionInput.trim()].join(',');
      form.setValue("collections", newCollections);
    }
    setCollectionInput("");
  };

  // Remove collection
  const removeCollection = (collectionToRemove: string) => {
    const currentCollections = form.watch("collections") || "";
    const collectionsArray = currentCollections.split(',').filter(Boolean);
    const filtered = collectionsArray.filter(c => c.trim() !== collectionToRemove);
    form.setValue("collections", filtered.join(','));
  };

  // Handle selecting existing images
  const handleSelectImage = (imageUrls: string[]) => {
    setUploadedImages(prev => {
      const newImages = imageUrls.filter(url => !prev.includes(url));
      return [...prev, ...newImages];
    });
    setShowImageSelector(false);
    toast({
      title: "Success",
      description: `${imageUrls.length} image${imageUrls.length === 1 ? '' : 's'} added to product gallery.`,
    });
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
          <span className="text-gray-500">{isEditing ? 'Edit product' : 'Add product'}</span>
        </div>
        
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">{isEditing ? 'Edit product' : 'Add product'}</h1>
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
            >
              {saveProductMutation.isPending ? (isEditing ? 'Updating...' : 'Creating...') : 'Save product'}
            </Button>
          </div>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div>
                <Label htmlFor="name">Title</Label>
                <Input 
                  id="name"
                  placeholder="Short sleeve t-shirt"
                  {...form.register("name")}
                />
                {form.formState.errors.name && (
                  <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor="description">Description</Label>
                <div className="border rounded-md mt-1">
                  <div className="flex items-center gap-2 p-2 border-b bg-gray-50 dark:bg-gray-800">
                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                      </svg>
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 font-bold">
                      B
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 italic">
                      I
                    </Button>
                    <Button type="button" variant="ghost" size="sm" className="h-8 w-8 p-0 underline">
                      U
                    </Button>
                  </div>
                  <Textarea 
                    id="description"
                    className="border-none focus-visible:ring-0 focus-visible:ring-offset-0 min-h-[120px]"
                    placeholder="Describe your product..."
                    {...form.register("description")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Product Images */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Product images</h3>
              
              {uploadedImages.length === 0 ? (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-16 text-center bg-gray-50">
                  <div className="space-y-4">
                    <div className="flex justify-center">
                      <svg className="h-16 w-16 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          Upload Images
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowImageSelector(true)}
                        >
                          Choose Images
                        </Button>
                      </div>
                      <p className="text-sm text-gray-500">1/10 images • PNG, JPG up to 5MB each</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600">Drag images to reorder. The first image will be the main product image.</p>
                  
                  {/* Bulk actions bar */}
                  {selectedImages.size > 0 && (
                    <div className="flex items-center justify-between bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <span className="text-sm text-blue-700">
                        {selectedImages.size} image{selectedImages.size > 1 ? 's' : ''} selected
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const selectedIndices = Array.from(selectedImages).sort((a, b) => b - a);
                            let newImages = [...uploadedImages];
                            selectedIndices.forEach(index => {
                              newImages.splice(index, 1);
                            });
                            setUploadedImages(newImages);
                            setSelectedImages(new Set());
                          }}
                          className="text-red-600 hover:text-red-700"
                        >
                          Delete selected
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedImages(new Set())}
                        >
                          Clear selection
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <div className="grid grid-cols-5 gap-4">
                    {uploadedImages.map((image, index) => (
                      <div 
                        key={index} 
                        className="relative aspect-square rounded-lg overflow-hidden border group bg-gray-50 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-lg hover:scale-105"
                      >
                        <img 
                          src={image} 
                          alt={`Product ${index + 1}`}
                          className="w-full h-full object-cover"
                          onClick={() => {
                            setLightboxImage(image);
                            setLightboxOpen(true);
                          }}
                        />
                        
                        {/* Main badge for first image */}
                        {index === 0 && (
                          <div className="absolute top-2 right-2 bg-blue-600 text-white px-2 py-1 text-xs rounded">
                            Main
                          </div>
                        )}
                        
                        {/* Number badge */}
                        <div className="absolute bottom-2 left-2 bg-black bg-opacity-50 text-white w-6 h-6 rounded flex items-center justify-center text-xs">
                          {index + 1}
                        </div>
                        
                        {/* Checkbox overlay */}
                        <div className="absolute top-2 left-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Checkbox
                            checked={selectedImages.has(index)}
                            onCheckedChange={(checked) => {
                              const newSelected = new Set(selectedImages);
                              if (checked) {
                                newSelected.add(index);
                              } else {
                                newSelected.delete(index);
                              }
                              setSelectedImages(newSelected);
                            }}
                            className="bg-white border-2 border-gray-600 data-[state=checked]:bg-gray-600 data-[state=checked]:border-gray-600 rounded"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Upload More
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowImageSelector(true)}
                    >
                      Choose More
                    </Button>
                  </div>
                </div>
              )}
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </CardContent>
          </Card>

          {/* Category */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={form.watch("category") || ""} 
                    onValueChange={(value) => {
                      form.setValue("category", value);
                      // Reset subcategory when category changes
                      form.setValue("subcategory", null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a product category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category: any) => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-gray-500 mt-1">
                    Determines tax rates and adds metafields to improve search, filters, and cross-channel sales
                  </p>
                </div>

                <div>
                  <Label htmlFor="subcategory">Subcategory</Label>
                  <Select 
                    value={form.watch("subcategory") || ""} 
                    onValueChange={(value) => form.setValue("subcategory", value)}
                    disabled={!form.watch("category")}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select a category first" />
                    </SelectTrigger>
                    <SelectContent>
                      {getSubcategories(form.watch("category")).map((subcategory: string) => (
                        <SelectItem key={subcategory} value={subcategory}>
                          {subcategory}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-gray-500 mt-1">
                    Subcategory options are filtered based on the selected category
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Pricing</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">Price</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                    <Input 
                      id="price"
                      type="number" 
                      step="0.01"
                      placeholder="95"
                      className="pl-12"
                      {...form.register("price", { valueAsNumber: true })}
                    />
                  </div>
                  {form.formState.errors.price && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.price.message}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="comparePrice">Compare-at price</Label>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="h-4 w-4 border border-gray-300 rounded-full flex items-center justify-center text-xs text-gray-500 cursor-help">
                          ?
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>To show a markdown, enter a value higher than your price.</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                    <Input 
                      id="comparePrice"
                      type="number" 
                      step="0.01"
                      placeholder="120"
                      className="pl-12"
                      {...form.register("comparePrice", { valueAsNumber: true })}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="chargeTax"
                  checked={form.watch("chargeTax")}
                  onCheckedChange={(checked) => form.setValue("chargeTax", !!checked)}
                />
                <Label htmlFor="chargeTax">Charge tax on this product</Label>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                <div>
                  <Label htmlFor="costPerItem" className="text-sm">Cost per item</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                    <Input 
                      id="costPerItem"
                      type="number" 
                      step="0.01"
                      placeholder="38"
                      className="pl-12"
                      {...form.register("costPerItem", { valueAsNumber: true })}
                    />
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="h-3 w-3 border border-gray-300 rounded-full flex items-center justify-center text-xs text-gray-500 cursor-help">
                          ?
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Customers won't see this</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
                <div>
                  <Label className="text-sm">Profit</Label>
                  <p className="text-sm text-gray-600 mt-2">--</p>
                </div>
                <div>
                  <Label className="text-sm">Margin</Label>
                  <p className="text-sm text-gray-600 mt-2">--</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Variants */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Variants</h3>
                <Button variant="ghost" size="sm">
                  Disable variants
                </Button>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-medium mb-2">Add options like size or color</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Add up to 3 options to create variants for this product. Each combination of options will create a unique variant.
                </p>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="optionName">Option name</Label>
                    <Input 
                      id="optionName"
                      placeholder="Size, Color, Material..."
                      value={optionName}
                      onChange={(e) => setOptionName(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="optionValues">Option values</Label>
                    <Input 
                      id="optionValues"
                      placeholder="S, M, L, XL (comma separated)"
                      value={optionValues}
                      onChange={(e) => setOptionValues(e.target.value)}
                    />
                  </div>
                </div>
                
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  className="mt-3"
                  onClick={addVariantOption}
                >
                  Add option
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Inventory */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Inventory</h3>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="trackQuantity"
                    checked={form.watch("trackQuantity")}
                    onCheckedChange={(checked) => form.setValue("trackQuantity", !!checked)}
                  />
                  <Label htmlFor="trackQuantity">Track quantity</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="continueSelling"
                    checked={form.watch("continueSelling")}
                    onCheckedChange={(checked) => form.setValue("continueSelling", !!checked)}
                  />
                  <Label htmlFor="continueSelling">Continue selling when out of stock</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="hasSku"
                    checked={form.watch("hasSku")}
                    onCheckedChange={(checked) => form.setValue("hasSku", !!checked)}
                  />
                  <Label htmlFor="hasSku">This product has a SKU or barcode</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Shipping</h3>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="isPhysicalProduct"
                  checked={form.watch("isPhysicalProduct")}
                  onCheckedChange={(checked) => form.setValue("isPhysicalProduct", !!checked)}
                />
                <Label htmlFor="isPhysicalProduct">This is a physical product</Label>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Status */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Status</h3>
              <Select 
                value={form.watch("isActive") ? "Active" : "Draft"} 
                onValueChange={(value) => form.setValue("isActive", value === "Active")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Publishing */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Publishing</h3>
                <Button variant="ghost" size="sm">Manage</Button>
              </div>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full border border-gray-300 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-gray-400"></div>
                    </div>
                    <span className="text-sm">Online Store</span>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full border border-gray-300 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-gray-400"></div>
                    </div>
                    <span className="text-sm">Shop</span>
                  </div>
                  <Switch />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded-full border border-gray-300 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-gray-400"></div>
                    </div>
                    <span className="text-sm">Point of Sale</span>
                  </div>
                  <Switch />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Product organization */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-medium">Product organization</h3>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="h-4 w-4 border border-gray-300 rounded-full flex items-center justify-center text-xs text-gray-500 cursor-help">
                      ?
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Add tags and organize your products</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label htmlFor="type">Type</Label>
                  <Input 
                    id="type"
                    placeholder="Serum"
                    {...form.register("type")}
                  />
                </div>

                <div>
                  <Label htmlFor="vendor">Vendor</Label>
                  <Input 
                    id="vendor"
                    placeholder="e.g. Nike, Apple"
                    {...form.register("vendor")}
                  />
                  {form.watch("vendor") && (
                    <div className="mt-2">
                      <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">
                        {form.watch("vendor")}
                        <button type="button" className="ml-1 text-gray-500 hover:text-gray-700">×</button>
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="brand">Brand</Label>
                  <Input 
                    id="brand"
                    placeholder="e.g. Apple, Samsung"
                    {...form.register("brand")}
                  />
                </div>

                <div>
                  <Label htmlFor="collections">Collections</Label>
                  <Input 
                    id="collections"
                    placeholder="e.g. Summer, Winter"
                    value={collectionInput}
                    onChange={(e) => setCollectionInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCollection();
                      }
                    }}
                  />
                  {(form.watch("collections") || "").split(',').filter(Boolean).map((collection: string, index: number) => (
                    <div key={index} className="mt-2">
                      <span className="inline-flex items-center px-2 py-1 text-xs bg-gray-100 text-gray-800 rounded">
                        {collection.trim()}
                        <button 
                          type="button" 
                          className="ml-1 text-gray-500 hover:text-gray-700"
                          onClick={() => removeCollection(collection.trim())}
                        >
                          ×
                        </button>
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <Label htmlFor="tags">Tags</Label>
                  <Input 
                    id="tags"
                    placeholder="e.g. new, sale"
                    {...form.register("tags")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>

      {/* Image Selector Dialog */}
      <Dialog open={showImageSelector} onOpenChange={setShowImageSelector}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden flex flex-col">
          <ImageSelector 
            onSelect={handleSelectImage}
            onCancel={() => setShowImageSelector(false)}
            selectedImage=""
          />
        </DialogContent>
      </Dialog>

      {/* Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl p-0 bg-black/90 border-none">
          <div className="relative">
            <img 
              src={lightboxImage} 
              alt="Product preview"
              className="w-full h-auto max-h-[80vh] object-contain"
            />
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 text-white bg-black/50 hover:bg-black/70 rounded-full w-8 h-8 flex items-center justify-center"
            >
              ×
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}