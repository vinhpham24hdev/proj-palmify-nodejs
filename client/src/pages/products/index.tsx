import { useState, useRef, ChangeEvent, useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useParams, useLocation } from "wouter";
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
import { RichTextEditor } from "@/components/ui/rich-text-editor";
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
  status: z.string().default("active"),
  hasVariants: z.boolean().default(false),
  variantOptions: z.array(variantOptionSchema).optional(),
  variants: z.array(variantSchema).optional(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function Products() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const params = useParams();
  const [, setLocation] = useLocation();
  const productId = params.id;
  const isEditing = Boolean(productId);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  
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
    enabled: isEditing,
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
  
  // Compress image function
  const compressImage = (file: File, maxWidth: number = 1200, quality: number = 0.8): Promise<string> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions
        let { width, height } = img;
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw and compress
        ctx?.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedDataUrl);
      };
      
      img.src = URL.createObjectURL(file);
    });
  };

  // Handle file uploads for product images
  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    setUploadProgress(0);
    const files = Array.from(e.target.files);
    const newImages: string[] = [];
    
    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const compressedImage = await compressImage(file);
        newImages.push(compressedImage);
        
        // Update progress
        setUploadProgress(((i + 1) / files.length) * 100);
      }
      
      setUploadedImages(prev => [...prev, ...newImages]);
      form.setValue('imageGallery', [...uploadedImages, ...newImages]);
    } catch (error) {
      console.error('Error processing images:', error);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
    
    // Clear the input so the same file can be selected again
    e.target.value = '';
  };
  
  // Remove an image from the uploaded images
  const removeImage = (index: number) => {
    const updatedImages = [...uploadedImages];
    updatedImages.splice(index, 1);
    setUploadedImages(updatedImages);
    form.setValue('imageGallery', updatedImages);
    
    // If the removed image was set as main image, clear the main image
    if (form.getValues().imageUrl === uploadedImages[index]) {
      form.setValue('imageUrl', updatedImages.length > 0 ? updatedImages[0] : '');
    }
  };

  // Handle drag and drop reordering
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    
    if (dragIndex === dropIndex) return;
    
    const newImages = [...uploadedImages];
    const draggedImage = newImages[dragIndex];
    
    // Remove the dragged image
    newImages.splice(dragIndex, 1);
    
    // Insert at new position
    newImages.splice(dropIndex, 0, draggedImage);
    
    setUploadedImages(newImages);
    form.setValue('imageGallery', newImages);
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
      // Prompt to upload an image first
      fileInputRef.current?.click();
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
      if (isEditing) {
        return apiRequest("PATCH", `/api/products/${productId}`, data);
      } else {
        return apiRequest("POST", "/api/products", data);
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
        window.location.href = "/products";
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
          <Link href="/products" className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300">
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
            onClick={() => setLocation('/products')}
          >
            Cancel
          </Button>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={saveProductMutation.isPending || isUploading}
            className="min-w-[120px]"
          >
            {saveProductMutation.isPending ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full"></div>
                <span>Saving...</span>
              </div>
            ) : isUploading ? (
              <div className="flex items-center gap-2">
                <div className="animate-pulse w-4 h-4 bg-current rounded-full"></div>
                <span>Processing...</span>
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
                  fileInputRef.current?.click();
                  setShowImageSelector(false);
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
                  
                  <div>
                    <Label>Media</Label>
                    <div className="mt-1 border rounded-md border-dashed p-10 flex flex-col items-center justify-center text-center">
                      <div className="space-x-2 mb-4">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="rounded-md px-4"
                        >
                          Upload new
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="rounded-md px-4"
                        >
                          Select existing
                        </Button>
                        <input
                          type="file"
                          ref={fileInputRef}
                          multiple
                          accept="image/*"
                          className="hidden"
                          onChange={handleFileChange}
                        />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Accepts images, videos, or 3D models
                      </p>
                      {isUploading && (
                        <div className="mt-3">
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-primary h-2 rounded-full transition-all duration-300" 
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                          <p className="text-xs text-center text-muted-foreground mt-1">
                            Processing images... {Math.round(uploadProgress)}%
                          </p>
                        </div>
                      )}
                    </div>
                    
                    {uploadedImages.length > 0 && (
                      <div className="mt-4">
                        <p className="text-sm text-muted-foreground mb-2">
                          Drag images to reorder them. The first image will be the main product image.
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {uploadedImages.map((image, index) => (
                            <div 
                              key={index} 
                              className="relative aspect-square rounded-md overflow-hidden border group cursor-move hover:border-primary transition-colors"
                              draggable
                              onDragStart={(e) => handleDragStart(e, index)}
                              onDragOver={handleDragOver}
                              onDrop={(e) => handleDrop(e, index)}
                            >
                              <img src={image} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                              <div className="absolute top-2 left-2 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded">
                                {index + 1}
                              </div>
                              {index === 0 && (
                                <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs px-1.5 py-0.5 rounded">
                                  Main
                                </div>
                              )}
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => removeImage(index)}
                                    className="bg-white rounded-full p-1.5 hover:bg-red-50"
                                    title="Remove image"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                  </button>
                                  <button
                                    type="button"
                                    className="bg-white rounded-full p-1.5 hover:bg-gray-50"
                                    title="Drag to reorder"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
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
                </div>
              </CardContent>
            </Card>
            
            {/* Pricing */}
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
                          {...form.register("price", { valueAsNumber: true })}
                        />
                      </div>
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
                          {...form.register("comparePrice", { valueAsNumber: true })}
                        />
                        <span className="absolute right-3 top-2.5">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </span>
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
                      <label
                        htmlFor="chargeTax"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Charge tax on this product
                      </label>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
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
                          {...form.register("costPerItem", { valueAsNumber: true })}
                        />
                        <span className="absolute right-3 top-2.5">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </span>
                      </div>
                    </div>
                    
                    <div>
                      <Label>Profit</Label>
                      <Input 
                        disabled
                        placeholder="--"
                        className="mt-1"
                      />
                    </div>
                    
                    <div>
                      <Label>Margin</Label>
                      <Input 
                        disabled
                        placeholder="--"
                        className="mt-1"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Variants */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-medium mb-4">Variants</h3>
                    <Button 
                      variant="outline" 
                      size="sm"
                      type="button"
                      onClick={() => form.setValue("hasVariants", !form.watch("hasVariants"))}
                    >
                      {form.watch("hasVariants") ? "Disable variants" : "Add variants"}
                    </Button>
                  </div>
                  
                  {form.watch("hasVariants") && (
                    <div className="space-y-6">
                      <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-md">
                        <h4 className="font-medium text-sm mb-2">Add options like size or color</h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Add up to 3 options to create variants for this product. Each combination of options will create a unique variant.
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="optionName">Option name</Label>
                            <Input 
                              id="optionName"
                              placeholder="Size, Color, Material..."
                              className="mt-1"
                              value={optionName}
                              onChange={(e) => setOptionName(e.target.value)}
                            />
                          </div>
                          
                          <div>
                            <Label htmlFor="optionValues">Option values</Label>
                            <Input 
                              id="optionValues"
                              placeholder="S, M, L, XL (comma separated)"
                              className="mt-1"
                              value={optionValues}
                              onChange={(e) => setOptionValues(e.target.value)}
                            />
                          </div>
                        </div>
                        
                        <Button 
                          variant="outline"
                          size="sm"
                          className="mt-4"
                          onClick={addVariantOption}
                          disabled={!optionName || !optionValues}
                        >
                          Add option
                        </Button>
                      </div>
                      
                      {variantOptions.length > 0 && (
                        <div>
                          <h4 className="font-medium text-sm mb-2">Options</h4>
                          <div className="space-y-3">
                            {variantOptions.map((option, index) => (
                              <div key={index} className="flex items-center justify-between p-3 border rounded-md">
                                <div>
                                  <div className="font-medium">{option.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {option.values.join(', ')}
                                  </div>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  onClick={() => removeVariantOption(index)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {generatedVariants.length > 0 && (
                        <div>
                          <h4 className="font-medium text-sm mb-2">Preview variants ({generatedVariants.length})</h4>
                          <div className="border rounded-md overflow-hidden">
                            <div className="grid grid-cols-3 md:grid-cols-7 bg-gray-50 dark:bg-gray-900 p-3 text-sm font-medium">
                              <div>Variant</div>
                              <div>Price</div>
                              <div className="hidden md:block">Compare at</div>
                              <div>SKU</div>
                              <div className="hidden md:block">Quantity</div>
                              <div className="hidden md:block">Image</div>
                              <div>Actions</div>
                            </div>
                            <div className="divide-y">
                              {generatedVariants.slice(0, 5).map((variant, index) => (
                                <div key={index} className="grid grid-cols-3 md:grid-cols-7 p-3 text-sm items-center">
                                  <div>
                                    {Object.entries(variant.options).map(([name, value]) => (
                                      <div key={name}>
                                        <span className="text-muted-foreground">{name}:</span> {value}
                                      </div>
                                    ))}
                                  </div>
                                  <div>
                                    <div className="relative">
                                      <span className="absolute left-2 top-1.5 text-gray-500 dark:text-gray-400 text-xs">HK$</span>
                                      <Input 
                                        type="number" 
                                        min="0" 
                                        step="0.01" 
                                        className="w-full pl-8 h-7 text-xs"
                                        placeholder="0.00"
                                        value={variant.price || form.getValues().price}
                                        onChange={(e) => {
                                          const newPrice = parseFloat(e.target.value);
                                          const updatedVariants = [...generatedVariants];
                                          updatedVariants[index].price = newPrice;
                                          setGeneratedVariants(updatedVariants);
                                          form.setValue('variants', updatedVariants);
                                        }}
                                      />
                                    </div>
                                  </div>
                                  <div className="hidden md:block">
                                    <div className="relative">
                                      <span className="absolute left-2 top-1.5 text-gray-500 dark:text-gray-400 text-xs">HK$</span>
                                      <Input 
                                        type="number" 
                                        min="0" 
                                        step="0.01" 
                                        className="w-full pl-8 h-7 text-xs"
                                        placeholder="0.00"
                                        value={variant.comparePrice || ""}
                                        onChange={(e) => {
                                          const newPrice = e.target.value ? parseFloat(e.target.value) : null;
                                          const updatedVariants = [...generatedVariants];
                                          updatedVariants[index].comparePrice = newPrice;
                                          setGeneratedVariants(updatedVariants);
                                          form.setValue('variants', updatedVariants);
                                        }}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Input 
                                      className="w-full h-7 text-xs"
                                      placeholder="SKU"
                                      value={variant.sku || ""}
                                      onChange={(e) => {
                                        const updatedVariants = [...generatedVariants];
                                        updatedVariants[index].sku = e.target.value;
                                        setGeneratedVariants(updatedVariants);
                                        form.setValue('variants', updatedVariants);
                                      }}
                                    />
                                  </div>
                                  <div className="hidden md:block">
                                    <Input 
                                      type="number" 
                                      min="0" 
                                      step="1"
                                      className="w-full h-7 text-xs"
                                      placeholder="0"
                                      value={variant.stockQuantity || 0}
                                      onChange={(e) => {
                                        const newQuantity = parseInt(e.target.value);
                                        const updatedVariants = [...generatedVariants];
                                        updatedVariants[index].stockQuantity = newQuantity;
                                        setGeneratedVariants(updatedVariants);
                                        form.setValue('variants', updatedVariants);
                                      }}
                                    />
                                  </div>
                                  <div className="hidden md:flex items-center justify-center">
                                    {variant.imageUrl ? (
                                      <div className="relative group w-10 h-10 cursor-pointer">
                                        <img 
                                          src={variant.imageUrl} 
                                          alt={`Variant ${index + 1}`} 
                                          className="w-full h-full object-cover rounded-md"
                                          onClick={() => openImageSelector(index)}
                                        />
                                        <div 
                                          className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 rounded-md"
                                          onClick={() => setVariantImage(index, null)}
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </div>
                                      </div>
                                    ) : (
                                      <Button 
                                        variant="outline" 
                                        size="sm"
                                        className="h-7 text-xs px-2 py-0"
                                        onClick={() => openImageSelector(index)}
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                        Set
                                      </Button>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-center">
                                    <Button 
                                      variant="ghost" 
                                      size="sm"
                                      className="h-7 w-7 p-0"
                                      onClick={() => confirmDeleteVariant(index)}
                                    >
                                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                      </svg>
                                    </Button>
                                  </div>
                                </div>
                              ))}
                              {generatedVariants.length > 5 && (
                                <div className="p-3 text-sm text-center text-muted-foreground">
                                  + {generatedVariants.length - 5} more variants
                                </div>
                              )}
                            </div>
                          </div>
                          <Button 
                            variant="outline"
                            size="sm"
                            className="mt-2"
                            onClick={() => setShowVariantForm(!showVariantForm)}
                          >
                            {showVariantForm ? "Hide detailed form" : "Edit variants details"}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Inventory */}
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
                    <label
                      htmlFor="trackQuantity"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Track quantity
                    </label>
                  </div>
                  
                  {form.watch("trackQuantity") && !form.watch("hasVariants") && (
                    <div className="mt-4">
                      <Label>Quantity</Label>
                      <div className="flex gap-4 mt-1">
                        <div className="text-sm text-muted-foreground pt-2">
                          Shop location
                        </div>
                        <Input 
                          type="number" 
                          min="0" 
                          step="1"
                          placeholder="0"
                          className="w-32"
                          {...form.register("stockQuantity", { valueAsNumber: true })}
                        />
                      </div>
                    </div>
                  )}
                  
                  <div className="mt-4 flex items-center space-x-2">
                    <Checkbox 
                      id="continueSelling" 
                      checked={form.watch("continueSelling")}
                      onCheckedChange={(checked) => form.setValue("continueSelling", checked as boolean)}
                      disabled={!form.watch("trackQuantity")}
                    />
                    <label
                      htmlFor="continueSelling"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Continue selling when out of stock
                    </label>
                  </div>
                  
                  <div className="mt-4 flex items-center space-x-2">
                    <Checkbox 
                      id="hasSku" 
                      checked={form.watch("hasSku")}
                      onCheckedChange={(checked) => form.setValue("hasSku", checked as boolean)}
                    />
                    <label
                      htmlFor="hasSku"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      This product has a SKU or barcode
                    </label>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          {/* Right sidebar */}
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="status">Status</Label>
                    <Select 
                      onValueChange={(value) => form.setValue("status", value)}
                      defaultValue={form.getValues("status")}
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue placeholder="Select product status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <Label>Publishing</Label>
                    <Button variant="outline" size="sm" className="text-primary">
                      Manage
                    </Button>
                  </div>
                  
                  <div className="space-y-4 mt-2">
                    <div className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                        </svg>
                        <span>Online Store</span>
                      </div>
                      <Switch checked={true} />
                    </div>
                    
                    <div className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                        </svg>
                        <span>Shop</span>
                      </div>
                      <Switch checked={false} />
                    </div>
                    
                    <div className="flex items-center justify-between rounded-md border p-3">
                      <div className="flex items-center space-x-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                        </svg>
                        <span>Point of Sale</span>
                      </div>
                      <Switch checked={false} />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Product organization</Label>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  
                  <div>
                    <Label htmlFor="type">Type</Label>
                    <Input 
                      id="type"
                      placeholder="e.g. T-shirt, Shoes"
                      className="mt-1"
                      {...form.register("type")}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <div className="relative">
                      <Input 
                        id="vendor"
                        placeholder="e.g. Nike, Apple"
                        className="mt-1"
                        value={vendorInput}
                        onChange={(e) => {
                          setVendorInput(e.target.value);
                          if (e.target.value.trim()) {
                            setShowVendorSuggestions(true);
                          } else {
                            setShowVendorSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          if (vendorInput.trim()) {
                            setShowVendorSuggestions(true);
                          }
                        }}
                        onBlur={() => {
                          // Delay hiding suggestions to allow for clicks
                          setTimeout(() => {
                            setShowVendorSuggestions(false);
                          }, 200);
                        }}
                      />
                      
                      {showVendorSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg">
                          {availableVendors
                            .filter(vendor => vendor.toLowerCase().includes(vendorInput.toLowerCase()))
                            .slice(0, 5)
                            .map(vendor => (
                              <div 
                                key={vendor}
                                className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                onClick={() => {
                                  form.setValue('vendor', vendor);
                                  setVendorInput(vendor);
                                  setShowVendorSuggestions(false);
                                }}
                              >
                                {vendor}
                              </div>
                            ))}
                            
                          {/* Add new vendor option */}
                          {vendorInput.trim() && !availableVendors.some(vendor => 
                            vendor.toLowerCase() === vendorInput.toLowerCase()
                          ) && (
                            <div 
                              className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => {
                                // Add the new vendor to available vendors
                                setAvailableVendors([...availableVendors, vendorInput]);
                                
                                // Set the vendor value
                                form.setValue('vendor', vendorInput);
                                
                                setVendorInput(vendorInput);
                                setShowVendorSuggestions(false);
                              }}
                            >
                              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              Add "{vendorInput}"
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Display selected vendor */}
                    {form.getValues().vendor && (
                      <div className="flex mt-2">
                        <div className="bg-gray-100 dark:bg-gray-700 text-sm rounded-full px-3 py-1 flex items-center">
                          {form.getValues().vendor}
                          <button
                            type="button"
                            className="ml-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            onClick={() => {
                              form.setValue('vendor', '');
                              setVendorInput('');
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="brand">Brand</Label>
                    <div className="relative">
                      <Input 
                        id="brand"
                        placeholder="e.g. Apple, Samsung"
                        className="mt-1"
                        value={brandInput}
                        onChange={(e) => {
                          setBrandInput(e.target.value);
                          if (e.target.value.trim()) {
                            setShowBrandSuggestions(true);
                          } else {
                            setShowBrandSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          setShowBrandSuggestions(true);
                        }}
                        onBlur={() => {
                          // Delay hiding suggestions to allow for clicks
                          setTimeout(() => {
                            setShowBrandSuggestions(false);
                          }, 200);
                        }}
                      />
                      
                      {showBrandSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                          {/* Show all brands when input is empty or show filtered brands */}
                          {(brandInput.trim() === '' ? brands.filter((brand: any) => brand.isActive) : brands
                            .filter((brand: any) => brand.isActive && brand.name.toLowerCase().includes(brandInput.toLowerCase())))
                            .map((brand: any) => {
                              const isSelected = form.getValues().brand === brand.name;
                              return (
                                <div 
                                  key={brand.id}
                                  className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                                  onClick={() => {
                                    form.setValue('brand', brand.name);
                                    setBrandInput(brand.name);
                                    setShowBrandSuggestions(false);
                                  }}
                                >
                                  <div className={`w-4 h-4 rounded border mr-2 flex items-center justify-center ${
                                    isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
                                  }`}>
                                    {isSelected && (
                                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                    )}
                                  </div>
                                  {brand.name}
                                </div>
                              );
                            })}
                            
                          {/* Add new brand option */}
                          {brandInput.trim() && !brands.some((brand: any) => 
                            brand.name.toLowerCase() === brandInput.toLowerCase()
                          ) && (
                            <div 
                              className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => {
                                // Set the brand value (will need to be created in brand management)
                                form.setValue('brand', brandInput);
                                setBrandInput(brandInput);
                                setShowBrandSuggestions(false);
                              }}
                            >
                              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              Add "{brandInput}" (create in brand management)
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Display selected brand */}
                    {form.getValues().brand && (
                      <div className="flex mt-2">
                        <div className="bg-gray-100 dark:bg-gray-700 text-sm rounded-full px-3 py-1 flex items-center">
                          {form.getValues().brand}
                          <button
                            type="button"
                            className="ml-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            onClick={() => {
                              form.setValue('brand', '');
                              setBrandInput('');
                            }}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="collections">Collections</Label>
                    <div className="relative">
                      <Input 
                        id="collections"
                        placeholder="e.g. Summer, Winter"
                        className="mt-1"
                        value={collectionInput}
                        onChange={(e) => {
                          setCollectionInput(e.target.value);
                          if (e.target.value.trim()) {
                            setShowCollectionSuggestions(true);
                          } else {
                            setShowCollectionSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          setShowCollectionSuggestions(true);
                        }}
                        onBlur={() => {
                          // Delay hiding suggestions to allow for clicks
                          setTimeout(() => {
                            setShowCollectionSuggestions(false);
                          }, 200);
                        }}
                      />
                      
                      {showCollectionSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-y-auto">
                          {/* Show all collections when input is empty or show filtered collections */}
                          {(collectionInput.trim() === '' ? collections : collections
                            .filter((collection: any) => collection.name.toLowerCase().includes(collectionInput.toLowerCase())))
                            .map((collection: any) => {
                              const isSelected = (form.getValues().collections || '').split(',').map(c => c.trim()).includes(collection.name);
                              return (
                                <div 
                                  key={collection.id}
                                  className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                                  onClick={() => {
                                    const currentCollections = form.getValues().collections || '';
                                    const collectionsArray = currentCollections.split(',').map(c => c.trim()).filter(Boolean);
                                    
                                    if (!collectionsArray.includes(collection.name)) {
                                      const newCollections = [...collectionsArray, collection.name].join(', ');
                                      form.setValue('collections', newCollections);
                                    }
                                    
                                    setCollectionInput('');
                                    setShowCollectionSuggestions(false);
                                  }}
                                >
                                  <div className={`w-4 h-4 rounded border mr-2 flex items-center justify-center ${
                                    isSelected ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
                                  }`}>
                                    {isSelected && (
                                      <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                      </svg>
                                    )}
                                  </div>
                                  {collection.name}
                                </div>
                              );
                            })}
                            
                          {/* Add new collection option */}
                          {collectionInput.trim() && !collections.some((collection: any) => 
                            collection.name.toLowerCase() === collectionInput.toLowerCase()
                          ) && (
                            <div 
                              className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => {
                                // Add to form value
                                const currentCollections = form.getValues().collections || '';
                                const collectionsArray = currentCollections.split(',').map(c => c.trim()).filter(Boolean);
                                const newCollections = [...collectionsArray, collectionInput].join(', ');
                                form.setValue('collections', newCollections);
                                
                                setCollectionInput('');
                                setShowCollectionSuggestions(false);
                              }}
                            >
                              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              Add "{collectionInput}"
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Display selected collections */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(form.watch('collections') || '')
                        .split(',')
                        .map(collection => collection.trim())
                        .filter(Boolean)
                        .map(collection => {
                          const collectionExists = collections?.some(c => 
                            c.name.toLowerCase() === collection.toLowerCase()
                          );
                          
                          return (
                            <div key={collection} className="flex flex-col">
                              <div 
                                className={`text-sm rounded-full px-3 py-1 flex items-center ${
                                  collectionExists 
                                    ? "bg-gray-100 dark:bg-gray-700" 
                                    : "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200"
                                }`}
                              >
                                {collection}
                                {!collectionExists && (
                                  <svg className="w-4 h-4 ml-1" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                  </svg>
                                )}
                                <button
                                  type="button"
                                  className="ml-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                                  onClick={() => {
                                    const currentCollections = form.getValues().collections || '';
                                    const collectionsArray = currentCollections.split(',').map(c => c.trim()).filter(c => c && c !== collection);
                                    form.setValue('collections', collectionsArray.join(', '));
                                  }}
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                              {!collectionExists && (
                                <div className="text-xs text-red-600 dark:text-red-400 mt-1 ml-1">
                                  Collection doesn't exist. <a href="/collections" className="underline hover:text-red-800 dark:hover:text-red-200">Create it here</a>
                                </div>
                              )}
                            </div>
                          );
                        })
                      }
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="tags">Tags</Label>
                    <div className="relative">
                      <Input 
                        id="tags"
                        placeholder="e.g. new, sale"
                        className="mt-1"
                        value={tagInput}
                        onChange={(e) => {
                          setTagInput(e.target.value);
                          if (e.target.value.trim()) {
                            setShowTagSuggestions(true);
                          } else {
                            setShowTagSuggestions(false);
                          }
                        }}
                        onFocus={() => {
                          if (tagInput.trim()) {
                            setShowTagSuggestions(true);
                          }
                        }}
                        onBlur={() => {
                          // Delay hiding suggestions to allow for clicks
                          setTimeout(() => {
                            setShowTagSuggestions(false);
                          }, 200);
                        }}
                      />
                      
                      {showTagSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg">
                          {availableTags
                            .filter(tag => tag.toLowerCase().includes(tagInput.toLowerCase()))
                            .slice(0, 5)
                            .map(tag => (
                              <div 
                                key={tag}
                                className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                onClick={() => {
                                  const currentTags = form.getValues().tags || '';
                                  const tagsArray = currentTags.split(',').map(t => t.trim()).filter(Boolean);
                                  
                                  if (!tagsArray.includes(tag)) {
                                    const newTags = [...tagsArray, tag].join(', ');
                                    form.setValue('tags', newTags);
                                  }
                                  
                                  setTagInput('');
                                  setShowTagSuggestions(false);
                                }}
                              >
                                {tag}
                              </div>
                            ))}
                            
                          {/* Add new tag option */}
                          {tagInput.trim() && !availableTags.some(tag => 
                            tag.toLowerCase() === tagInput.toLowerCase()
                          ) && (
                            <div 
                              className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => {
                                // Add the new tag to available tags
                                setAvailableTags([...availableTags, tagInput]);
                                
                                // Add to form value
                                const currentTags = form.getValues().tags || '';
                                const tagsArray = currentTags.split(',').map(t => t.trim()).filter(Boolean);
                                const newTags = [...tagsArray, tagInput].join(', ');
                                form.setValue('tags', newTags);
                                
                                setTagInput('');
                                setShowTagSuggestions(false);
                              }}
                            >
                              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                              Add "{tagInput}"
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    
                    {/* Display selected tags */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(form.getValues().tags || '')
                        .split(',')
                        .map(tag => tag.trim())
                        .filter(Boolean)
                        .map(tag => (
                          <div 
                            key={tag} 
                            className="bg-gray-100 dark:bg-gray-700 text-sm rounded-full px-3 py-1 flex items-center"
                          >
                            {tag}
                            <button
                              type="button"
                              className="ml-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                              onClick={() => {
                                const currentTags = form.getValues().tags || '';
                                const tagsArray = currentTags.split(',').map(t => t.trim()).filter(t => t && t !== tag);
                                form.setValue('tags', tagsArray.join(', '));
                              }}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                          </div>
                        ))
                      }
                    </div>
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