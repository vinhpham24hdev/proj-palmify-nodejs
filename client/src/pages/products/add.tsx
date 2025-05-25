import { useState, useRef, ChangeEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useLocation } from "wouter";

// Schema for variant options
const variantOptionSchema = z.object({
  name: z.string(),
  values: z.array(z.string()),
});

// Schema for variants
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
  const [_, setLocation] = useLocation();
  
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
  };
  
  // Set an image as the main product image
  const setMainImage = (index: number) => {
    form.setValue('imageUrl', uploadedImages[index]);
    toast({
      title: "Main image set",
      description: "This image will be displayed as the main product image",
    });
  };
  
  // Add a new variant option
  const addVariantOption = () => {
    if (!optionName.trim() || !optionValues.trim()) {
      toast({
        title: "Validation error",
        description: "Option name and values are required",
        variant: "destructive",
      });
      return;
    }
    
    const values = optionValues.split(',').map(value => value.trim());
    const newOption = { name: optionName.trim(), values };
    
    setVariantOptions([...variantOptions, newOption]);
    form.setValue('variantOptions', [...variantOptions, newOption]);
    
    // Generate variants when adding new options
    generateVariants([...variantOptions, newOption]);
    
    // Reset form fields
    setOptionName("");
    setOptionValues("");
    setShowVariantForm(false);
  };
  
  // Generate all possible variants from the options
  const generateVariants = (options: Array<{ name: string; values: string[] }>) => {
    if (options.length === 0) {
      setGeneratedVariants([]);
      form.setValue('variants', []);
      return;
    }
    
    // Create all possible combinations of options
    const generateCombinations = (options: Array<{ name: string; values: string[] }>, index = 0, current: Record<string, string> = {}) => {
      if (index === options.length) {
        return [current];
      }
      
      const option = options[index];
      const combinations: Record<string, string>[] = [];
      
      option.values.forEach(value => {
        const newCurrent = { ...current, [option.name]: value };
        combinations.push(...generateCombinations(options, index + 1, newCurrent));
      });
      
      return combinations;
    };
    
    const combinations = generateCombinations(options);
    
    // Create variants from combinations
    const newVariants = combinations.map((combo, index) => ({
      id: `variant-${index}`,
      options: combo,
      price: form.getValues('price'),
      comparePrice: form.getValues('comparePrice'),
      sku: `${form.getValues('sku') || ''}-${Object.values(combo).join('-')}`.toLowerCase(),
      stockQuantity: form.getValues('stockQuantity') || 0,
      imageUrl: null,
    }));
    
    setGeneratedVariants(newVariants);
    form.setValue('variants', newVariants);
  };
  
  // Update a specific variant
  const updateVariant = (index: number, field: string, value: any) => {
    const updatedVariants = [...generatedVariants];
    updatedVariants[index] = { ...updatedVariants[index], [field]: value };
    setGeneratedVariants(updatedVariants);
    form.setValue('variants', updatedVariants);
  };
  
  // Remove a variant
  const removeVariant = (index: number) => {
    const updatedVariants = [...generatedVariants];
    updatedVariants.splice(index, 1);
    setGeneratedVariants(updatedVariants);
    form.setValue('variants', updatedVariants);
  };
  
  // Handle tag input changes
  const handleTagInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setTagInput(e.target.value);
    setShowTagSuggestions(e.target.value.length > 0);
  };
  
  // Add a tag
  const addTag = (tag: string) => {
    const currentTags = form.getValues('tags') || '';
    const tagsArray = currentTags ? currentTags.split(',').map(t => t.trim()) : [];
    
    if (!tagsArray.includes(tag)) {
      const newTags = [...tagsArray, tag].join(', ');
      form.setValue('tags', newTags);
      
      // Add to available tags if not already there
      if (!availableTags.includes(tag)) {
        setAvailableTags([...availableTags, tag]);
      }
    }
    
    setTagInput('');
    setShowTagSuggestions(false);
  };
  
  // Handle vendor input changes
  const handleVendorInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setVendorInput(e.target.value);
    setShowVendorSuggestions(e.target.value.length > 0);
  };
  
  // Set a vendor
  const selectVendor = (vendor: string) => {
    form.setValue('vendor', vendor);
    setVendorInput(vendor);
    
    // Add to available vendors if not already there
    if (!availableVendors.includes(vendor)) {
      setAvailableVendors([...availableVendors, vendor]);
    }
    
    setShowVendorSuggestions(false);
  };
  
  // Set variant image
  const setVariantImage = (variantIndex: number, imageIndex: number) => {
    updateVariant(variantIndex, 'imageUrl', uploadedImages[imageIndex]);
    toast({
      title: "Variant image set",
      description: "The selected image has been assigned to this variant",
    });
  };
  
  // Add product mutation
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      return apiRequest('/api/products', {
        method: 'POST',
        data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Product added",
        description: "The product has been added successfully",
      });
      
      // Invalidate products cache and redirect to products list
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setLocation('/products');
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main content - 2 columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic product info */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="name">Product Name</Label>
                  <Input 
                    id="name"
                    className="mt-1"
                    placeholder="Enter product name"
                    {...form.register("name")}
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-red-500 mt-1">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea 
                    id="description"
                    className="mt-1 min-h-32"
                    placeholder="Enter product description"
                    {...form.register("description")}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
          
          {/* Media */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium mb-4">Media</h3>
                
                <div className="border-2 border-dashed rounded-md p-6 text-center">
                  {uploadedImages.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {uploadedImages.map((image, index) => (
                        <div key={index} className="relative group">
                          <img 
                            src={image} 
                            alt={`Product ${index + 1}`} 
                            className="h-24 w-full object-cover rounded-md" 
                          />
                          <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 transition-all rounded-md flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                            <button 
                              type="button"
                              onClick={() => setMainImage(index)} 
                              className="p-1.5 rounded-full bg-white text-gray-800 hover:bg-gray-100"
                              title="Set as main image"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 12L10 17L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                            <button 
                              type="button"
                              onClick={() => removeImage(index)} 
                              className="p-1.5 rounded-full bg-white text-gray-800 hover:bg-gray-100"
                              title="Remove image"
                            >
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          </div>
                          {form.getValues('imageUrl') === image && (
                            <div className="absolute top-2 left-2 bg-primary-500 text-white rounded-full p-1" title="Main image">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M5 12L10 17L20 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                          )}
                        </div>
                      ))}
                      <div 
                        className="h-24 border-2 border-dashed rounded-md flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M12 5V19M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                        <span className="text-sm text-gray-500 mt-1">Add image</span>
                      </div>
                    </div>
                  ) : (
                    <div 
                      className="flex flex-col items-center justify-center py-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-gray-400 mb-2">
                        <path d="M4 16L8.58579 11.4142C9.36684 10.6332 10.6332 10.6332 11.4142 11.4142L16 16M14 14L15.5858 12.4142C16.3668 11.6332 17.6332 11.6332 18.4142 12.4142L20 14M14 8H14.01M6 20H18C19.1046 20 20 19.1046 20 18V6C20 4.89543 19.1046 4 18 4H6C4.89543 4 4 4.89543 4 6V18C4 19.1046 4.89543 20 6 20Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <p className="text-sm text-gray-500">Drop your images here or click to upload</p>
                      <p className="text-xs text-gray-400 mt-1">PNG, JPG, GIF up to 5MB</p>
                    </div>
                  )}
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    className="hidden" 
                  />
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
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">HK$</span>
                      </div>
                      <Input 
                        id="price"
                        type="number"
                        step="0.01"
                        className="pl-12"
                        placeholder="0.00"
                        {...form.register("price")}
                      />
                    </div>
                    {form.formState.errors.price && (
                      <p className="text-sm text-red-500 mt-1">{form.formState.errors.price.message}</p>
                    )}
                  </div>
                  
                  <div>
                    <Label htmlFor="comparePrice">Compare-at price</Label>
                    <div className="relative mt-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">HK$</span>
                      </div>
                      <Input 
                        id="comparePrice"
                        type="number"
                        step="0.01"
                        className="pl-12"
                        placeholder="0.00"
                        {...form.register("comparePrice")}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="costPerItem">Cost per item</Label>
                    <div className="relative mt-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <span className="text-gray-500 sm:text-sm">HK$</span>
                      </div>
                      <Input 
                        id="costPerItem"
                        type="number"
                        step="0.01"
                        className="pl-12"
                        placeholder="0.00"
                        {...form.register("costPerItem")}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t pt-4 mt-4">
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
              </div>
            </CardContent>
          </Card>

          {/* Inventory */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium mb-4">Inventory</h3>
                
                <div>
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
                </div>

                {form.watch("trackQuantity") && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="stockQuantity">Quantity</Label>
                      <Input 
                        id="stockQuantity"
                        type="number"
                        className="mt-1"
                        placeholder="0"
                        {...form.register("stockQuantity")}
                      />
                      {form.formState.errors.stockQuantity && (
                        <p className="text-sm text-red-500 mt-1">{form.formState.errors.stockQuantity.message}</p>
                      )}
                    </div>
                    
                    <div className="md:pt-7">
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="continueSelling" 
                          checked={form.watch("continueSelling")}
                          onCheckedChange={(checked) => form.setValue("continueSelling", checked as boolean)}
                        />
                        <label
                          htmlFor="continueSelling"
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          Continue selling when out of stock
                        </label>
                      </div>
                    </div>
                  </div>
                )}

                <div className="border-t pt-4 mt-4">
                  <div className="flex items-center space-x-2">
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

                {form.watch("hasSku") && (
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                      <Input 
                        id="sku"
                        className="mt-1"
                        placeholder="SKU-123"
                        {...form.register("sku")}
                      />
                      {form.formState.errors.sku && (
                        <p className="text-sm text-red-500 mt-1">{form.formState.errors.sku.message}</p>
                      )}
                    </div>
                  </div>
                )}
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
                          {variantOptions.length > 0 && (
                            <div className="mb-4">
                              <h5 className="text-sm font-medium mb-2">Current Options:</h5>
                              <ul className="space-y-2">
                                {variantOptions.map((option, index) => (
                                  <li key={index} className="text-sm">
                                    <span className="font-medium">{option.name}:</span> {option.values.join(', ')}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {showVariantForm ? (
                            <div className="space-y-3">
                              <div>
                                <Label htmlFor="optionName">Option name</Label>
                                <Input 
                                  id="optionName"
                                  className="mt-1"
                                  placeholder="Size"
                                  value={optionName}
                                  onChange={(e) => setOptionName(e.target.value)}
                                />
                              </div>
                              <div>
                                <Label htmlFor="optionValues">Option values (comma separated)</Label>
                                <Input 
                                  id="optionValues"
                                  className="mt-1"
                                  placeholder="Small, Medium, Large"
                                  value={optionValues}
                                  onChange={(e) => setOptionValues(e.target.value)}
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button 
                                  type="button"
                                  size="sm"
                                  onClick={addVariantOption}
                                >
                                  Add Option
                                </Button>
                                <Button 
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setShowVariantForm(false)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <Button 
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setShowVariantForm(true)}
                              disabled={variantOptions.length >= 3}
                            >
                              Add another option
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {generatedVariants.length > 0 && (
                      <div className="mt-6">
                        <h4 className="font-medium text-sm mb-4">Variants</h4>
                        <div className="rounded-md border overflow-hidden">
                          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                            <thead className="bg-gray-50 dark:bg-gray-800">
                              <tr>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Variant</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Price</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Quantity</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">SKU</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Image</th>
                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
                              {generatedVariants.map((variant, index) => (
                                <tr key={variant.id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                                  <td className="px-4 py-3 text-sm">
                                    {Object.entries(variant.options).map(([name, value]) => (
                                      <div key={name}><strong>{name}:</strong> {value}</div>
                                    ))}
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <div className="relative">
                                      <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                        <span className="text-gray-500 sm:text-xs">HK$</span>
                                      </div>
                                      <Input 
                                        type="number"
                                        step="0.01"
                                        className="w-24 pl-10 py-1 text-sm"
                                        value={variant.price}
                                        onChange={(e) => updateVariant(index, 'price', parseFloat(e.target.value))}
                                      />
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <Input 
                                      type="number"
                                      className="w-20 py-1 text-sm"
                                      value={variant.stockQuantity}
                                      onChange={(e) => updateVariant(index, 'stockQuantity', parseInt(e.target.value))}
                                    />
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <Input 
                                      className="w-28 py-1 text-sm"
                                      value={variant.sku}
                                      onChange={(e) => updateVariant(index, 'sku', e.target.value)}
                                    />
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <div className="flex items-center space-x-2">
                                      {variant.imageUrl ? (
                                        <div className="relative group">
                                          <img 
                                            src={variant.imageUrl} 
                                            alt={`Variant ${index + 1}`} 
                                            className="h-10 w-10 object-cover rounded-md" 
                                          />
                                          <button 
                                            type="button"
                                            onClick={() => updateVariant(index, 'imageUrl', null)} 
                                            className="absolute -top-1 -right-1 p-0.5 rounded-full bg-white text-gray-800 hover:bg-gray-100 border shadow-sm opacity-0 group-hover:opacity-100"
                                          >
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                              <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                                            </svg>
                                          </button>
                                        </div>
                                      ) : (
                                        uploadedImages.length > 0 ? (
                                          <div className="relative">
                                            <Button
                                              type="button"
                                              variant="outline"
                                              size="sm"
                                              className="h-8 text-xs"
                                              onClick={() => {
                                                const imageSelector = document.getElementById(`variant-image-dropdown-${index}`);
                                                if (imageSelector) {
                                                  imageSelector.classList.toggle('hidden');
                                                }
                                              }}
                                            >
                                              Choose image
                                            </Button>
                                            <div 
                                              id={`variant-image-dropdown-${index}`}
                                              className="absolute z-10 mt-1 w-48 hidden bg-white dark:bg-gray-800 rounded-md shadow-lg max-h-60 overflow-auto"
                                            >
                                              <div className="grid grid-cols-2 gap-1 p-1">
                                                {uploadedImages.map((img, imgIndex) => (
                                                  <div 
                                                    key={imgIndex}
                                                    className="cursor-pointer p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-sm"
                                                    onClick={() => {
                                                      setVariantImage(index, imgIndex);
                                                      const imageSelector = document.getElementById(`variant-image-dropdown-${index}`);
                                                      if (imageSelector) {
                                                        imageSelector.classList.add('hidden');
                                                      }
                                                    }}
                                                  >
                                                    <img src={img} alt={`Select ${imgIndex}`} className="h-12 w-full object-cover rounded-sm" />
                                                  </div>
                                                ))}
                                              </div>
                                            </div>
                                          </div>
                                        ) : (
                                          <span className="text-xs text-gray-500">No images</span>
                                        )
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3 text-sm">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950"
                                      onClick={() => removeVariant(index)}
                                    >
                                      Delete
                                    </Button>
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
                </div>
                <div>
                  <Label htmlFor="themeTemplate">Theme template</Label>
                  <Select 
                    onValueChange={(value) => form.setValue("themeTemplate", value)}
                    defaultValue={form.getValues("themeTemplate")}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select template" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Default product">Default product</SelectItem>
                      <SelectItem value="Featured product">Featured product</SelectItem>
                      <SelectItem value="Sale product">Sale product</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <Label>Product organization</Label>
                
                <div>
                  <Label htmlFor="vendor" className="text-sm">Vendor</Label>
                  <div className="relative">
                    <Input 
                      id="vendor"
                      className="mt-1"
                      placeholder="e.g. Nike, Apple"
                      value={vendorInput}
                      onChange={handleVendorInputChange}
                      onFocus={() => setShowVendorSuggestions(!!vendorInput)}
                      onBlur={() => {
                        // Delay hiding to allow clicking
                        setTimeout(() => setShowVendorSuggestions(false), 200);
                      }}
                    />
                    {showVendorSuggestions && (
                      <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 rounded-md shadow-lg max-h-60 overflow-auto">
                        <div className="py-1">
                          {availableVendors
                            .filter(vendor => 
                              vendor.toLowerCase().includes(vendorInput.toLowerCase())
                            )
                            .map((vendor, index) => (
                              <div 
                                key={index}
                                className="px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                onClick={() => selectVendor(vendor)}
                              >
                                {vendor}
                              </div>
                            ))}
                          {vendorInput && !availableVendors.includes(vendorInput) && (
                            <div 
                              className="px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => selectVendor(vendorInput)}
                            >
                              <span className="mr-2">Add:</span>
                              <span className="font-medium">{vendorInput}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="category" className="text-sm">Category</Label>
                  <Select 
                    onValueChange={(value) => form.setValue("category", value)}
                    defaultValue={form.getValues("category")}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="electronics">Electronics</SelectItem>
                      <SelectItem value="clothing">Clothing</SelectItem>
                      <SelectItem value="home">Home & Garden</SelectItem>
                      <SelectItem value="beauty">Beauty & Personal Care</SelectItem>
                      <SelectItem value="sports">Sports & Outdoors</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="type" className="text-sm">Type</Label>
                  <Select 
                    onValueChange={(value) => form.setValue("type", value)}
                    defaultValue={form.getValues("type")}
                  >
                    <SelectTrigger className="w-full mt-1">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="physical">Physical</SelectItem>
                      <SelectItem value="digital">Digital</SelectItem>
                      <SelectItem value="service">Service</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="tags" className="text-sm">Tags</Label>
                  <div className="relative">
                    <Input 
                      id="tags"
                      className="mt-1"
                      placeholder="Add tags to categorize your product"
                      value={tagInput}
                      onChange={handleTagInputChange}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && tagInput.trim()) {
                          e.preventDefault();
                          addTag(tagInput.trim());
                        }
                      }}
                      onFocus={() => setShowTagSuggestions(!!tagInput)}
                      onBlur={() => {
                        // Delay hiding to allow clicking
                        setTimeout(() => setShowTagSuggestions(false), 200);
                      }}
                    />
                    {showTagSuggestions && (
                      <div className="absolute z-10 mt-1 w-full bg-white dark:bg-gray-800 rounded-md shadow-lg max-h-60 overflow-auto">
                        <div className="py-1">
                          {availableTags
                            .filter(tag => 
                              tag.toLowerCase().includes(tagInput.toLowerCase())
                            )
                            .map((tag, index) => (
                              <div 
                                key={index}
                                className="px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                                onClick={() => addTag(tag)}
                              >
                                {tag}
                              </div>
                            ))}
                          {tagInput && !availableTags.includes(tagInput) && (
                            <div 
                              className="px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer flex items-center"
                              onClick={() => addTag(tagInput)}
                            >
                              <span className="mr-2">Add tag:</span>
                              <span className="font-medium">{tagInput}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {form.getValues('tags') && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {form.getValues('tags').split(',').map((tag, index) => (
                        tag.trim() && (
                          <div key={index} className="bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-md text-xs flex items-center">
                            <span>{tag.trim()}</span>
                            <button
                              type="button"
                              className="ml-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                              onClick={() => {
                                const tagsArray = form.getValues('tags').split(',').map(t => t.trim());
                                const newTags = tagsArray.filter(t => t !== tag.trim()).join(', ');
                                form.setValue('tags', newTags);
                              }}
                            >
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M6 18L18 6M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </button>
                          </div>
                        )
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}