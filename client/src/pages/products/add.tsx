import { useState, useRef } from "react";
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

export default function AddProduct() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [showImageSelector, setShowImageSelector] = useState(false);
  const [selectedImages, setSelectedImages] = useState<Set<number>>(new Set());
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string>("");

  // State for variant management
  const [variantOptions, setVariantOptions] = useState<Array<{ name: string; values: string[] }>>([]);
  const [optionName, setOptionName] = useState("");
  const [optionValues, setOptionValues] = useState("");
  const [generatedVariants, setGeneratedVariants] = useState<any[]>([]);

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

  // Fetch brands for dropdown
  const { data: brands = [] } = useQuery({
    queryKey: ['/api/brands'],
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
      subcategory: null,
      type: null,
      vendor: null,
      brand: null,
      collections: null,
      tags: null,
      sku: "",
      stockQuantity: 0,
      trackQuantity: true,
      continueSelling: false,
      isActive: true,
      chargeTax: true,
      hasVariants: false,
      hasSku: false,
      imageUrl: null,
      imageGallery: [],
    },
  });

  // Mutation for adding a product
  const addProductMutation = useMutation({
    mutationFn: async (data: ProductFormValues) => {
      const response = await apiRequest('/api/products', 'POST', data);
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "The product has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/products'] });
      setLocation('/admin/products');
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add product. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data: ProductFormValues) => {
    // Set primary image from uploaded images
    if (uploadedImages.length > 0) {
      data.imageUrl = uploadedImages[0];
      data.imageGallery = uploadedImages;
    }

    addProductMutation.mutate(data);
  };

  // Handle file upload
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;

    const formData = new FormData();
    Array.from(files).forEach((file) => {
      formData.append('images', file);
    });

    try {
      // Get auth token for the request
      const headers: Record<string, string> = {};
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/api/upload/products', {
        method: 'POST',
        headers,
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

  // Generate SKU
  const generateSKU = () => {
    const productName = form.getValues('name') || 'PRODUCT';
    const vendor = form.getValues('vendor') || 'STORE';
    const timestamp = Date.now().toString().slice(-6);
    
    // Create SKU from product name and vendor initials
    const nameInitials = productName
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .slice(0, 3);
    
    const vendorInitials = vendor
      .split(' ')
      .map(word => word.charAt(0).toUpperCase())
      .join('')
      .slice(0, 2);
    
    const generatedSKU = `${nameInitials}${vendorInitials}-${timestamp}`;
    form.setValue('sku', generatedSKU);
    
    toast({
      title: "SKU Generated",
      description: `Generated SKU: ${generatedSKU}`,
    });
  };

  // Add variant option
  const addVariantOption = () => {
    if (optionName && optionValues) {
      const values = optionValues.split(',').map(v => v.trim()).filter(v => v);
      const newOption = { name: optionName, values };
      setVariantOptions([...variantOptions, newOption]);
      setOptionName("");
      setOptionValues("");
      generateVariants([...variantOptions, newOption]);
    }
  };

  // Generate variants
  const generateVariants = (options: Array<{ name: string; values: string[] }>) => {
    if (options.length === 0) {
      setGeneratedVariants([]);
      return;
    }

    const combinations = options.reduce((acc, option) => {
      if (acc.length === 0) {
        return option.values.map(value => ({ [option.name]: value }));
      }
      
      const newCombinations = [];
      for (const existing of acc) {
        for (const value of option.values) {
          newCombinations.push({ ...existing, [option.name]: value });
        }
      }
      return newCombinations;
    }, [] as Array<Record<string, string>>);

    const variants = combinations.map((combination, index) => ({
      id: `variant-${index}`,
      options: combination,
      price: form.getValues('price') || 0,
      comparePrice: form.getValues('comparePrice') || null,
      sku: `${form.getValues('sku')}-${index + 1}`,
      stockQuantity: form.getValues('stockQuantity') || 0,
      imageUrl: null,
    }));

    setGeneratedVariants(variants);
  };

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
          <span className="text-gray-500">Add product</span>
        </div>
        
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-semibold">Add product</h1>
          <div className="flex items-center gap-4">
            <Button 
              variant="outline"
              onClick={() => setLocation('/admin/products')}
            >
              Cancel
            </Button>
            <Button 
              onClick={form.handleSubmit(onSubmit)}
              disabled={addProductMutation.isPending}
            >
              {addProductMutation.isPending ? 'Creating...' : 'Save product'}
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
                      draggable={true}
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", index.toString());
                        e.dataTransfer.effectAllowed = "move";
                        e.currentTarget.classList.add("opacity-50");
                      }}
                      onDragEnd={(e) => {
                        e.currentTarget.classList.remove("opacity-50");
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        e.currentTarget.classList.add("border-blue-500", "border-2");
                      }}
                      onDragLeave={(e) => {
                        e.currentTarget.classList.remove("border-blue-500", "border-2");
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.currentTarget.classList.remove("border-blue-500", "border-2");
                        const draggedIndex = parseInt(e.dataTransfer.getData("text/plain"));
                        const targetIndex = index;
                        
                        if (draggedIndex !== targetIndex) {
                          const newImages = [...uploadedImages];
                          const draggedImage = newImages[draggedIndex];
                          newImages.splice(draggedIndex, 1);
                          newImages.splice(targetIndex, 0, draggedImage);
                          setUploadedImages(newImages);
                          // Clear selections after reordering
                          setSelectedImages(new Set());
                        }
                      }}
                    >
                      <img 
                        src={image} 
                        alt={`Product ${index + 1}`} 
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          setLightboxImage(image);
                          setLightboxOpen(true);
                        }}
                      />
                      {index === 0 && (
                        <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                          Main
                        </div>
                      )}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <input
                          type="checkbox"
                          className="w-4 h-4 rounded border-2 border-white bg-white/80 backdrop-blur-sm checked:bg-blue-500 checked:border-blue-500"
                          checked={selectedImages.has(index)}
                          onChange={(e) => {
                            const newSelected = new Set(selectedImages);
                            if (e.target.checked) {
                              newSelected.add(index);
                            } else {
                              newSelected.delete(index);
                            }
                            setSelectedImages(newSelected);
                          }}
                        />
                      </div>
                    </div>
                  ))}
                  
                  {/* Add more images button */}
                  <div 
                    className="aspect-square rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 flex items-center justify-center hover:border-gray-400 hover:bg-gray-100 transition-colors cursor-pointer"
                    onClick={() => setShowImageSelector(true)}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                </div>
              ) : (
                <div className="border rounded-md border-dashed p-10 flex flex-col items-center justify-center text-center">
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
                      onClick={() => setShowImageSelector(true)}
                      className="rounded-md px-4"
                    >
                      Select existing
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Accepts images, videos, or 3D models
                  </p>
                </div>
              )}
              
              <input
                type="file"
                ref={fileInputRef}
                multiple
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </CardContent>
          </Card>

          {/* Pricing */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Pricing</h3>
              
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
                  {form.formState.errors.price && (
                    <p className="text-sm text-red-600 mt-1">{form.formState.errors.price.message}</p>
                  )}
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
                  </div>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="chargeTax"
                  {...form.register("chargeTax")}
                />
                <Label htmlFor="chargeTax">Charge tax on this product</Label>
              </div>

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
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  Customers won't see this
                </p>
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

                {form.watch("hasSku") && (
                  <div className="mt-4">
                    <Label htmlFor="sku">SKU (Stock Keeping Unit)</Label>
                    <div className="flex gap-2 mt-1">
                      <Input 
                        id="sku"
                        placeholder="SKU-001"
                        {...form.register("sku")}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={generateSKU}
                        className="px-3"
                      >
                        Generate
                      </Button>
                    </div>
                    {form.formState.errors.sku && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.sku.message}</p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Shipping */}
          <Card>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <h3 className="text-lg font-medium mb-4">Shipping</h3>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="isPhysicalProduct" 
                    checked={form.watch("isPhysicalProduct")}
                    onCheckedChange={(checked) => form.setValue("isPhysicalProduct", checked as boolean)}
                  />
                  <label
                    htmlFor="isPhysicalProduct"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    This is a physical product
                  </label>
                </div>

                {form.watch("isPhysicalProduct") && (
                  <div className="mt-4">
                    <Label htmlFor="weight">Weight</Label>
                    <div className="flex gap-2 mt-1">
                      <Input 
                        id="weight"
                        type="number" 
                        min="0" 
                        step="0.1"
                        placeholder="0.0"
                        className="flex-1"
                        {...form.register("weight", { valueAsNumber: true })}
                      />
                      <Select 
                        value={form.watch("weightUnit") || "lb"}
                        onValueChange={(value) => form.setValue("weightUnit", value)}
                      >
                        <SelectTrigger className="w-20">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="lb">lb</SelectItem>
                          <SelectItem value="oz">oz</SelectItem>
                          <SelectItem value="kg">kg</SelectItem>
                          <SelectItem value="g">g</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {form.formState.errors.weight && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.weight.message}</p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Variants */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Variants</h3>
                <Switch
                  checked={form.watch("hasVariants")}
                  onCheckedChange={(checked) => {
                    form.setValue("hasVariants", checked);
                    if (!checked) {
                      setVariantOptions([]);
                      setGeneratedVariants([]);
                    }
                  }}
                />
              </div>

              {form.watch("hasVariants") && (
                <div className="space-y-4">
                  <p className="text-sm text-muted-foreground">
                    Add options like size or color. Buyers will see them as dropdown menus.
                  </p>

                  {/* Variant Options */}
                  {variantOptions.map((option, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">{option.name}</h4>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newOptions = variantOptions.filter((_, i) => i !== index);
                            setVariantOptions(newOptions);
                            generateVariants(newOptions);
                          }}
                        >
                          Remove
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {option.values.map((value, valueIndex) => (
                          <span
                            key={valueIndex}
                            className="bg-muted px-2 py-1 rounded text-sm"
                          >
                            {value}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Add Variant Option Form */}
                  <div className="border rounded-lg p-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="optionName">Option name</Label>
                        <Input
                          id="optionName"
                          placeholder="Size, Color, etc."
                          value={optionName}
                          onChange={(e) => setOptionName(e.target.value)}
                        />
                      </div>
                      <div>
                        <Label htmlFor="optionValues">Option values</Label>
                        <Input
                          id="optionValues"
                          placeholder="Small, Medium, Large (comma separated)"
                          value={optionValues}
                          onChange={(e) => setOptionValues(e.target.value)}
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={addVariantOption}
                      disabled={!optionName || !optionValues}
                    >
                      Add option
                    </Button>
                  </div>

                  {/* Generated Variants */}
                  {generatedVariants.length > 0 && (
                    <div className="space-y-4">
                      <h4 className="font-medium">Variants ({generatedVariants.length})</h4>
                      <div className="space-y-2">
                        {generatedVariants.map((variant, index) => (
                          <div key={index} className="border rounded-lg p-4">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                              <div>
                                <Label className="text-sm font-medium">
                                  {Object.entries(variant.options).map(([key, value]) => `${key}: ${value}`).join(', ')}
                                </Label>
                              </div>
                              <div>
                                <Label htmlFor={`variant-price-${index}`} className="text-sm">Price</Label>
                                <Input
                                  id={`variant-price-${index}`}
                                  type="number"
                                  step="0.01"
                                  value={variant.price}
                                  onChange={(e) => {
                                    const newVariants = [...generatedVariants];
                                    newVariants[index].price = parseFloat(e.target.value) || 0;
                                    setGeneratedVariants(newVariants);
                                  }}
                                />
                              </div>
                              <div>
                                <Label htmlFor={`variant-sku-${index}`} className="text-sm">SKU</Label>
                                <Input
                                  id={`variant-sku-${index}`}
                                  value={variant.sku}
                                  onChange={(e) => {
                                    const newVariants = [...generatedVariants];
                                    newVariants[index].sku = e.target.value;
                                    setGeneratedVariants(newVariants);
                                  }}
                                />
                              </div>
                              <div>
                                <Label htmlFor={`variant-quantity-${index}`} className="text-sm">Quantity</Label>
                                <Input
                                  id={`variant-quantity-${index}`}
                                  type="number"
                                  min="0"
                                  value={variant.stockQuantity}
                                  onChange={(e) => {
                                    const newVariants = [...generatedVariants];
                                    newVariants[index].stockQuantity = parseInt(e.target.value) || 0;
                                    setGeneratedVariants(newVariants);
                                  }}
                                />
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

        {/* Right Column - Sidebar */}
        <div className="space-y-6">
          {/* Product status */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Product status</h3>
              <Select 
                value={form.watch("isActive") ? "active" : "draft"} 
                onValueChange={(value) => form.setValue("isActive", value === "active")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Publishing */}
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

          {/* Product organization */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Product organization</h3>
              
              <div>
                <Label htmlFor="type">Product type</Label>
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
                <Label htmlFor="category">Category</Label>
                <Select 
                  onValueChange={(value) => form.setValue("category", value)}
                  value={form.watch("category") || ""}
                  disabled={isLoadingCategories}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={isLoadingCategories ? "Loading..." : "Choose a category"} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories
                      .filter((category: any) => category.isActive)
                      .map((category: any) => (
                        <SelectItem key={category.id} value={category.name}>
                          {category.name}
                        </SelectItem>
                      ))
                    }
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="collections">Collections</Label>
                <Input 
                  id="collections"
                  placeholder="e.g., Summer Collection"
                  {...form.register("collections")}
                />
              </div>

              <div>
                <Label htmlFor="tags">Tags</Label>
                <Input 
                  id="tags"
                  placeholder="Enter tags separated by commas"
                  {...form.register("tags")}
                />
              </div>
            </CardContent>
          </Card>

          {/* SEO */}
          <Card>
            <CardContent className="pt-6 space-y-4">
              <h3 className="text-lg font-medium">Search engine listing preview</h3>
              <div className="border rounded-lg p-4 bg-muted/50">
                <div className="text-blue-600 text-sm hover:underline cursor-pointer">
                  {form.watch('name') || 'Add a product title'}
                </div>
                <div className="text-green-600 text-xs mt-1">
                  https://yourstore.com/products/{form.watch('name')?.toLowerCase().replace(/\s+/g, '-') || 'product-handle'}
                </div>
                <div className="text-sm text-muted-foreground mt-2">
                  {form.watch('description') ? 
                    form.watch('description')?.substring(0, 160) + (form.watch('description')!.length > 160 ? '...' : '') : 
                    'Add a product description to see how this product might appear in a search engine listing.'
                  }
                </div>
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

      {/* Lightbox Modal */}
      <Dialog open={lightboxOpen} onOpenChange={setLightboxOpen}>
        <DialogContent className="max-w-4xl w-full p-0 bg-black/90 border-none">
          <div className="relative w-full h-[80vh] flex items-center justify-center">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-4 right-4 z-10 text-white hover:bg-white/20"
              onClick={() => setLightboxOpen(false)}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </Button>
            <img
              src={lightboxImage}
              alt="Large view"
              className="max-w-full max-h-full object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}