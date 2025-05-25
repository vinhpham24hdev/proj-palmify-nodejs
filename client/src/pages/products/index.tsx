import { useState, useRef, ChangeEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Editor } from "@tinymce/tinymce-react";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageUploader } from "@/components/ui/image-uploader";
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
  const [search, setSearch] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const { toast } = useToast();
  
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/products"],
  });
  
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

  const updateStockMutation = useMutation({
    mutationFn: async ({ id, stockQuantity }: { id: number, stockQuantity: number }) => {
      return apiRequest("PATCH", `/api/products/${id}`, { stockQuantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/low-stock"] });
      toast({
        title: "Stock updated",
        description: "Product stock has been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update stock: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number, isActive: boolean }) => {
      return apiRequest("PATCH", `/api/products/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Status updated",
        description: "Product status has been updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update status: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Add product mutation
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("POST", "/api/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/low-stock"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/top-products"] });
      
      toast({
        title: "Product added",
        description: "The product has been added successfully",
      });
      
      setShowAddForm(false);
      form.reset();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to add product: ${error.message}`,
        variant: "destructive",
      });
    },
  });
  
  // Handle file input change for image uploads
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIsUploading(true);
      const newFiles = Array.from(e.target.files);
      const newImages: string[] = [];
      
      // Process each file
      newFiles.forEach(file => {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            // Convert the file to a data URL
            newImages.push(event.target.result as string);
            
            // If all files have been processed
            if (newImages.length === newFiles.length) {
              setUploadedImages(prev => [...prev, ...newImages]);
              // Update the form value
              form.setValue('imageGallery', [...uploadedImages, ...newImages]);
              setIsUploading(false);
            }
          }
        };
        reader.readAsDataURL(file);
      });
    }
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
  
  const removeImage = (index: number) => {
    const updatedImages = [...uploadedImages];
    updatedImages.splice(index, 1);
    setUploadedImages(updatedImages);
    form.setValue('imageGallery', updatedImages);
  };
  
  function onSubmit(data: ProductFormValues) {
    // Set the first image as the main image if available
    if (uploadedImages.length > 0 && !data.imageUrl) {
      data.imageUrl = uploadedImages[0];
    }
    
    // Add the image gallery
    data.imageGallery = uploadedImages;
    
    addProductMutation.mutate(data);
  }

  const filteredProducts = products?.filter(product => 
    product.name.toLowerCase().includes(search.toLowerCase()) ||
    product.sku.toLowerCase().includes(search.toLowerCase()) ||
    (product.category && product.category.toLowerCase().includes(search.toLowerCase()))
  );

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const getStockStatusClass = (quantity: number) => {
    if (quantity <= 5) return "text-red-600 dark:text-red-400";
    if (quantity <= 10) return "text-orange-600 dark:text-orange-400";
    return "text-green-600 dark:text-green-400";
  };

  return (
    <>
      <Header title="Products" />

      <main className="p-6">
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle>Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <div className="relative flex-1">
                <Input
                  type="text"
                  placeholder="Search products by name, SKU, or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
              </div>
              <Button onClick={() => setShowAddForm(!showAddForm)}>
                <i className={`ri-${showAddForm ? 'close-line' : 'add-line'} mr-2`}></i>
                {showAddForm ? 'Cancel' : 'Add Product'}
              </Button>
            </div>

            {showAddForm && (
              <Card className="mb-6 border-dashed border-2 border-primary/50">
                <CardContent className="pt-6">
                  <h3 className="text-lg font-medium mb-4">Add New Product</h3>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem className="md:col-span-2">
                              <FormLabel>Product Name*</FormLabel>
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
                              <FormLabel>SKU*</FormLabel>
                              <FormControl>
                                <Input placeholder="SKU123" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <div className="md:col-span-2">
                          <h3 className="text-base font-medium mb-3 border-b pb-2">Pricing Information</h3>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                              control={form.control}
                              name="price"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Regular Price*</FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                                      <Input
                                        type="number"
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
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
                              name="salePrice"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Sale Price</FormLabel>
                                  <FormControl>
                                    <div className="relative">
                                      <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                                      <Input
                                        type="number"
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        className="pl-7"
                                        onChange={(e) => {
                                          const value = e.target.value ? Number(e.target.value) : undefined;
                                          field.onChange(value);
                                        }}
                                        value={field.value || ""}
                                      />
                                    </div>
                                  </FormControl>
                                  <FormDescription>
                                    Leave empty for no sale price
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
                                      <span className="absolute left-3 top-2.5 text-gray-500">$</span>
                                      <Input
                                        type="number"
                                        placeholder="0.00"
                                        step="0.01"
                                        min="0"
                                        className="pl-7"
                                        onChange={(e) => {
                                          const value = e.target.value ? Number(e.target.value) : undefined;
                                          field.onChange(value);
                                        }}
                                        value={field.value || ""}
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
                        
                        <div className="md:col-span-2">
                          <h3 className="text-base font-medium mb-3 border-b pb-2">Inventory Management</h3>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <FormField
                              control={form.control}
                              name="trackInventory"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                  <div className="space-y-0.5">
                                    <FormLabel>Track Inventory</FormLabel>
                                    <FormDescription>
                                      Enable inventory tracking for this product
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
                              name="allowBackorders"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                  <div className="space-y-0.5">
                                    <FormLabel>Allow Backorders</FormLabel>
                                    <FormDescription>
                                      Allow ordering when out of stock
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
                              name="stockQuantity"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Current Stock*</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      placeholder="0"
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
                              name="lowStockThreshold"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Low Stock Alert</FormLabel>
                                  <FormControl>
                                    <Input
                                      type="number"
                                      placeholder="5"
                                      min="0"
                                      step="1"
                                      onChange={(e) => {
                                        const value = e.target.value ? Number(e.target.value) : undefined;
                                        field.onChange(value);
                                      }}
                                      value={field.value || ""}
                                    />
                                  </FormControl>
                                  <FormDescription>
                                    Get notified when stock reaches this level
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="sku"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>SKU*</FormLabel>
                                  <FormControl>
                                    <Input placeholder="SKU123" {...field} />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            
                            <FormField
                              control={form.control}
                              name="barcode"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Barcode/UPC</FormLabel>
                                  <FormControl>
                                    <Input 
                                      placeholder="Enter barcode" 
                                      {...field} 
                                      value={field.value || ""}
                                    />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                        
                        <div className="md:col-span-2">
                          <h3 className="text-base font-medium mb-3 border-b pb-2">Product Variants</h3>
                          <div className="grid grid-cols-1 gap-4">
                            <FormField
                              control={form.control}
                              name="hasVariants"
                              render={({ field }) => (
                                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                                  <div className="space-y-0.5">
                                    <FormLabel>Enable Variants</FormLabel>
                                    <FormDescription>
                                      Create multiple variations of this product (sizes, colors, etc.)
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
                            
                            {form.watch("hasVariants") && (
                              <div className="border rounded-md p-4 space-y-4">
                                <div className="flex flex-col space-y-2">
                                  <h4 className="text-sm font-medium">Variant Options</h4>
                                  <p className="text-sm text-muted-foreground">Add options like Size, Color, etc.</p>
                                </div>
                                
                                <div className="space-y-4">
                                  {form.watch("variantOptions")?.map((option, optionIndex) => (
                                    <div key={optionIndex} className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <FormField
                                          control={form.control}
                                          name={`variantOptions.${optionIndex}.name`}
                                          render={({ field }) => (
                                            <FormItem className="flex-1 mr-2">
                                              <FormControl>
                                                <Input
                                                  placeholder="Option name (e.g., Size, Color)"
                                                  {...field}
                                                />
                                              </FormControl>
                                              <FormMessage />
                                            </FormItem>
                                          )}
                                        />
                                        <Button
                                          type="button"
                                          variant="destructive"
                                          size="sm"
                                          onClick={() => {
                                            const currentOptions = form.getValues("variantOptions") || [];
                                            form.setValue("variantOptions", 
                                              currentOptions.filter((_, i) => i !== optionIndex)
                                            );
                                          }}
                                        >
                                          Remove
                                        </Button>
                                      </div>
                                      
                                      <div className="pl-4 space-y-2">
                                        {option.values?.map((_, valueIndex) => (
                                          <div key={valueIndex} className="flex items-center">
                                            <FormField
                                              control={form.control}
                                              name={`variantOptions.${optionIndex}.values.${valueIndex}`}
                                              render={({ field }) => (
                                                <FormItem className="flex-1 mr-2">
                                                  <FormControl>
                                                    <Input
                                                      placeholder="Value (e.g., Small, Red)"
                                                      {...field}
                                                    />
                                                  </FormControl>
                                                  <FormMessage />
                                                </FormItem>
                                              )}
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
                          </div>
                        </div>
                        
                        <FormField
                          control={form.control}
                          name="imageUrl"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Main Image URL (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="https://example.com/image.jpg" {...field} value={field.value || ""} />
                              </FormControl>
                              <FormDescription>
                                If not provided, the first uploaded image will be used as the main image
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={form.control}
                          name="imageGallery"
                          render={() => (
                            <FormItem className="md:col-span-2">
                              <FormLabel>Product Images</FormLabel>
                              <div className="mt-2">
                                <div className="flex items-center justify-center w-full">
                                  <label
                                    htmlFor="product-images"
                                    className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 dark:hover:bg-gray-800 dark:bg-gray-700 hover:bg-gray-100 border-gray-300 dark:border-gray-600"
                                  >
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                      <i className="ri-upload-cloud-2-line text-2xl mb-2 text-gray-500 dark:text-gray-400"></i>
                                      <p className="mb-2 text-sm text-gray-500 dark:text-gray-400">
                                        <span className="font-semibold">Click to upload</span> or drag and drop
                                      </p>
                                      <p className="text-xs text-gray-500 dark:text-gray-400">
                                        PNG, JPG or GIF (MAX. 5MB per image)
                                      </p>
                                    </div>
                                    <input
                                      id="product-images"
                                      type="file"
                                      className="hidden"
                                      accept="image/*"
                                      multiple
                                      onChange={handleFileChange}
                                      ref={fileInputRef}
                                      disabled={isUploading}
                                    />
                                  </label>
                                </div>
                              </div>
                              
                              {/* Image preview section */}
                              {uploadedImages.length > 0 && (
                                <div className="mt-4">
                                  <h4 className="text-sm font-medium mb-2">Uploaded Images</h4>
                                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                                    {uploadedImages.map((image, index) => (
                                      <div key={index} className="relative group">
                                        <div className="h-24 w-full rounded-md overflow-hidden border dark:border-gray-700">
                                          <img
                                            src={image}
                                            alt={`Product image ${index + 1}`}
                                            className="h-full w-full object-cover"
                                          />
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => removeImage(index)}
                                          className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                          <i className="ri-delete-bin-line text-xs"></i>
                                        </button>
                                        {index === 0 && !form.getValues().imageUrl && (
                                          <div className="absolute top-0 left-0 bg-blue-500 text-white text-xs px-1 rounded-br-md">
                                            Main
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              
                              {isUploading && (
                                <div className="mt-2 flex items-center text-sm text-blue-500">
                                  <i className="ri-loader-4-line animate-spin mr-2"></i>
                                  Uploading images...
                                </div>
                              )}
                              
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
                                  placeholder="Enter a brief product description" 
                                  className="resize-none" 
                                  rows={3}
                                  {...field}
                                  value={field.value || ""}
                                />
                              </FormControl>
                              <FormDescription>
                                A brief summary shown in product listings (up to 200 characters)
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="longDescription"
                          render={({ field }) => (
                            <FormItem className="md:col-span-2">
                              <FormLabel>Detailed Description</FormLabel>
                              <FormControl>
                                <div className="border rounded-md">
                                  <Editor
                                    apiKey="no-api-key"
                                    init={{
                                      height: 400,
                                      menubar: true,
                                      plugins: [
                                        'advlist', 'autolink', 'lists', 'link', 'image', 'charmap',
                                        'anchor', 'searchreplace', 'visualblocks', 'code', 'fullscreen',
                                        'insertdatetime', 'media', 'table', 'preview', 'help', 'wordcount'
                                      ],
                                      toolbar: 'undo redo | blocks | ' +
                                        'bold italic forecolor | alignleft aligncenter ' +
                                        'alignright alignjustify | bullist numlist outdent indent | ' +
                                        'removeformat | image | help',
                                      content_style: 'body { font-family:Inter,Arial,sans-serif; font-size:14px }',
                                      images_upload_handler: (blobInfo, progress) => {
                                        return new Promise((resolve, reject) => {
                                          const reader = new FileReader();
                                          reader.onload = (e) => {
                                            if (e.target?.result) {
                                              // This will return a data URL representing the image
                                              resolve(e.target.result.toString());
                                            } else {
                                              reject('Failed to process image');
                                            }
                                          };
                                          reader.onerror = () => reject('Failed to read image');
                                          reader.readAsDataURL(blobInfo.blob());
                                        });
                                      },
                                      automatic_uploads: true,
                                      file_picker_types: 'image',
                                      promotion: false
                                    }}
                                    value={field.value || ''}
                                    onEditorChange={(content) => {
                                      field.onChange(content);
                                    }}
                                  />
                                </div>
                              </FormControl>
                              <FormDescription>
                                Rich text editor for detailed product description with image upload capability
                              </FormDescription>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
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
                      </div>
                      
                      <div className="flex justify-end space-x-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowAddForm(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit"
                          disabled={addProductMutation.isPending}
                        >
                          {addProductMutation.isPending ? (
                            <>
                              <i className="ri-loader-4-line animate-spin mr-2"></i>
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
            )}

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Product</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">SKU</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Category</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Price</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Stock</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Added Date</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Skeleton className="h-10 w-10 rounded-md mr-3" />
                            <Skeleton className="h-5 w-32" />
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-20" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-16" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-6 w-20 rounded-full" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <Skeleton className="h-8 w-8 rounded-md" />
                            <Skeleton className="h-8 w-8 rounded-md" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : filteredProducts && filteredProducts.length > 0 ? (
                    filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-10 w-10 rounded-md bg-gray-100 dark:bg-gray-700 flex items-center justify-center mr-3">
                              <i className={`ri-${product.category?.toLowerCase() === "clothing" ? "t-shirt-line" : "shopping-bag-line"} text-xl text-gray-500 dark:text-gray-400`}></i>
                            </div>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-200">{product.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-500 dark:text-gray-400">{product.sku}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-500 dark:text-gray-400">{product.category || "—"}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-200">{formatCurrency(product.price)}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className={`text-sm font-medium ${getStockStatusClass(product.stockQuantity)}`}>
                            {product.stockQuantity}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${product.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}>
                            {product.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-500 dark:text-gray-400">{formatDate(product.createdAt)}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => {
                                const newStock = prompt(`Enter new stock quantity for "${product.name}":`, product.stockQuantity.toString());
                                if (newStock !== null) {
                                  const quantity = parseInt(newStock);
                                  if (!isNaN(quantity) && quantity >= 0) {
                                    updateStockMutation.mutate({ id: product.id, stockQuantity: quantity });
                                  } else {
                                    toast({
                                      title: "Invalid quantity",
                                      description: "Please enter a valid number",
                                      variant: "destructive",
                                    });
                                  }
                                }
                              }}
                            >
                              <i className="ri-stack-line text-gray-500 dark:text-gray-400"></i>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => toggleStatusMutation.mutate({ id: product.id, isActive: !product.isActive })}
                            >
                              <i className={`ri-${product.isActive ? 'eye-off-line' : 'eye-line'} text-gray-500 dark:text-gray-400`}></i>
                            </Button>
                            <Button variant="ghost" size="icon">
                              <i className="ri-edit-line text-gray-500 dark:text-gray-400"></i>
                            </Button>
                            <Button variant="ghost" size="icon">
                              <i className="ri-delete-bin-line text-gray-500 dark:text-gray-400"></i>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">
                        {search ? "No products found matching your search" : "No products found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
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
