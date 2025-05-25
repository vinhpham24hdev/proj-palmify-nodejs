import { useState, useRef, ChangeEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
  sku: z.string().min(3, { message: "SKU must be at least 3 characters" }).optional(),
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
  type: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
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

export default function AddProduct() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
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
  
  // Set up form with validation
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
      type: "",
      vendor: "",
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
  
  // Handle file uploads for product images
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    const files = Array.from(e.target.files);
    const newImages: string[] = [];
    
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          newImages.push(event.target.result.toString());
          
          if (newImages.length === files.length) {
            setUploadedImages(prev => [...prev, ...newImages]);
            form.setValue('imageGallery', [...uploadedImages, ...newImages]);
            setIsUploading(false);
          }
        }
      };
      reader.readAsDataURL(file);
    });
    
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
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      
      toast({
        title: "Product added",
        description: "The product has been added successfully",
      });
      
      // Reset form and related states
      form.reset();
      setUploadedImages([]);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add product: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Handle form submission
  function onSubmit(data: ProductFormValues) {
    addProductMutation.mutate(data);
  }
  
  return (
    <div className="p-6">
      <div className="border-b pb-3 flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-medium">Add New Product</h1>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline"
            onClick={() => window.history.back()}
          >
            Cancel
          </Button>
          <Button 
            onClick={form.handleSubmit(onSubmit)}
            disabled={addProductMutation.isPending}
          >
            {addProductMutation.isPending ? "Saving..." : "Save"}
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
                    <img src={image} alt={`Product variant ${index + 1}`} className="object-cover w-full h-full" />
                  </div>
                ))}
                <div 
                  className="relative aspect-square rounded-md border border-dashed flex items-center justify-center cursor-pointer"
                  onClick={() => {
                    setShowImageSelector(false);
                    fileInputRef.current?.click();
                  }}
                >
                  <span className="text-gray-500 dark:text-gray-400">Upload More</span>
                </div>
                <div 
                  className="relative aspect-square rounded-md border border-dashed flex items-center justify-center cursor-pointer"
                  onClick={() => {
                    setVariantImage(currentVariantIndex, null);
                    setShowImageSelector(false);
                  }}
                >
                  <span className="text-gray-500 dark:text-gray-400">Clear Selection</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-6">
            <div className="space-y-6">
              {/* Basic Info */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Basic Info</h2>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Enter product name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Describe your product" 
                              className="min-h-[120px]"
                              {...field}
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Media */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Media</h2>
                  <div className="mb-4">
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                    />
                    <div 
                      className="border-2 border-dashed border-gray-300 rounded-md p-6 text-center cursor-pointer"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                        {isUploading ? 'Uploading...' : 'Drag and drop files or click to upload'}
                      </p>
                    </div>
                  </div>
                  
                  {uploadedImages.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-medium">Uploaded Images</h3>
                        <FormField
                          control={form.control}
                          name="imageUrl"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormLabel className="text-sm font-normal">Set featured image</FormLabel>
                              <FormControl>
                                <Select
                                  value={field.value || ''}
                                  onValueChange={(value) => field.onChange(value)}
                                >
                                  <SelectTrigger className="w-[180px]">
                                    <SelectValue placeholder="Select image" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {uploadedImages.map((image, index) => (
                                      <SelectItem key={index} value={image}>
                                        Image {index + 1}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {uploadedImages.map((image, index) => (
                          <div key={index} className="relative aspect-square rounded-md overflow-hidden group">
                            <img src={image} alt={`Product ${index + 1}`} className="object-cover w-full h-full" />
                            <div className="absolute inset-0 bg-black bg-opacity-50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <button
                                type="button"
                                onClick={() => removeImage(index)}
                                className="bg-red-500 text-white p-1 rounded-full"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            </div>
                            {form.getValues().imageUrl === image && (
                              <div className="absolute top-2 left-2 bg-primary text-white text-xs px-2 py-1 rounded-md">
                                Featured
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
              
              {/* Pricing */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Pricing</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="price"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price (HK$)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                              <Input className="pl-10" type="number" step="0.01" min="0" {...field} />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="comparePrice"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Compare-at price (HK$)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                              <Input 
                                className="pl-10" 
                                type="number" 
                                step="0.01" 
                                min="0" 
                                {...field} 
                                value={field.value === null ? '' : field.value}
                                onChange={(e) => {
                                  const value = e.target.value === '' ? null : parseFloat(e.target.value);
                                  field.onChange(value);
                                }}
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Customers will see the compare-at price as a discounted price
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="costPerItem"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Cost per item (HK$)</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                              <Input 
                                className="pl-10" 
                                type="number" 
                                step="0.01" 
                                min="0" 
                                {...field} 
                                value={field.value === null ? '' : field.value}
                                onChange={(e) => {
                                  const value = e.target.value === '' ? null : parseFloat(e.target.value);
                                  field.onChange(value);
                                }}
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            Customers won't see this
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="chargeTax"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 rounded-md border">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Charge tax on this product</FormLabel>
                            <FormDescription>
                              Tax will be calculated at checkout
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Inventory */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Inventory</h2>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="sku"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>SKU (Stock Keeping Unit)</FormLabel>
                          <FormControl>
                            <Input placeholder="SKU-12345" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="trackQuantity"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 rounded-md border">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel>Track quantity</FormLabel>
                            <FormDescription>
                              Keep track of inventory and automatically stop selling when out of stock
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />
                    
                    {form.watch('trackQuantity') && (
                      <>
                        <FormField
                          control={form.control}
                          name="stockQuantity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Quantity</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" step="1" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="continueSelling"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-4 rounded-md border">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>Continue selling when out of stock</FormLabel>
                                <FormDescription>
                                  Allow customers to purchase this product when it's out of stock
                                </FormDescription>
                              </div>
                            </FormItem>
                          )}
                        />
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
              
              {/* Variants */}
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-medium">Variants</h2>
                    <FormField
                      control={form.control}
                      name="hasVariants"
                      render={({ field }) => (
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormLabel>This product has multiple options</FormLabel>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={(checked) => {
                                field.onChange(checked);
                                if (!checked) {
                                  setVariantOptions([]);
                                  setGeneratedVariants([]);
                                  form.setValue('variantOptions', []);
                                  form.setValue('variants', []);
                                }
                              }}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {form.watch('hasVariants') && (
                    <div className="space-y-6">
                      <div className="border rounded-md p-4">
                        <h3 className="font-medium mb-2">Options</h3>
                        
                        {variantOptions.length > 0 && (
                          <div className="space-y-2 mb-4">
                            {variantOptions.map((option, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-md">
                                <div>
                                  <div className="font-medium">{option.name}</div>
                                  <div className="text-sm text-gray-500 dark:text-gray-400">
                                    {option.values.join(', ')}
                                  </div>
                                </div>
                                <Button 
                                  variant="ghost" 
                                  size="sm"
                                  onClick={() => removeVariantOption(index)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </Button>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={() => setShowVariantForm(!showVariantForm)}
                        >
                          {showVariantForm ? 'Cancel' : 'Add option'}
                        </Button>
                        
                        {showVariantForm && (
                          <div className="mt-4 space-y-4">
                            <div className="space-y-2">
                              <Label htmlFor="optionName">Option name (e.g., Size, Color)</Label>
                              <Input
                                id="optionName"
                                value={optionName}
                                onChange={(e) => setOptionName(e.target.value)}
                                placeholder="Size"
                              />
                            </div>
                            
                            <div className="space-y-2">
                              <Label htmlFor="optionValues">Option values (comma-separated)</Label>
                              <Input
                                id="optionValues"
                                value={optionValues}
                                onChange={(e) => setOptionValues(e.target.value)}
                                placeholder="Small, Medium, Large"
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
                      </div>
                      
                      {generatedVariants.length > 0 && (
                        <div className="border rounded-md p-4">
                          <h3 className="font-medium mb-4">Variants</h3>
                          
                          <div className="space-y-4">
                            {generatedVariants.map((variant, index) => (
                              <div key={variant.id} className="border rounded-md p-4">
                                <div className="flex justify-between items-start mb-4">
                                  <div>
                                    <h4 className="font-medium">Variant {index + 1}</h4>
                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                      {Object.entries(variant.options).map(([name, value]) => (
                                        <span key={name} className="mr-2">
                                          {name}: <span className="font-medium">{value}</span>
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => confirmDeleteVariant(index)}
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                    </svg>
                                  </Button>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div>
                                    <Label>Price (HK$)</Label>
                                    <div className="relative">
                                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                                      <Input
                                        className="pl-10"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={variant.price || ''}
                                        onChange={(e) => {
                                          const updatedVariants = [...generatedVariants];
                                          updatedVariants[index].price = e.target.value === '' ? null : parseFloat(e.target.value);
                                          setGeneratedVariants(updatedVariants);
                                          form.setValue('variants', updatedVariants);
                                        }}
                                      />
                                    </div>
                                  </div>
                                  
                                  <div>
                                    <Label>Compare at price (HK$)</Label>
                                    <div className="relative">
                                      <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">HK$</span>
                                      <Input
                                        className="pl-10"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={variant.comparePrice || ''}
                                        onChange={(e) => {
                                          const updatedVariants = [...generatedVariants];
                                          updatedVariants[index].comparePrice = e.target.value === '' ? null : parseFloat(e.target.value);
                                          setGeneratedVariants(updatedVariants);
                                          form.setValue('variants', updatedVariants);
                                        }}
                                      />
                                    </div>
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
                                    />
                                  </div>
                                  
                                  <div>
                                    <Label>Quantity</Label>
                                    <Input
                                      type="number"
                                      min="0"
                                      step="1"
                                      value={variant.stockQuantity || ''}
                                      onChange={(e) => {
                                        const updatedVariants = [...generatedVariants];
                                        updatedVariants[index].stockQuantity = e.target.value === '' ? null : parseInt(e.target.value);
                                        setGeneratedVariants(updatedVariants);
                                        form.setValue('variants', updatedVariants);
                                      }}
                                    />
                                  </div>
                                </div>
                                
                                <div className="mt-4">
                                  <Label>Image</Label>
                                  <div className="mt-2 flex items-center gap-4">
                                    {variant.imageUrl ? (
                                      <div className="relative w-16 h-16 rounded-md overflow-hidden">
                                        <img src={variant.imageUrl} alt="Variant" className="object-cover w-full h-full" />
                                        <button
                                          type="button"
                                          onClick={() => setVariantImage(index, null)}
                                          className="absolute top-0 right-0 bg-red-500 text-white p-1 rounded-bl-md"
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                    ) : (
                                      <div className="w-16 h-16 border border-dashed rounded-md flex items-center justify-center">
                                        <svg className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                      </div>
                                    )}
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => openImageSelector(index)}
                                    >
                                      {variant.imageUrl ? 'Change Image' : 'Add Image'}
                                    </Button>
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
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Status</h2>
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Product status</FormLabel>
                        <Select 
                          value={field.value} 
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Active products are available for purchase
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              {/* Organization */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Product Organization</h2>
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select 
                            value={field.value || ''} 
                            onValueChange={field.onChange}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="clothing">Clothing</SelectItem>
                              <SelectItem value="electronics">Electronics</SelectItem>
                              <SelectItem value="home">Home & Garden</SelectItem>
                              <SelectItem value="sports">Sports & Outdoors</SelectItem>
                              <SelectItem value="beauty">Beauty & Personal Care</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product type</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., T-shirts, Shoes" 
                              {...field}
                              value={field.value || ''}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="vendor"
                      render={({ field }) => (
                        <FormItem className="relative">
                          <FormLabel>Vendor</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="e.g., Nike, Apple" 
                              {...field}
                              value={field.value || ''}
                              onChange={(e) => {
                                field.onChange(e.target.value);
                                setVendorInput(e.target.value);
                                if (e.target.value) {
                                  setShowVendorSuggestions(true);
                                } else {
                                  setShowVendorSuggestions(false);
                                }
                              }}
                              onFocus={() => {
                                if (vendorInput) setShowVendorSuggestions(true);
                              }}
                              onBlur={() => {
                                // Delay hiding suggestions to allow for click events
                                setTimeout(() => setShowVendorSuggestions(false), 200);
                              }}
                            />
                          </FormControl>
                          
                          {showVendorSuggestions && (
                            <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-auto">
                              {availableVendors
                                .filter(vendor => vendor.toLowerCase().includes(vendorInput.toLowerCase()))
                                .map((vendor, index) => (
                                  <div 
                                    key={index}
                                    className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                    onClick={() => {
                                      field.onChange(vendor);
                                      setVendorInput(vendor);
                                      setShowVendorSuggestions(false);
                                    }}
                                  >
                                    {vendor}
                                  </div>
                                ))}
                              {vendorInput && !availableVendors.some(v => v.toLowerCase() === vendorInput.toLowerCase()) && (
                                <div 
                                  className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer text-primary"
                                  onClick={() => {
                                    const updatedVendors = [...availableVendors, vendorInput];
                                    setAvailableVendors(updatedVendors);
                                    field.onChange(vendorInput);
                                    setShowVendorSuggestions(false);
                                  }}
                                >
                                  Add "{vendorInput}"
                                </div>
                              )}
                            </div>
                          )}
                          
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="tags"
                      render={({ field }) => (
                        <FormItem className="relative">
                          <FormLabel>Tags</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Enter tags (comma-separated)" 
                              {...field}
                              value={field.value || ''}
                              onChange={(e) => {
                                field.onChange(e.target.value);
                                setTagInput(e.target.value);
                                if (e.target.value) {
                                  setShowTagSuggestions(true);
                                } else {
                                  setShowTagSuggestions(false);
                                }
                              }}
                              onFocus={() => {
                                if (tagInput) setShowTagSuggestions(true);
                              }}
                              onBlur={() => {
                                // Delay hiding suggestions to allow for click events
                                setTimeout(() => setShowTagSuggestions(false), 200);
                              }}
                            />
                          </FormControl>
                          
                          {showTagSuggestions && (
                            <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 border rounded-md shadow-lg max-h-60 overflow-auto">
                              {availableTags
                                .filter(tag => tag.toLowerCase().includes(tagInput.toLowerCase()))
                                .map((tag, index) => (
                                  <div 
                                    key={index}
                                    className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                    onClick={() => {
                                      // If there are already tags, append with comma
                                      const currentTags = field.value ? field.value.split(',').map(t => t.trim()).filter(t => t) : [];
                                      const updatedTags = [...new Set([...currentTags, tag])].join(', ');
                                      field.onChange(updatedTags);
                                      setTagInput('');
                                      setShowTagSuggestions(false);
                                    }}
                                  >
                                    {tag}
                                  </div>
                                ))}
                              {tagInput && !availableTags.some(t => t.toLowerCase() === tagInput.toLowerCase()) && (
                                <div 
                                  className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer text-primary"
                                  onClick={() => {
                                    const updatedTags = [...availableTags, tagInput];
                                    setAvailableTags(updatedTags);
                                    
                                    // If there are already tags, append with comma
                                    const currentTags = field.value ? field.value.split(',').map(t => t.trim()).filter(t => t) : [];
                                    const newTagsList = [...new Set([...currentTags, tagInput])].join(', ');
                                    field.onChange(newTagsList);
                                    
                                    setTagInput('');
                                    setShowTagSuggestions(false);
                                  }}
                                >
                                  Add "{tagInput}"
                                </div>
                              )}
                            </div>
                          )}
                          
                          <FormDescription>
                            Separate with commas to add multiple tags
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Theme template */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Theme Template</h2>
                  <FormField
                    control={form.control}
                    name="themeTemplate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Theme template</FormLabel>
                        <Select 
                          value={field.value || 'Default product'} 
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select template" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Default product">Default product</SelectItem>
                            <SelectItem value="Featured product">Featured product</SelectItem>
                            <SelectItem value="Sale product">Sale product</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormDescription>
                          Controls how this product is displayed on your site
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}