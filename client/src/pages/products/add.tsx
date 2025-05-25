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
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M19 12H5M12 19V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <h1 className="text-lg font-medium">Add product</h1>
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
                    <img 
                      src={image} 
                      alt={`Gallery image ${index}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
                <div 
                  className="relative aspect-square rounded-md overflow-hidden border cursor-pointer bg-gray-50 dark:bg-gray-900 flex items-center justify-center"
                  onClick={() => {
                    setVariantImage(currentVariantIndex, null);
                    setShowImageSelector(false);
                  }}
                >
                  <span className="text-sm text-gray-500">No Image</span>
                </div>
              </div>
            </div>
            <div className="p-4 border-t flex justify-end">
              <Button 
                variant="outline"
                onClick={() => setShowImageSelector(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left column */}
            <div className="lg:col-span-2 space-y-6">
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
                          <FormLabel>Product name</FormLabel>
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
                              placeholder="Enter product description" 
                              className="resize-y min-h-32" 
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
                  
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      multiple
                      className="hidden"
                      ref={fileInputRef}
                    />
                    
                    <div className="border-2 border-dashed rounded-md p-6 text-center">
                      {uploadedImages.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                          {uploadedImages.map((image, index) => (
                            <div key={index} className="relative aspect-square rounded-md overflow-hidden group">
                              <img 
                                src={image} 
                                alt={`Gallery image ${index}`}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  className="p-1 bg-white rounded-full"
                                  onClick={() => form.setValue('imageUrl', image)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M5 8l5 5 5-5z" />
                                  </svg>
                                </button>
                                <button
                                  type="button"
                                  className="p-1 bg-white rounded-full"
                                  onClick={() => removeImage(index)}
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                  </svg>
                                </button>
                              </div>
                              {form.getValues().imageUrl === image && (
                                <div className="absolute top-0 left-0 p-1 bg-primary text-white text-xs">
                                  Main
                                </div>
                              )}
                            </div>
                          ))}
                          <div 
                            className="aspect-square rounded-md border-2 border-dashed flex items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900"
                            onClick={() => fileInputRef.current?.click()}
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                            </svg>
                          </div>
                        </div>
                      ) : (
                        <div 
                          className="cursor-pointer"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                          </svg>
                          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            {isUploading ? "Uploading..." : "Drag and drop files here or click to upload"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              {/* Pricing */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Pricing</h2>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                  HK$
                                </span>
                                <Input
                                  type="number"
                                  placeholder="0.00"
                                  step="0.01"
                                  className="pl-12"
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="comparePrice"
                        render={({ field: { value, onChange, ...field } }) => (
                          <FormItem>
                            <FormLabel>Compare-at price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                  HK$
                                </span>
                                <Input
                                  type="number"
                                  placeholder="0.00"
                                  step="0.01"
                                  className="pl-12"
                                  value={value === null ? '' : value}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    onChange(val === '' ? null : parseFloat(val));
                                  }}
                                  {...field}
                                />
                              </div>
                            </FormControl>
                            <FormDescription>
                              To show a reduced price, set this higher than the price.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="costPerItem"
                      render={({ field: { value, onChange, ...field } }) => (
                        <FormItem>
                          <FormLabel>Cost per item</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                                HK$
                              </span>
                              <Input
                                type="number"
                                placeholder="0.00"
                                step="0.01"
                                className="pl-12"
                                value={value === null ? '' : value}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  onChange(val === '' ? null : parseFloat(val));
                                }}
                                {...field}
                              />
                            </div>
                          </FormControl>
                          <FormDescription>
                            This won't be shown to customers.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="chargeTax"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Charge tax on this product</FormLabel>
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
                            <Input placeholder="Enter SKU" {...field} value={field.value || ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="trackQuantity"
                      render={({ field }) => (
                        <FormItem className="flex items-center gap-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0">Track quantity</FormLabel>
                        </FormItem>
                      )}
                    />
                    
                    {form.watch('trackQuantity') && (
                      <div className="space-y-4 pl-6 pt-2">
                        <FormField
                          control={form.control}
                          name="stockQuantity"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Available quantity</FormLabel>
                              <FormControl>
                                <Input type="number" min="0" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="continueSelling"
                          render={({ field }) => (
                            <FormItem className="flex items-center gap-2">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel className="!mt-0">Continue selling when out of stock</FormLabel>
                            </FormItem>
                          )}
                        />
                      </div>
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
                        <FormItem className="flex items-center space-x-2 !mt-0">
                          <FormLabel>This product has variants</FormLabel>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  {form.watch('hasVariants') && (
                    <div className="space-y-6">
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="optionName">Option name</Label>
                            <Input
                              id="optionName"
                              placeholder="e.g. Size, Color, Material"
                              value={optionName}
                              onChange={(e) => setOptionName(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label htmlFor="optionValues">Option values</Label>
                            <Input
                              id="optionValues"
                              placeholder="e.g. Small, Medium, Large"
                              value={optionValues}
                              onChange={(e) => setOptionValues(e.target.value)}
                            />
                            <p className="text-xs text-gray-500 mt-1">
                              Separate values with commas
                            </p>
                          </div>
                        </div>
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={addVariantOption}
                          disabled={!optionName || !optionValues}
                        >
                          Add Option
                        </Button>
                      </div>
                      
                      {/* Variant options list */}
                      {variantOptions.length > 0 && (
                        <div>
                          <h3 className="font-medium mb-2">Options</h3>
                          <div className="space-y-2">
                            {variantOptions.map((option, index) => (
                              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-md">
                                <div>
                                  <p className="font-medium">{option.name}</p>
                                  <p className="text-sm text-gray-500">
                                    {option.values.join(', ')}
                                  </p>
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
                        </div>
                      )}
                      
                      {/* Generated variants */}
                      {generatedVariants.length > 0 && (
                        <div className="mt-6">
                          <h3 className="font-medium mb-2">Variants</h3>
                          <div className="border rounded-md overflow-hidden">
                            <div className="grid grid-cols-6 gap-4 p-3 bg-gray-100 dark:bg-gray-800 text-sm font-medium">
                              <div className="col-span-2">Variant</div>
                              <div>Price</div>
                              <div>SKU</div>
                              <div>Quantity</div>
                              <div>Image</div>
                            </div>
                            <div className="divide-y">
                              {generatedVariants.map((variant, index) => (
                                <div key={index} className="grid grid-cols-6 gap-4 p-3 items-center">
                                  <div className="col-span-2">
                                    <div className="flex items-center justify-between">
                                      <div>
                                        {Object.entries(variant.options).map(([name, value]) => (
                                          <div key={name}>
                                            <span className="font-medium">{name}:</span> {value}
                                          </div>
                                        ))}
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => confirmDeleteVariant(index)}
                                        className="h-8 w-8 p-0"
                                      >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                        </svg>
                                      </Button>
                                    </div>
                                  </div>
                                  <div>
                                    <div className="relative">
                                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-500 text-xs">
                                        HK$
                                      </span>
                                      <Input
                                        type="number"
                                        step="0.01"
                                        className="pl-8 h-8 text-sm"
                                        value={variant.price || 0}
                                        onChange={(e) => {
                                          const updatedVariants = [...generatedVariants];
                                          updatedVariants[index].price = parseFloat(e.target.value);
                                          setGeneratedVariants(updatedVariants);
                                          form.setValue('variants', updatedVariants);
                                        }}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Input
                                      className="h-8 text-sm"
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
                                    <Input
                                      type="number"
                                      className="h-8 text-sm"
                                      value={variant.stockQuantity || 0}
                                      onChange={(e) => {
                                        const updatedVariants = [...generatedVariants];
                                        updatedVariants[index].stockQuantity = parseInt(e.target.value);
                                        setGeneratedVariants(updatedVariants);
                                        form.setValue('variants', updatedVariants);
                                      }}
                                    />
                                  </div>
                                  <div>
                                    <button
                                      type="button"
                                      className="w-10 h-10 flex items-center justify-center rounded-md border overflow-hidden"
                                      onClick={() => openImageSelector(index)}
                                    >
                                      {variant.imageUrl ? (
                                        <img
                                          src={variant.imageUrl}
                                          alt="Variant"
                                          className="w-full h-full object-cover"
                                        />
                                      ) : (
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                        </svg>
                                      )}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            
            {/* Right column */}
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
                        <FormControl>
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                          >
                            <SelectTrigger className="w-full">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="active">Active</SelectItem>
                              <SelectItem value="draft">Draft</SelectItem>
                              <SelectItem value="archived">Archived</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
              
              {/* Publishing */}
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-medium mb-4">Publishing</h2>
                  
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="themeTemplate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Theme template</FormLabel>
                          <FormControl>
                            <Select
                              value={field.value || "Default product"}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select template" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Default product">Default product</SelectItem>
                                <SelectItem value="Featured product">Featured product</SelectItem>
                                <SelectItem value="Sale product">Sale product</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormDescription>
                            Controls how this product is displayed on your storefront
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </CardContent>
              </Card>
              
              {/* Product Organization */}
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
                          <FormControl>
                            <Select
                              value={field.value || ""}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                <SelectItem value="clothing">Clothing</SelectItem>
                                <SelectItem value="electronics">Electronics</SelectItem>
                                <SelectItem value="home">Home & Garden</SelectItem>
                                <SelectItem value="beauty">Beauty</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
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
                            <Select
                              value={field.value || ""}
                              onValueChange={field.onChange}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select product type" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="none">None</SelectItem>
                                <SelectItem value="physical">Physical</SelectItem>
                                <SelectItem value="digital">Digital</SelectItem>
                                <SelectItem value="service">Service</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="vendor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendor</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                placeholder="Enter vendor"
                                value={field.value || vendorInput}
                                onChange={(e) => {
                                  setVendorInput(e.target.value);
                                  if (e.target.value) {
                                    setShowVendorSuggestions(true);
                                  } else {
                                    setShowVendorSuggestions(false);
                                  }
                                }}
                                onFocus={() => {
                                  if (vendorInput) {
                                    setShowVendorSuggestions(true);
                                  }
                                }}
                                onBlur={() => {
                                  // Delay hiding to allow clicks on suggestions
                                  setTimeout(() => {
                                    setShowVendorSuggestions(false);
                                  }, 200);
                                }}
                              />
                              {showVendorSuggestions && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 shadow-lg rounded-md border overflow-hidden">
                                  <div className="max-h-60 overflow-y-auto">
                                    {availableVendors.filter(v => 
                                      v.toLowerCase().includes(vendorInput.toLowerCase())
                                    ).map((vendor, index) => (
                                      <div
                                        key={index}
                                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                        onClick={() => {
                                          field.onChange(vendor);
                                          setVendorInput("");
                                          setShowVendorSuggestions(false);
                                        }}
                                      >
                                        {vendor}
                                      </div>
                                    ))}
                                    {vendorInput && !availableVendors.some(v => 
                                      v.toLowerCase() === vendorInput.toLowerCase()
                                    ) && (
                                      <div
                                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer text-primary"
                                        onClick={() => {
                                          field.onChange(vendorInput);
                                          setAvailableVendors(prev => [...prev, vendorInput]);
                                          setVendorInput("");
                                          setShowVendorSuggestions(false);
                                        }}
                                      >
                                        Add "{vendorInput}"
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="tags"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Tags</FormLabel>
                          <FormControl>
                            <div className="relative">
                              <Input
                                placeholder="Enter tags"
                                value={field.value || tagInput}
                                onChange={(e) => {
                                  setTagInput(e.target.value);
                                  if (e.target.value) {
                                    setShowTagSuggestions(true);
                                  } else {
                                    setShowTagSuggestions(false);
                                  }
                                }}
                                onFocus={() => {
                                  if (tagInput) {
                                    setShowTagSuggestions(true);
                                  }
                                }}
                                onBlur={() => {
                                  // Delay hiding to allow clicks on suggestions
                                  setTimeout(() => {
                                    setShowTagSuggestions(false);
                                  }, 200);
                                }}
                              />
                              {showTagSuggestions && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 shadow-lg rounded-md border overflow-hidden">
                                  <div className="max-h-60 overflow-y-auto">
                                    {availableTags.filter(tag => 
                                      tag.toLowerCase().includes(tagInput.toLowerCase())
                                    ).map((tag, index) => (
                                      <div
                                        key={index}
                                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                        onClick={() => {
                                          field.onChange(tag);
                                          setTagInput("");
                                          setShowTagSuggestions(false);
                                        }}
                                      >
                                        {tag}
                                      </div>
                                    ))}
                                    {tagInput && !availableTags.some(tag => 
                                      tag.toLowerCase() === tagInput.toLowerCase()
                                    ) && (
                                      <div
                                        className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer text-primary"
                                        onClick={() => {
                                          field.onChange(tagInput);
                                          setAvailableTags(prev => [...prev, tagInput]);
                                          setTagInput("");
                                          setShowTagSuggestions(false);
                                        }}
                                      >
                                        Add "{tagInput}"
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </FormControl>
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
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
}