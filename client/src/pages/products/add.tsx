import React, { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// Define the product form schema
const productSchema = z.object({
  name: z.string().min(1, "Product name is required"),
  description: z.string().nullable().optional(),
  price: z.number().min(0, "Price must be a positive number"),
  comparePrice: z.number().min(0).optional().nullable(),
  costPerItem: z.number().min(0).optional().nullable(),
  category: z.string().nullable().optional(),
  subcategory: z.string().nullable().optional(),
  sku: z.string().min(1, "SKU is required"),
  stockQuantity: z.number().min(0, "Stock quantity must be a positive number"),
  isActive: z.boolean().default(true),
  chargeTax: z.boolean().default(true),
  hasVariants: z.boolean().default(false),
  imageUrl: z.string().nullable().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

// Define variant option type
interface VariantOption {
  name: string;
  values: string[];
}

// Define variant type
interface Variant {
  options: Record<string, string>;
  price: number;
  comparePrice: number | null;
  sku: string;
  quantity: number;
  imageUrl: string | null;
}

export default function AddProduct() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [optionName, setOptionName] = useState("");
  const [optionValues, setOptionValues] = useState("");
  const [variantOptions, setVariantOptions] = useState<VariantOption[]>([]);
  const [generatedVariants, setGeneratedVariants] = useState<Variant[]>([]);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [variantToDelete, setVariantToDelete] = useState<number | null>(null);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [currentVariantIndex, setCurrentVariantIndex] = useState<number | null>(null);

  // State for collection management
  const [collectionInput, setCollectionInput] = useState("");
  const [showCollectionSuggestions, setShowCollectionSuggestions] = useState(false);

  // Fetch categories for dropdown
  const { data: categories = [], isLoading: isLoadingCategories } = useQuery({
    queryKey: ['/api/categories'],
  });

  // Fetch collections for dropdown
  const { data: collections = [], isLoading: isLoadingCollections } = useQuery({
    queryKey: ['/api/collections'],
  });
  
  // Initialize form
  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      price: 0,
      comparePrice: null,
      costPerItem: null,
      category: null,
      sku: "",
      stockQuantity: 1,
      isActive: true,
      chargeTax: true,
      hasVariants: false,
      imageUrl: null,
    },
  });

  // Mutation for adding a product
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest("/api/products", "POST", data);
    },
    onSuccess: () => {
      toast({
        title: "Product added",
        description: "The product has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      // Navigate back to products page
      window.location.href = "/admin/products";
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add product. Please try again.",
        variant: "destructive",
      });
      console.error("Error adding product:", error);
    },
  });

  // Handle file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target && typeof event.target.result === 'string') {
          setUploadedImages(prev => [...prev, event.target.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Remove an image
  const removeImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  // Add variant option
  const addVariantOption = () => {
    if (!optionName || !optionValues) return;
    
    const values = optionValues.split(',').map(v => v.trim()).filter(v => v);
    
    setVariantOptions(prev => [
      ...prev,
      { name: optionName, values }
    ]);
    
    setOptionName("");
    setOptionValues("");
    
    // Generate variants
    setTimeout(() => {
      generateVariants([...variantOptions, { name: optionName, values }]);
    }, 0);
  };

  // Remove variant option
  const removeVariantOption = (index: number) => {
    setVariantOptions(prev => prev.filter((_, i) => i !== index));
    
    // Regenerate variants
    setTimeout(() => {
      generateVariants(variantOptions.filter((_, i) => i !== index));
    }, 0);
  };

  // Generate all possible variants
  const generateVariants = (options: VariantOption[]) => {
    if (options.length === 0) {
      setGeneratedVariants([]);
      return;
    }
    
    const generateCombinations = (
      optionIndex: number, 
      currentCombination: Record<string, string> = {}
    ): Record<string, string>[] => {
      if (optionIndex >= options.length) {
        return [currentCombination];
      }
      
      const currentOption = options[optionIndex];
      const combinations: Record<string, string>[] = [];
      
      currentOption.values.forEach(value => {
        const newCombination = {
          ...currentCombination,
          [currentOption.name]: value
        };
        
        combinations.push(
          ...generateCombinations(optionIndex + 1, newCombination)
        );
      });
      
      return combinations;
    };
    
    const variantCombinations = generateCombinations(0);
    
    // Create variants with default values
    const newVariants = variantCombinations.map(combination => ({
      options: combination,
      price: form.getValues("price"),
      comparePrice: form.getValues("comparePrice"),
      sku: `${form.getValues("sku")}-${Object.values(combination).join('-')}`,
      quantity: form.getValues("stockQuantity"),
      imageUrl: null
    }));
    
    setGeneratedVariants(newVariants);
  };

  // Delete a variant
  const deleteVariant = () => {
    if (variantToDelete === null) return;
    
    setGeneratedVariants(prev => prev.filter((_, i) => i !== variantToDelete));
    setShowDeleteConfirm(false);
    setVariantToDelete(null);
  };

  // Set variant image
  const setVariantImage = (variantIndex: number, imageUrl: string | null) => {
    setGeneratedVariants(prev => 
      prev.map((variant, i) => 
        i === variantIndex 
          ? { ...variant, imageUrl } 
          : variant
      )
    );
  };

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

      <form onSubmit={form.handleSubmit(onSubmit)}>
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
                    <Label htmlFor="description">Description</Label>
                    <div className="min-h-[200px] w-full border rounded-md mt-1">
                      <div className="border-b p-2 flex items-center gap-2">
                        <button type="button" className="p-1 hover:bg-gray-100 rounded">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                          </svg>
                        </button>
                        
                        <div className="border-r h-6"></div>
                        
                        <button type="button" className="p-1 hover:bg-gray-100 rounded">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                          </svg>
                        </button>
                        
                        <div className="border-r h-6"></div>
                        
                        <button type="button" className="p-1 font-bold hover:bg-gray-100 rounded">
                          B
                        </button>
                        
                        <button type="button" className="p-1 italic hover:bg-gray-100 rounded">
                          I
                        </button>
                        
                        <button type="button" className="p-1 underline hover:bg-gray-100 rounded">
                          U
                        </button>
                        
                        <div className="border-r h-6"></div>
                        
                        <button type="button" className="p-1 hover:bg-gray-100 rounded">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" />
                          </svg>
                        </button>
                        
                        <button type="button" className="p-1 hover:bg-gray-100 rounded">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                        </button>
                        
                        <button type="button" className="p-1 hover:bg-gray-100 rounded">
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207" />
                          </svg>
                        </button>
                      </div>
                      
                      <Textarea 
                        id="description"
                        className="min-h-[160px] border-none focus-visible:ring-0 focus-visible:ring-offset-0"
                        placeholder="Product description"
                        {...form.register("description")}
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
                    </div>
                    
                    {uploadedImages.length > 0 && (
                      <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {uploadedImages.map((image, index) => (
                          <div key={index} className="relative aspect-square rounded-md overflow-hidden border group">
                            <img src={image} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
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
                          </div>
                        ))}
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
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue placeholder="Choose a subcategory" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="electronics">Electronics</SelectItem>
                        <SelectItem value="clothing">Clothing</SelectItem>
                        <SelectItem value="accessories">Accessories</SelectItem>
                        <SelectItem value="shoes">Shoes</SelectItem>
                        <SelectItem value="bags">Bags</SelectItem>
                        <SelectItem value="jewelry">Jewelry</SelectItem>
                        <SelectItem value="home-decor">Home Decor</SelectItem>
                        <SelectItem value="furniture">Furniture</SelectItem>
                        <SelectItem value="kitchen">Kitchen</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="books">Books</SelectItem>
                        <SelectItem value="toys">Toys</SelectItem>
                        <SelectItem value="beauty">Beauty</SelectItem>
                        <SelectItem value="health">Health</SelectItem>
                        <SelectItem value="automotive">Automotive</SelectItem>
                        <SelectItem value="garden">Garden</SelectItem>
                        <SelectItem value="office">Office</SelectItem>
                        <SelectItem value="baby">Baby</SelectItem>
                        <SelectItem value="pet">Pet</SelectItem>
                        <SelectItem value="outdoor">Outdoor</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground mt-1">
                      Further categorizes your product for better organization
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
                              Often shown with a strikethrough (e.g. <span className="line-through">$25.00</span>).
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
            
            {/* Inventory */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium mb-4">Inventory</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                      <Input 
                        id="sku"
                        placeholder="SKU-123"
                        className="mt-1"
                        {...form.register("sku")}
                      />
                    </div>
                    <div>
                      <Label htmlFor="stockQuantity">Quantity</Label>
                      <Input 
                        id="stockQuantity"
                        type="number"
                        min="0"
                        className="mt-1"
                        {...form.register("stockQuantity", { valueAsNumber: true })}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Status */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium mb-4">Status</h3>
                  <div>
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="isActive" 
                        checked={form.watch("isActive")}
                        onCheckedChange={(checked) => form.setValue("isActive", checked as boolean)}
                      />
                      <label
                        htmlFor="isActive"
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                      >
                        Product is active
                      </label>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1 ml-6">
                      Active products are available for sale in your store.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-6">
            {/* Organization */}
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium mb-4">Organization</h3>
                  <div>
                    <Label htmlFor="vendor">Vendor</Label>
                    <Input 
                      id="vendor"
                      placeholder="Company name or brand"
                      className="mt-1"
                    />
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
                          if (collectionInput.trim()) {
                            setShowCollectionSuggestions(true);
                          }
                        }}
                        onBlur={() => {
                          // Delay hiding suggestions to allow for clicks
                          setTimeout(() => {
                            setShowCollectionSuggestions(false);
                          }, 200);
                        }}
                      />
                      
                      {showCollectionSuggestions && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border rounded-md shadow-lg">
                          {collections
                            .filter((collection: any) => collection.name.toLowerCase().includes(collectionInput.toLowerCase()))
                            .slice(0, 5)
                            .map((collection: any) => (
                              <div 
                                key={collection.id}
                                className="px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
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
                                {collection.name}
                              </div>
                            ))}
                            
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
                        .map(collection => (
                          <div 
                            key={collection} 
                            className="bg-gray-100 dark:bg-gray-700 text-sm rounded-full px-3 py-1 flex items-center"
                          >
                            {collection}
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
                        ))
                      }
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="tags">Tags</Label>
                    <Input 
                      id="tags"
                      placeholder="Summer, Discount, Featured..."
                      className="mt-1"
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Separate with commas to add multiple tags
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}