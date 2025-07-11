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

          {/* Media */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Media</h3>
              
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
              
              {uploadedImages.length > 0 ? (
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
                          className="bg-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                  <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="mt-4 text-gray-600">No images yet</p>
                  <p className="text-sm text-gray-500">Add images to your product</p>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload images
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowImageSelector(true)}
                >
                  Select from library
                </Button>
              </div>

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

          {/* Pricing */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Pricing</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="price">Price</Label>
                  <Input 
                    id="price"
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    {...form.register("price", { valueAsNumber: true })}
                  />
                  {form.formState.errors.price && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.price.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="comparePrice">Compare at price</Label>
                  <Input 
                    id="comparePrice"
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    {...form.register("comparePrice", { valueAsNumber: true })}
                  />
                </div>

                <div>
                  <Label htmlFor="costPerItem">Cost per item</Label>
                  <Input 
                    id="costPerItem"
                    type="number" 
                    step="0.01"
                    placeholder="0.00"
                    {...form.register("costPerItem", { valueAsNumber: true })}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="chargeTax"
                  {...form.register("chargeTax")}
                />
                <Label htmlFor="chargeTax">Charge tax on this product</Label>
              </div>
            </CardContent>
          </Card>

          {/* Inventory */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Inventory</h3>
              
              <div>
                <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                <Input 
                  id="sku"
                  placeholder="ABC-123"
                  {...form.register("sku")}
                />
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="trackQuantity"
                  {...form.register("trackQuantity")}
                />
                <Label htmlFor="trackQuantity">Track quantity</Label>
              </div>

              {form.watch('trackQuantity') && (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="stockQuantity">Quantity</Label>
                    <Input 
                      id="stockQuantity"
                      type="number"
                      min="0"
                      {...form.register("stockQuantity", { valueAsNumber: true })}
                    />
                    {form.formState.errors.stockQuantity && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.stockQuantity.message}</p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="continueSelling"
                      {...form.register("continueSelling")}
                    />
                    <Label htmlFor="continueSelling">Continue selling when out of stock</Label>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Shipping */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Shipping</h3>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="isPhysicalProduct"
                  {...form.register("isPhysicalProduct")}
                />
                <Label htmlFor="isPhysicalProduct">This is a physical product</Label>
              </div>

              {form.watch('isPhysicalProduct') && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="weight">Weight</Label>
                    <Input 
                      id="weight"
                      type="number" 
                      step="0.01"
                      placeholder="0.0"
                      {...form.register("weight", { valueAsNumber: true })}
                    />
                  </div>

                  <div>
                    <Label htmlFor="weightUnit">Unit</Label>
                    <Select 
                      value={form.watch('weightUnit')} 
                      onValueChange={(value) => form.setValue('weightUnit', value)}
                    >
                      <SelectTrigger>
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
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Product Status */}
          <Card>
            <CardContent className="pt-6">
              <h3 className="text-lg font-medium mb-4">Product Status</h3>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="isActive"
                  {...form.register("isActive")}
                />
                <Label htmlFor="isActive">Active</Label>
              </div>
            </CardContent>
          </Card>

          {/* Product Organization */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Product Organization</h3>
              
              <div>
                <Label htmlFor="category">Product Category</Label>
                <Select 
                  value={form.watch('category') || ""} 
                  onValueChange={(value) => {
                    form.setValue('category', value);
                    form.setValue('subcategory', ''); // Reset subcategory when category changes
                  }}
                >
                  <SelectTrigger>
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

              {subcategories.length > 0 && (
                <div>
                  <Label htmlFor="subcategory">Product Subcategory</Label>
                  <Select 
                    value={form.watch('subcategory') || ""} 
                    onValueChange={(value) => form.setValue('subcategory', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select subcategory" />
                    </SelectTrigger>
                    <SelectContent>
                      {subcategories.map((subcategory: string) => (
                        <SelectItem key={subcategory} value={subcategory}>
                          {subcategory}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div>
                <Label htmlFor="type">Product Type</Label>
                <Input 
                  id="type"
                  placeholder="e.g., T-shirt"
                  {...form.register("type")}
                />
              </div>

              <div>
                <Label htmlFor="vendor">Vendor</Label>
                <Input 
                  id="vendor"
                  placeholder="e.g., Nike"
                  {...form.register("vendor")}
                />
              </div>

              <div>
                <Label htmlFor="brand">Brand</Label>
                <Input 
                  id="brand"
                  placeholder="e.g., Nike"
                  {...form.register("brand")}
                />
              </div>

              <div>
                <Label htmlFor="collections">Collections</Label>
                <Input 
                  id="collections"
                  placeholder="e.g., Summer, Sale"
                  {...form.register("collections")}
                />
              </div>

              <div>
                <Label htmlFor="tags">Tags</Label>
                <Input 
                  id="tags"
                  placeholder="e.g., summer, casual"
                  {...form.register("tags")}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </form>

      {/* Image Selector Dialog */}
      <ImageSelector
        open={showImageSelector}
        onOpenChange={setShowImageSelector}
        onSelect={handleSelectImage}
        selectedImages={uploadedImages}
      />

      {/* Lightbox Dialog */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-3xl p-0 bg-black/90">
          <div className="relative">
            <img 
              src={lightboxImage} 
              alt="Product image" 
              className="w-full h-auto max-h-[80vh] object-contain"
            />
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 text-white hover:bg-white/20"
              onClick={() => setLightboxOpen(false)}
            >
              ×
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}