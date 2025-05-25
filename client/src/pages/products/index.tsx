import { useState, useRef, ChangeEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Editor } from "@tinymce/tinymce-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageSelectorDialog } from "@/components/ui/image-selector-dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Product } from "@/types";

// Define variant option schema
const variantOptionSchema = z.object({
  name: z.string().min(1, { message: "Variant option name is required" }),
  values: z.array(z.string()).min(1, { message: "At least one value is required" })
});

// Create a product form schema
const productFormSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  sku: z.string().min(3, { message: "SKU must be at least 3 characters" }),
  description: z.string().nullable().optional(),
  price: z.coerce.number().min(0.01, { message: "Price must be greater than 0" }),
  stockQuantity: z.coerce.number().int().min(0, { message: "Stock quantity must be a positive number" }),
  category: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  imageGallery: z.array(z.string()).optional(),
  isActive: z.boolean().default(true),
  hasVariants: z.boolean().default(false),
  variantOptions: z.array(variantOptionSchema).optional(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function Products() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [variantImages, setVariantImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageSelectorOpen, setImageSelectorOpen] = useState(false);
  const [currentVariantIndex, setCurrentVariantIndex] = useState<number | null>(null);
  
  // Set up form with validation
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      price: 0,
      stockQuantity: 0,
      category: "",
      imageUrl: "",
      imageGallery: [],
      hasVariants: false,
      variantOptions: [{ name: "", values: [""] }],
      isActive: true
    }
  });
  
  // Helper function to generate variant combinations
  const generateVariantCombinations = () => {
    const options = form.watch("variantOptions") || [];
    if (!options.length) return [];
    
    // Extract all values from each option
    const optionValues = options.map(option => option.values || []);
    if (optionValues.some(values => values.length === 0)) return [];
    
    // Generate all possible combinations
    const generateCombinations = (arrays: string[][], current: string[] = []): string[][] => {
      if (arrays.length === 0) return [current];
      
      const result: string[][] = [];
      const currentArray = arrays[0];
      const remainingArrays = arrays.slice(1);
      
      for (const value of currentArray) {
        result.push(...generateCombinations(remainingArrays, [...current, value]));
      }
      
      return result;
    };
    
    return generateCombinations(optionValues);
  };
  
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
  
  // Handle variant image selection dialog
  const openImageSelector = (variantIndex: number) => {
    setCurrentVariantIndex(variantIndex);
    setImageSelectorOpen(true);
  };

  // Handle image selection from dialog
  const handleImageSelected = (imageUrl: string) => {
    if (currentVariantIndex !== null) {
      const newVariantImages = [...variantImages];
      newVariantImages[currentVariantIndex] = imageUrl;
      setVariantImages(newVariantImages);
    }
  };
  
  // Legacy direct variant image upload (still used as fallback)
  const handleVariantImageUpload = (e: ChangeEvent<HTMLInputElement>, variantIndex: number) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = (event) => {
        if (event.target?.result) {
          const imageUrl = event.target.result as string;
          
          // Create a new array with the updated image at the specific index
          const newVariantImages = [...variantImages];
          newVariantImages[variantIndex] = imageUrl;
          
          setVariantImages(newVariantImages);
        }
      };
      
      reader.readAsDataURL(file);
    }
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
  
  // Product save mutation
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      // Include the variant images in the product data
      const productData = {
        ...data,
        variantImages: variantImages.length > 0 ? variantImages : undefined
      };
      return apiRequest("POST", "/api/products", productData);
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
      setVariantImages([]);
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
    <>
      <Header title="Product Management" showBorder>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline"
            className="hidden" // Hidden since we're focused on product creation
          >
            Back to Products
          </Button>
        </div>
      </Header>
      
      <main className="container py-6">
        <Card>
          <CardHeader>
            <CardTitle>Create New Product</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                    name="sku"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>SKU</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter product SKU" {...field} />
                        </FormControl>
                        <FormDescription>
                          Stock Keeping Unit - unique identifier for the product
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value || ""}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Clothing">Clothing</SelectItem>
                            <SelectItem value="Electronics">Electronics</SelectItem>
                            <SelectItem value="Home & Kitchen">Home & Kitchen</SelectItem>
                            <SelectItem value="Sports">Sports</SelectItem>
                            <SelectItem value="Beauty">Beauty</SelectItem>
                            <SelectItem value="Toys">Toys</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                            <Input 
                              type="number" 
                              min="0" 
                              step="0.01" 
                              className="pl-7"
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
                    name="stockQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Stock Quantity</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="0" 
                            step="1"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter product description" 
                            className="min-h-32"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="imageGallery"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Product Images</FormLabel>
                        <FormControl>
                          <div className="space-y-6">
                            {/* Main Image Preview */}
                            <div className="flex items-center gap-4">
                              <div className="relative w-32 h-32 border rounded-md overflow-hidden bg-gray-50 dark:bg-gray-800">
                                {uploadedImages.length > 0 && (
                                  <img
                                    src={form.watch('imageUrl') || uploadedImages[0]}
                                    alt="Main product"
                                    className="w-full h-full object-contain"
                                  />
                                )}
                                {uploadedImages.length === 0 && (
                                  <div className="flex items-center justify-center w-full h-full text-gray-400">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                  </div>
                                )}
                              </div>
                              <div className="space-y-2">
                                <h4 className="text-sm font-medium">Main Product Image</h4>
                                <p className="text-sm text-muted-foreground">
                                  {uploadedImages.length > 0 
                                    ? "Select an image to be the main product image"
                                    : "Upload images to select a main image"}
                                </p>
                                {uploadedImages.length > 0 && (
                                  <FormField
                                    control={form.control}
                                    name="imageUrl"
                                    render={({ field }) => (
                                      <FormItem>
                                        <Select 
                                          onValueChange={field.onChange}
                                          defaultValue={field.value || ""}>
                                          <FormControl>
                                            <SelectTrigger className="w-[180px]">
                                              <SelectValue placeholder="Select main image" />
                                            </SelectTrigger>
                                          </FormControl>
                                          <SelectContent>
                                            {uploadedImages.map((image, index) => (
                                              <SelectItem key={index} value={image}>
                                                Image {index + 1}
                                              </SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </FormItem>
                                    )}
                                  />
                                )}
                              </div>
                            </div>

                            {/* File Upload Area */}
                            <div 
                              className={`border border-dashed rounded-lg p-6 relative ${isDragging ? 'border-primary bg-primary/5' : ''}`}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDragging(true);
                              }}
                              onDragLeave={() => setIsDragging(false)}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setIsDragging(false);
                                
                                if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
                                
                                setIsUploading(true);
                                const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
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
                              }}
                            >
                              <div className="flex flex-col items-center justify-center space-y-2 text-center">
                                <div className="mb-2 mt-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                  </svg>
                                </div>
                                <div className="text-sm">
                                  <label htmlFor="file-upload" className="relative cursor-pointer bg-white dark:bg-gray-800 rounded-md font-medium text-primary hover:text-primary/80">
                                    <span>Click to upload</span>
                                    <input 
                                      id="file-upload"
                                      type="file"
                                      ref={fileInputRef}
                                      multiple
                                      accept="image/*"
                                      className="sr-only"
                                      onChange={handleFileChange}
                                    />
                                  </label>
                                  <span className="text-gray-500 dark:text-gray-400"> or drag and drop</span>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  PNG, JPG, GIF up to 10MB
                                </p>
                                {isUploading && (
                                  <div className="mt-2 flex items-center text-sm text-primary">
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Uploading...
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Image Gallery */}
                            {uploadedImages.length > 0 && (
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-sm font-medium">Uploaded Images ({uploadedImages.length})</h4>
                                  <div className="flex space-x-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => fileInputRef.current?.click()}
                                      disabled={isUploading}
                                    >
                                      {isUploading ? 'Uploading...' : 'Add Files'}
                                    </Button>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                                  {uploadedImages.map((image, index) => (
                                    <div key={index} className="relative aspect-square rounded-md overflow-hidden border group bg-gray-50 dark:bg-gray-800">
                                      <img src={image} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => form.setValue('imageUrl', image)}
                                          className="bg-white rounded-full p-1.5"
                                          title="Set as main image"
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                          </svg>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => removeImage(index)}
                                          className="bg-white rounded-full p-1.5"
                                          title="Remove image"
                                        >
                                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                          </svg>
                                        </button>
                                      </div>
                                      {form.watch('imageUrl') === image && (
                                        <div className="absolute top-2 left-2 bg-primary text-white text-xs px-1.5 py-0.5 rounded-md">
                                          Main
                                        </div>
                                      )}
                                    </div>
                                  ))}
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
                    name="hasVariants"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2 flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel>Product Variants</FormLabel>
                          <FormDescription>
                            Enable if this product has multiple variants (size, color, etc.)
                          </FormDescription>
                        </div>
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
                
                {form.watch("hasVariants") && (
                  <div className="border rounded-lg p-4 space-y-4">
                    <h3 className="text-base font-medium">Configure Variants</h3>
                    <p className="text-sm text-muted-foreground">
                      Define options like size, color, material, etc.
                    </p>
                    
                    <div className="space-y-4">
                      {form.watch("variantOptions")?.map((option, optionIndex) => (
                        <div key={optionIndex} className="border rounded-md p-4 space-y-4">
                          <div className="flex items-center justify-between">
                            <Input
                              placeholder="Option name (e.g., Size, Color)"
                              value={option.name}
                              onChange={(e) => {
                                const currentOptions = form.getValues("variantOptions") || [];
                                currentOptions[optionIndex].name = e.target.value;
                                form.setValue("variantOptions", [...currentOptions]);
                              }}
                              className="max-w-xs"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const currentOptions = form.getValues("variantOptions") || [];
                                form.setValue("variantOptions", currentOptions.filter((_, i) => i !== optionIndex));
                              }}
                            >
                              Remove Option
                            </Button>
                          </div>
                          
                          <div className="space-y-2">
                            <Label>Values</Label>
                            {option.values?.map((value, valueIndex) => (
                              <div key={valueIndex} className="flex items-center gap-2">
                                <Input
                                  placeholder="Option value (e.g., Small, Red)"
                                  value={value}
                                  onChange={(e) => {
                                    const currentOptions = form.getValues("variantOptions") || [];
                                    if (currentOptions[optionIndex].values) {
                                      currentOptions[optionIndex].values[valueIndex] = e.target.value;
                                      form.setValue("variantOptions", [...currentOptions]);
                                    }
                                  }}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const currentOptions = form.getValues("variantOptions") || [];
                                    const currentValues = currentOptions[optionIndex].values || [];
                                    
                                    currentOptions[optionIndex].values = 
                                      currentValues.filter((_, i) => i !== valueIndex);
                                    
                                    form.setValue("variantOptions", [...currentOptions]);
                                  }}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                            
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const currentOptions = form.getValues("variantOptions") || [];
                                const currentValues = currentOptions[optionIndex].values || [];
                                
                                currentOptions[optionIndex].values = [...currentValues, ""];
                                form.setValue("variantOptions", [...currentOptions]);
                              }}
                            >
                              Add Value
                            </Button>
                          </div>
                        </div>
                      ))}
                      
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          const currentOptions = form.getValues("variantOptions") || [];
                          form.setValue("variantOptions", [
                            ...currentOptions,
                            { name: "", values: [""] }
                          ]);
                        }}
                      >
                        Add Option
                      </Button>
                    </div>
                    
                    {form.watch("variantOptions")?.length > 0 && generateVariantCombinations().length > 0 && (
                      <div className="border-t pt-4 mt-4">
                        <h4 className="text-sm font-medium mb-2">Generated Variants</h4>
                        <div className="max-h-60 overflow-y-auto border rounded-md">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                              <tr>
                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                  Variant
                                </th>
                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                  Price
                                </th>
                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                  Stock
                                </th>
                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                  SKU
                                </th>
                                <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                  Image
                                </th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                              {generateVariantCombinations().map((variant, index) => (
                                <tr key={index}>
                                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                                    {variant.join(' / ')}
                                  </td>
                                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                                    <div className="relative w-24">
                                      <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                                      <Input 
                                        type="number" 
                                        placeholder={`${form.watch('price')}`}
                                        className="pl-7"
                                        min="0"
                                        step="0.01"
                                      />
                                    </div>
                                  </td>
                                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                                    <Input 
                                      type="number" 
                                      placeholder="0"
                                      className="w-20"
                                      min="0"
                                      step="1"
                                    />
                                  </td>
                                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                                    <Input 
                                      placeholder={`${form.watch('sku')}-${index + 1}`}
                                      className="w-32"
                                    />
                                  </td>
                                  <td className="px-4 py-2 whitespace-nowrap text-sm">
                                    <div className="flex items-center">
                                      <Button 
                                        type="button" 
                                        variant="outline" 
                                        size="sm"
                                        className="p-0 h-10 w-10 flex items-center justify-center"
                                        onClick={() => openImageSelector(index)}
                                      >
                                        {variantImages[index] ? (
                                          <img 
                                            src={variantImages[index]} 
                                            alt=""
                                            className="h-full w-full object-cover rounded-sm"
                                          />
                                        ) : (
                                          <svg 
                                            xmlns="http://www.w3.org/2000/svg" 
                                            className="h-5 w-5 text-gray-400"
                                            fill="none" 
                                            viewBox="0 0 24 24" 
                                            stroke="currentColor"
                                          >
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                          </svg>
                                        )}
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="md:col-span-2 flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel>Active Status</FormLabel>
                        <FormDescription>
                          Product will be visible to customers if active
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end gap-2">
                  <Button 
                    type="submit"
                    disabled={addProductMutation.isPending}
                  >
                    {addProductMutation.isPending ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Saving...
                      </>
                    ) : (
                      "Save Product"
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>

      {/* Image Selector Dialog for Variants */}
      <ImageSelectorDialog
        open={imageSelectorOpen}
        onOpenChange={setImageSelectorOpen}
        onImageSelected={handleImageSelected}
        existingImages={uploadedImages}
        title="Select Variant Image"
      />
    </>
  );
}