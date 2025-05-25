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
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ImageSelectorDialog } from "@/components/ui/image-selector-dialog";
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
  category: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  vendor: z.string().nullable().optional(),
  collections: z.string().nullable().optional(),
  tags: z.string().nullable().optional(),
  themeTemplate: z.string().nullable().optional(),
  imageUrl: z.string().nullable().optional(),
  imageGallery: z.array(z.string()).optional(),
  status: z.string().default("active"),
  publishingChannels: z.object({
    onlineStore: z.boolean().default(true),
    shop: z.boolean().default(false),
    pointOfSale: z.boolean().default(false)
  }).optional(),
});

type ProductFormValues = z.infer<typeof productFormSchema>;

export default function Products() {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // State for image management
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [imageSelectorOpen, setImageSelectorOpen] = useState(false);
  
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
      category: "",
      type: "",
      vendor: "",
      collections: "",
      tags: "",
      themeTemplate: "Default product",
      imageUrl: "",
      imageGallery: [],
      status: "active",
      publishingChannels: {
        onlineStore: true,
        shop: false,
        pointOfSale: false
      }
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
  
  // Handle image selection from dialog
  const handleImageSelected = (imageUrl: string) => {
    setUploadedImages(prev => [...prev, imageUrl]);
    form.setValue('imageGallery', [...uploadedImages, imageUrl]);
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
    <>
      <Header title="Add product" showBorder>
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
      </Header>
      
      <main className="container py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardContent className="pt-6">
                <Form {...form}>
                  <form className="space-y-6">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Short sleeve t-shirt" {...field} />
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
                            <div className="min-h-[200px] w-full border rounded-md">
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
                                className="min-h-[160px] border-none focus-visible:ring-0 focus-visible:ring-offset-0"
                                placeholder="Product description"
                                {...field}
                                value={field.value || ""}
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="imageGallery"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Media</FormLabel>
                          <FormControl>
                            <div className="flex flex-col gap-4">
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
                                    onClick={() => setImageSelectorOpen(true)}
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
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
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
                                      {form.watch('imageUrl') === image && (
                                        <div className="absolute top-2 left-2 bg-primary text-white text-xs px-1.5 py-0.5 rounded-md">
                                          Main
                                        </div>
                                      )}
                                    </div>
                                  ))}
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
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <FormControl>
                            <Select 
                              onValueChange={field.onChange} 
                              defaultValue={field.value || ""}
                            >
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder="Choose a product category" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="clothing">Clothing</SelectItem>
                                <SelectItem value="electronics">Electronics</SelectItem>
                                <SelectItem value="home">Home & Kitchen</SelectItem>
                                <SelectItem value="sports">Sports</SelectItem>
                                <SelectItem value="beauty">Beauty</SelectItem>
                                <SelectItem value="toys">Toys</SelectItem>
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormDescription>
                            Determines tax rates and adds metafields to improve search, filters, and cross-channel sales
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <div className="border-t pt-4">
                      <h3 className="text-lg font-medium mb-4">Pricing</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="price"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Price</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$</span>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    step="0.01" 
                                    className="pl-10"
                                    placeholder="0.00"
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
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Compare-at price</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$</span>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    step="0.01" 
                                    className="pl-10"
                                    placeholder="0.00"
                                    {...field}
                                    value={field.value || ""}
                                  />
                                  <span className="absolute right-3 top-2.5">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="mt-4">
                        <FormField
                          control={form.control}
                          name="chargeTax"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>Charge tax on this product</FormLabel>
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                        <FormField
                          control={form.control}
                          name="costPerItem"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Cost per item</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-2.5 text-gray-500 dark:text-gray-400">HK$</span>
                                  <Input 
                                    type="number" 
                                    min="0" 
                                    step="0.01" 
                                    className="pl-10"
                                    placeholder="0.00"
                                    {...field}
                                    value={field.value || ""}
                                  />
                                  <span className="absolute right-3 top-2.5">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                  </span>
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormItem>
                          <FormLabel>Profit</FormLabel>
                          <Input 
                            disabled
                            placeholder="--"
                          />
                        </FormItem>
                        
                        <FormItem>
                          <FormLabel>Margin</FormLabel>
                          <Input 
                            disabled
                            placeholder="--"
                          />
                        </FormItem>
                      </div>
                    </div>
                    
                    <div className="border-t pt-4">
                      <h3 className="text-lg font-medium mb-4">Inventory</h3>
                      
                      <FormField
                        control={form.control}
                        name="trackQuantity"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                            <FormControl>
                              <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <div className="space-y-1 leading-none">
                              <FormLabel>Track quantity</FormLabel>
                            </div>
                          </FormItem>
                        )}
                      />
                      
                      {form.watch("trackQuantity") && (
                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <FormLabel>Quantity</FormLabel>
                            <div className="flex gap-4">
                              <div className="text-sm text-muted-foreground pt-2">
                                Shop location
                              </div>
                              <FormField
                                control={form.control}
                                name="stockQuantity"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Input 
                                        type="number" 
                                        min="0" 
                                        step="1"
                                        placeholder="0"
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
                        </div>
                      )}
                      
                      <div className="mt-4">
                        <FormField
                          control={form.control}
                          name="continueSelling"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                  disabled={!form.watch("trackQuantity")}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>Continue selling when out of stock</FormLabel>
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                      
                      <div className="mt-4">
                        <FormField
                          control={form.control}
                          name="sku"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-start space-x-3 space-y-0 p-2">
                              <FormControl>
                                <Checkbox
                                  checked={!!field.value}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      field.onChange("");
                                    } else {
                                      field.onChange(undefined);
                                    }
                                  }}
                                />
                              </FormControl>
                              <div className="space-y-1 leading-none">
                                <FormLabel>This product has a SKU or barcode</FormLabel>
                              </div>
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
          
          <div className="space-y-6">
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Status</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select product status" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <FormLabel>Publishing</FormLabel>
                    <Button variant="outline" size="sm" className="text-primary">
                      Manage
                    </Button>
                  </div>
                  
                  <div className="space-y-4 mt-2">
                    <FormField
                      control={form.control}
                      name="publishingChannels.onlineStore"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-3 space-y-0 rounded-md border p-3">
                          <div className="flex items-center space-x-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                            </svg>
                            <span>Online Store</span>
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
                      name="publishingChannels.shop"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-3 space-y-0 rounded-md border p-3">
                          <div className="flex items-center space-x-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                            </svg>
                            <span>Shop</span>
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
                      name="publishingChannels.pointOfSale"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-3 space-y-0 rounded-md border p-3">
                          <div className="flex items-center space-x-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                            </svg>
                            <span>Point of Sale</span>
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
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <FormLabel>Product organization</FormLabel>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g. T-shirt, Shoes"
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
                    name="vendor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vendor</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g. Nike, Apple"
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
                    name="collections"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Collections</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g. Summer, Winter"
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
                    name="tags"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Tags</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="e.g. new, sale"
                            {...field}
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="themeTemplate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Theme template</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          defaultValue={field.value || "default"}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select template" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="default">Default product</SelectItem>
                            <SelectItem value="featured">Featured product</SelectItem>
                            <SelectItem value="sale">Sale product</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Image Selector Dialog */}
      <ImageSelectorDialog
        open={imageSelectorOpen}
        onOpenChange={setImageSelectorOpen}
        onImageSelected={handleImageSelected}
        existingImages={uploadedImages}
        title="Select Image"
      />
    </>
  );
}