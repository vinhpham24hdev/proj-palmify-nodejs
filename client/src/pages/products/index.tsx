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
  longDescription: z.string().nullable().optional(),
  price: z.coerce.number().min(0.01, { message: "Price must be greater than 0" }),
  salePrice: z.coerce.number().min(0).nullable().optional(),
  costPrice: z.coerce.number().min(0).nullable().optional(),
  trackInventory: z.boolean().default(true),
  allowBackorders: z.boolean().default(false),
  stockQuantity: z.coerce.number().int().min(0, { message: "Stock quantity must be a positive number" }),
  lowStockThreshold: z.coerce.number().int().min(0).nullable().optional(),
  barcode: z.string().nullable().optional(),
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
  
  // State for uploaded images
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [variantImages, setVariantImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [imageSelectorOpen, setImageSelectorOpen] = useState(false);
  const [currentVariantIndex, setCurrentVariantIndex] = useState<number | null>(null);
  
  // Helper function to generate variant combinations
  const generateVariantCombinations = () => {
    const options = form.watch("variantOptions") || [];
    if (!options.length) return [];
    
    // Filter out empty options or those with no values
    const validOptions = options.filter(option => 
      option.name && option.values && option.values.length > 0 && 
      option.values.some(value => value.trim() !== "")
    );
    
    if (!validOptions.length) return [];
    
    // Get all values for each option
    const optionValues = validOptions.map(option => 
      option.values.filter(value => value.trim() !== "")
    );
    
    // Generate all possible combinations
    const generateCombinations = (arrays: string[][], current: string[] = [], index = 0): string[][] => {
      if (index === arrays.length) {
        return [current];
      }
      
      return arrays[index].flatMap(value => 
        generateCombinations(arrays, [...current, value], index + 1)
      );
    };
    
    return generateCombinations(optionValues);
  };

  // Product form
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      sku: "",
      description: "",
      longDescription: "",
      price: 0,
      salePrice: null,
      costPrice: null,
      trackInventory: true,
      allowBackorders: false,
      stockQuantity: 0,
      lowStockThreshold: 5,
      barcode: "",
      category: "",
      imageUrl: "",
      imageGallery: [],
      hasVariants: false,
      variantOptions: [{ name: "", values: [""] }],
      isActive: true
    }
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("POST", "/api/products", {
        ...data,
        imageGallery: uploadedImages,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Product created",
        description: "The product has been created successfully",
      });
      
      // Reset form and state
      form.reset();
      setUploadedImages([]);
      setVariantImages([]);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create product: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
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
  
  // Handle variant image upload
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
  
  const removeImage = (index: number) => {
    const updatedImages = [...uploadedImages];
    updatedImages.splice(index, 1);
    setUploadedImages(updatedImages);
    
    // Update form values for the image gallery
    form.setValue("imageGallery", updatedImages);
    
    // If this was the main image, clear it or set the first available image
    if (form.getValues().imageUrl === uploadedImages[index]) {
      form.setValue("imageUrl", updatedImages.length > 0 ? updatedImages[0] : "");
    }
  };
  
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
            form.setValue("imageGallery", [...uploadedImages, ...newImages]);
            setIsUploading(false);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };
  
  function onSubmit(data: ProductFormValues) {
    // Ensure gallery is set with all uploaded images
    data.imageGallery = uploadedImages;
    
    // Set first image as main image if no main image is selected
    if (!data.imageUrl && uploadedImages.length > 0) {
      data.imageUrl = uploadedImages[0];
    }
    
    // Submit the form data
    createProductMutation.mutate(data);
  }

  return (
    <>
      <Header>
        <h1 className="text-xl font-bold tracking-tight">Products</h1>
      </Header>
      
      <main className="container py-6 space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xl font-bold">Add New Product</CardTitle>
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
                          <Input placeholder="Enter SKU" {...field} />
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
                        <FormLabel>Short Description</FormLabel>
                        <FormControl>
                          <Textarea 
                            placeholder="Enter a short product description"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="md:col-span-2">
                    <h3 className="text-base font-medium mb-3 border-b pb-2">Pricing</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Regular Price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                                <Input 
                                  type="number"
                                  min="0.01"
                                  step="0.01"
                                  placeholder="0.00" 
                                  className="pl-7"
                                  {...field}
                                  onChange={e => field.onChange(parseFloat(e.target.value))}
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="salePrice"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Sale Price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                                <Input 
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="0.00" 
                                  className="pl-7"
                                  value={field.value === null ? "" : field.value}
                                  onChange={e => field.onChange(e.target.value === "" ? null : parseFloat(e.target.value))}
                                />
                              </div>
                            </FormControl>
                            <FormDescription>
                              Leave empty if not on sale
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="costPrice"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cost Price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">$</span>
                                <Input 
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="0.00" 
                                  className="pl-7"
                                  value={field.value === null ? "" : field.value}
                                  onChange={e => field.onChange(e.target.value === "" ? null : parseFloat(e.target.value))}
                                />
                              </div>
                            </FormControl>
                            <FormDescription>
                              Internal cost tracking (not shown to customers)
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                  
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
                    name="trackInventory"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel>Track Inventory</FormLabel>
                          <FormDescription>
                            Track stock count for this product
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
                </div>
                
                <div className="flex justify-end space-x-4">
                  <Button type="submit" disabled={isUploading || createProductMutation.isPending}>
                    {createProductMutation.isPending ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Creating Product...
                      </>
                    ) : (
                      'Create Product'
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