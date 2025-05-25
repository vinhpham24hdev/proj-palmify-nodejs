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
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function Products() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  
  // State for variant management
  const [selectedVariants, setSelectedVariants] = useState<string[]>([]);
  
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
                      defaultValue={form.getValues("category") || ""}
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue placeholder="Choose a product category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="clothing">Clothing</SelectItem>
                        <SelectItem value="electronics">Electronics</SelectItem>
                        <SelectItem value="home">Home & Kitchen</SelectItem>
                        <SelectItem value="sports">Sports</SelectItem>
                        <SelectItem value="beauty">Beauty</SelectItem>
                        <SelectItem value="toys">Toys</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-sm text-muted-foreground mt-1">
                      Determines tax rates and adds metafields to improve search, filters, and cross-channel sales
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
                  <div className="flex justify-between items-center">
                    <h3 className="text-lg font-medium">Variants</h3>
                    <Button variant="outline" size="sm" className="text-primary">
                      Add option
                    </Button>
                  </div>
                  
                  <div className="mt-2">
                    <p className="text-sm text-muted-foreground">
                      Add options like size or color to create variants of this product. Each combination creates a unique SKU that customers can purchase.
                    </p>
                  </div>
                  
                  <div className="mt-4 flex items-center gap-4">
                    <Button 
                      variant={selectedVariants.includes('size') ? "default" : "outline"}
                      onClick={() => {
                        if (selectedVariants.includes('size')) {
                          setSelectedVariants(selectedVariants.filter(v => v !== 'size'));
                          toast({
                            title: "Size variant removed",
                            description: "Size option has been removed from variants"
                          });
                        } else {
                          setSelectedVariants([...selectedVariants, 'size']);
                          toast({
                            title: "Size variant added",
                            description: "Size option has been added to variants"
                          });
                        }
                      }}
                    >
                      Size
                    </Button>
                    <Button 
                      variant={selectedVariants.includes('color') ? "default" : "outline"}
                      onClick={() => {
                        if (selectedVariants.includes('color')) {
                          setSelectedVariants(selectedVariants.filter(v => v !== 'color'));
                          toast({
                            title: "Color variant removed",
                            description: "Color option has been removed from variants"
                          });
                        } else {
                          setSelectedVariants([...selectedVariants, 'color']);
                          toast({
                            title: "Color variant added",
                            description: "Color option has been added to variants"
                          });
                        }
                      }}
                    >
                      Color
                    </Button>
                    <Button 
                      variant={selectedVariants.includes('material') ? "default" : "outline"}
                      onClick={() => {
                        if (selectedVariants.includes('material')) {
                          setSelectedVariants(selectedVariants.filter(v => v !== 'material'));
                          toast({
                            title: "Material variant removed",
                            description: "Material option has been removed from variants"
                          });
                        } else {
                          setSelectedVariants([...selectedVariants, 'material']);
                          toast({
                            title: "Material variant added",
                            description: "Material option has been added to variants"
                          });
                        }
                      }}
                    >
                      Material
                    </Button>
                    <Button 
                      variant={selectedVariants.includes('style') ? "default" : "outline"}
                      onClick={() => {
                        if (selectedVariants.includes('style')) {
                          setSelectedVariants(selectedVariants.filter(v => v !== 'style'));
                          toast({
                            title: "Style variant removed",
                            description: "Style option has been removed from variants"
                          });
                        } else {
                          setSelectedVariants([...selectedVariants, 'style']);
                          toast({
                            title: "Style variant added",
                            description: "Style option has been added to variants"
                          });
                        }
                      }}
                    >
                      Style
                    </Button>
                    <Button 
                      variant="outline" 
                      className="ml-2"
                      onClick={() => {
                        // This would typically open a dialog to create custom variant
                        toast({
                          title: "Custom variant",
                          description: "Add a custom variant option"
                        });
                      }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Custom
                    </Button>
                  </div>
                  
                  {selectedVariants.length > 0 && (
                    <div className="mt-6 border rounded-md p-4">
                      <h4 className="font-medium mb-3">Variant Options</h4>
                      <div className="space-y-4">
                        {selectedVariants.includes('size') && (
                          <div>
                            <Label htmlFor="sizeValues">Size Values</Label>
                            <Input 
                              id="sizeValues"
                              placeholder="S, M, L, XL"
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Separate values with commas
                            </p>
                          </div>
                        )}
                        
                        {selectedVariants.includes('color') && (
                          <div>
                            <Label htmlFor="colorValues">Color Values</Label>
                            <Input 
                              id="colorValues"
                              placeholder="Red, Blue, Green"
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Separate values with commas
                            </p>
                          </div>
                        )}
                        
                        {selectedVariants.includes('material') && (
                          <div>
                            <Label htmlFor="materialValues">Material Values</Label>
                            <Input 
                              id="materialValues"
                              placeholder="Cotton, Polyester, Wool"
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Separate values with commas
                            </p>
                          </div>
                        )}
                        
                        {selectedVariants.includes('style') && (
                          <div>
                            <Label htmlFor="styleValues">Style Values</Label>
                            <Input 
                              id="styleValues"
                              placeholder="Casual, Formal, Sport"
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Separate values with commas
                            </p>
                          </div>
                        )}
                      </div>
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
                  
                  {form.watch("trackQuantity") && (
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
                    <Input 
                      id="vendor"
                      placeholder="e.g. Nike, Apple"
                      className="mt-1"
                      {...form.register("vendor")}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="collections">Collections</Label>
                    <Input 
                      id="collections"
                      placeholder="e.g. Summer, Winter"
                      className="mt-1"
                      {...form.register("collections")}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="tags">Tags</Label>
                    <Input 
                      id="tags"
                      placeholder="e.g. new, sale"
                      className="mt-1"
                      {...form.register("tags")}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="themeTemplate">Theme template</Label>
                    <Select 
                      onValueChange={(value) => form.setValue("themeTemplate", value)}
                      defaultValue={form.getValues("themeTemplate") || "default"}
                    >
                      <SelectTrigger className="w-full mt-1">
                        <SelectValue placeholder="Default product" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="default">Default product</SelectItem>
                        <SelectItem value="featured">Featured product</SelectItem>
                        <SelectItem value="sale">Sale product</SelectItem>
                      </SelectContent>
                    </Select>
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