import React, { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams, useLocation } from "wouter";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ArrowLeft, Search, Upload, Package, Edit, Eye, EyeOff } from "lucide-react";
import { RichTextEditor } from "@/components/ui/rich-text-editor";
import { ImageSelector } from "@/components/ImageSelector";

const collectionFormSchema = z.object({
  name: z.string().min(1, "Collection name is required"),
  description: z.string().optional(),
  brandId: z.number().optional(),
  collectionType: z.enum(["manual", "smart"]).default("manual"),
  onlineStore: z.boolean().default(true),
  pointOfSale: z.boolean().default(false),
  themeTemplate: z.string().default("default"),
  imageUrl: z.string().optional(),
  searchEngineTitle: z.string().optional(),
  searchEngineDescription: z.string().optional(),
});

type CollectionFormData = z.infer<typeof collectionFormSchema>;

interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  imageUrl?: string;
  collections?: string;
}

export default function CollectionForm() {
  const { toast } = useToast();
  const params = useParams();
  const [, setLocation] = useLocation();
  const collectionId = params.id;
  const isEditing = Boolean(collectionId);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [imageSelectorOpen, setImageSelectorOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string>("");

  const form = useForm<CollectionFormData>({
    resolver: zodResolver(collectionFormSchema),
    defaultValues: {
      name: "",
      description: "",
      brandId: undefined,
      collectionType: "manual",
      onlineStore: true,
      pointOfSale: false,
      themeTemplate: "default",
      imageUrl: "",
      searchEngineTitle: "",
      searchEngineDescription: "",
    }
  });

  // Fetch collection data when editing
  const { data: existingCollection, isLoading: isLoadingCollection } = useQuery({
    queryKey: [`/api/collections/${collectionId}`],
    enabled: isEditing,
  });

  // Fetch products for selection
  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
    select: (data: any) => data?.products || []
  });

  // Fetch brands for dropdown
  const { data: brands = [] } = useQuery({
    queryKey: ["/api/brands"],
    select: (data: any[]) => data || []
  });

  interface Product {
    id: number;
    name: string;
    sku: string;
    price: number;
    imageUrl?: string;
    collections?: string;
  }

  // Using dedicated API endpoint for better performance
  const { data: collectionProductsData } = useQuery({
    queryKey: [`/api/collections/${collectionId}/products`],
    enabled: isEditing && !!collectionId,
  });

  const collectionProducts = useMemo(() => {
    return collectionProductsData?.products || [];
  }, [collectionProductsData]);

  // Populate form when editing
  useEffect(() => {
    if (existingCollection && isEditing) {
      const collection = existingCollection as any;
      form.reset({
        name: collection.name || "",
        description: collection.description || "",
        brandId: collection.brandId || undefined,
        collectionType: "manual",
        onlineStore: true,
        pointOfSale: true,
        themeTemplate: "default",
        imageUrl: collection.imageUrl || ""
      });
      setSelectedImage(collection.imageUrl || "");
    }
  }, [existingCollection, isEditing, form]);

  // Set selected products when collection products are loaded
  useEffect(() => {
    if (collectionProducts.length > 0 && isEditing) {
      setSelectedProducts(collectionProducts.map((p: Product) => p.id));
    }
  }, [collectionProducts, isEditing]);

  // Save collection mutation
  const saveCollectionMutation = useMutation({
    mutationFn: async (data: CollectionFormData) => {
      const payload = {
        name: data.name,
        description: data.description,
        brandId: data.brandId || null,
        collectionType: data.collectionType,
        onlineStore: data.onlineStore,
        pointOfSale: data.pointOfSale,
        themeTemplate: data.themeTemplate,
        searchEngineTitle: data.searchEngineTitle,
        searchEngineDescription: data.searchEngineDescription,
        imageUrl: selectedImage || data.imageUrl || null
      };

      let collection;
      if (isEditing) {
        collection = await apiRequest(`/api/collections/${collectionId}`, "PUT", payload);
      } else {
        collection = await apiRequest("/api/collections", "POST", payload);
      }

      // Update products with collection assignment
      const collectionName = data.name;
      
      // First, remove collection from all products that had it but are no longer selected
      if (isEditing) {
        const currentlyAssigned = collectionProducts.map((p: Product) => p.id);
        const toRemove = currentlyAssigned.filter((id: number) => !selectedProducts.includes(id));
        
        for (const productId of toRemove) {
          const product = products.find((p: Product) => p.id === productId);
          if (product && product.collections) {
            const updatedCollections = product.collections
              .split(',')
              .map((c: string) => c.trim())
              .filter((c: string) => c !== collectionName)
              .join(',');
            
            await apiRequest(`/api/products/${productId}`, "PATCH", {
              collections: updatedCollections || null
            });
          }
        }
      }

      // Then, add collection to selected products
      for (const productId of selectedProducts) {
        const product = products.find((p: Product) => p.id === productId);
        if (product) {
          const existingCollections = product.collections ? product.collections.split(',').map((c: string) => c.trim()).filter(Boolean) : [];
          
          if (!existingCollections.includes(collectionName)) {
            const updatedCollections = [...existingCollections, collectionName].join(',');
            await apiRequest(`/api/products/${productId}`, "PATCH", {
              collections: updatedCollections
            });
          }
        }
      }

      return collection;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      toast({
        title: "Success",
        description: isEditing ? "Collection updated successfully" : "Collection created successfully"
      });
      setLocation("/admin/products/collections");
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });



  const handleSubmit = (data: CollectionFormData) => {
    if (!data.name.trim()) {
      toast({
        title: "Error",
        description: "Collection name is required",
        variant: "destructive"
      });
      return;
    }
    saveCollectionMutation.mutate(data);
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoadingCollection) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => setLocation("/admin/products/collections")}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <h1 className="text-2xl font-bold">
          {isEditing ? "Edit collection" : "Create collection"}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title */}
          <Card>
            <CardContent className="pt-6">
              <div>
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  placeholder="e.g. Summer collection, Under $100, Staff picks"
                  {...form.register("name")}
                  className="mt-2"
                />
              </div>
            </CardContent>
          </Card>

          {/* Brand */}
          <Card>
            <CardContent className="pt-6">
              <div>
                <Label htmlFor="brand">Brand (optional)</Label>
                <Select 
                  value={form.watch("brandId")?.toString() || "none"} 
                  onValueChange={(value) => {
                    form.setValue("brandId", value === "none" ? undefined : parseInt(value));
                  }}
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select a brand or leave empty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No specific brand</SelectItem>
                    {brands.map((brand: any) => (
                      <SelectItem key={brand.id} value={brand.id.toString()}>
                        {brand.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground mt-1">
                  Filter products by brand when users select this collection
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Description */}
          <Card>
            <CardContent className="pt-6">
              <div>
                <Label>Description</Label>
                <div className="mt-2">
                  <RichTextEditor
                    value={form.watch("description") || ""}
                    onChange={(content) => form.setValue("description", content)}
                    placeholder="Enter collection description..."
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Collection Type - Only show when creating */}
          {!isEditing && (
            <Card>
              <CardHeader>
                <CardTitle>Collection type</CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup 
                  value={form.watch("collectionType")} 
                  onValueChange={(value) => form.setValue("collectionType", value as "manual" | "smart")}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="manual" id="manual" />
                      <Label htmlFor="manual" className="font-medium">Manual</Label>
                    </div>
                    <p className="text-sm text-muted-foreground ml-6">
                      Add products to this collection one by one. 
                      <a href="#" className="text-primary ml-1">Learn more about manual collections</a>.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="smart" id="smart" />
                      <Label htmlFor="smart" className="font-medium">Smart</Label>
                    </div>
                    <p className="text-sm text-muted-foreground ml-6">
                      Existing and future products that match the conditions you set will automatically be added to this collection. 
                      <a href="#" className="text-primary ml-1">Learn more about smart collections</a>.
                    </p>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>
          )}

          {/* Search engine listing - Only show when creating */}
          {!isEditing && (
            <Card>
              <CardHeader>
                <CardTitle>Search engine listing</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Add a title and description to see how this collection might appear in a search engine listing
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="search-engine-title">Page title</Label>
                  <Input
                    id="search-engine-title"
                    placeholder="Collection name"
                    value={form.watch("searchEngineTitle")}
                    onChange={(e) => form.setValue("searchEngineTitle", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="search-engine-description">Meta description</Label>
                  <Textarea
                    id="search-engine-description"
                    placeholder="Collection description"
                    value={form.watch("searchEngineDescription")}
                    onChange={(e) => form.setValue("searchEngineDescription", e.target.value)}
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Products */}
          <Card>
            <CardHeader>
              <CardTitle>Products</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    placeholder="Search products"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button 
                  variant="outline"
                  onClick={() => setSearchTerm(searchTerm || " ")} // Trigger search display
                >
                  Browse
                </Button>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Sort:</span>
                  <Select defaultValue="best-selling">
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="best-selling">Best selling</SelectItem>
                      <SelectItem value="newest">Newest</SelectItem>
                      <SelectItem value="price-low">Price: Low to High</SelectItem>
                      <SelectItem value="price-high">Price: High to Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Search Results */}
              {searchTerm && (
                <div className="mb-4 p-4 border rounded-lg bg-muted/30">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium">Search Results</h4>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setSearchTerm("")}
                    >
                      Close
                    </Button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {filteredProducts.length === 0 ? (
                      <p className="text-muted-foreground text-sm">No products found</p>
                    ) : (
                      filteredProducts.map((product) => (
                        <div key={product.id} className="flex items-center gap-3 p-2 border rounded bg-background">
                          <Checkbox
                            checked={selectedProducts.includes(product.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setSelectedProducts([...selectedProducts, product.id]);
                              } else {
                                setSelectedProducts(selectedProducts.filter(id => id !== product.id));
                              }
                            }}
                          />
                          {product.imageUrl && (
                            <img 
                              src={product.imageUrl} 
                              alt={product.name}
                              className="w-8 h-8 object-cover rounded"
                            />
                          )}
                          <div className="flex-1">
                            <p className="font-medium text-sm">{product.name}</p>
                            <p className="text-xs text-muted-foreground">{product.sku}</p>
                          </div>
                          <p className="text-sm font-medium">${product.price.toFixed(2)}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {selectedProducts.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed rounded-lg">
                  <div className="w-16 h-16 mx-auto mb-4 bg-muted rounded-full flex items-center justify-center">
                    <Search className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-2">There are no products in this collection.</p>
                  <p className="text-muted-foreground">Search or browse to add products.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Show collection products when editing, otherwise filter from products list */}
                  {(isEditing ? collectionProducts : products.filter(product => selectedProducts.includes(product.id))).map((product) => (
                    <div key={product.id} className="flex items-center gap-3 p-3 border rounded-lg">
                      <Checkbox
                        checked={true}
                        onCheckedChange={() => {
                          setSelectedProducts(selectedProducts.filter(id => id !== product.id));
                        }}
                      />
                      {product.imageUrl && (
                        <img 
                          src={product.imageUrl} 
                          alt={product.name}
                          className="w-10 h-10 object-cover rounded"
                        />
                      )}
                      <div className="flex-1">
                        <p className="font-medium">{product.name}</p>
                        <p className="text-sm text-muted-foreground">{product.sku}</p>
                      </div>
                      <p className="font-medium">${product.price.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Publishing */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Publishing</CardTitle>
                <Button variant="link" size="sm" className="p-0 h-auto">
                  Manage
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Sales channels</Label>
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="online-store"
                        checked={form.watch("onlineStore")}
                        onCheckedChange={(checked) => form.setValue("onlineStore", checked as boolean)}
                      />
                      <Label htmlFor="online-store">Online Store</Label>
                    </div>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </Button>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="point-of-sale"
                      checked={form.watch("pointOfSale")}
                      onCheckedChange={(checked) => form.setValue("pointOfSale", checked as boolean)}
                    />
                    <Label htmlFor="point-of-sale">Point of Sale and Shop</Label>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Image */}
          <Card>
            <CardHeader>
              <CardTitle>Collection Image</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {selectedImage ? (
                  <div className="relative">
                    <img 
                      src={selectedImage} 
                      alt="Collection image" 
                      className="w-full h-48 object-cover rounded-lg border"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      className="absolute top-2 right-2"
                      onClick={() => setSelectedImage("")}
                    >
                      Remove
                    </Button>
                  </div>
                ) : (
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
                    <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600 mb-4">No image selected</p>
                    <Button
                      variant="outline"
                      onClick={() => setImageSelectorOpen(true)}
                    >
                      Choose Image
                    </Button>
                  </div>
                )}
                
                {selectedImage && (
                  <Button
                    variant="outline"
                    onClick={() => setImageSelectorOpen(true)}
                    className="w-full"
                  >
                    Change Image
                  </Button>
                )}
              </div>
              
              <ImageSelector
                open={imageSelectorOpen}
                onOpenChange={setImageSelectorOpen}
                onSelect={(imageUrls) => {
                  const imageUrl = imageUrls[0]; // Take first selected image for collections (single image)
                  setSelectedImage(imageUrl);
                  form.setValue("imageUrl", imageUrl);
                  setImageSelectorOpen(false);
                }}
                selectedImages={selectedImage ? [selectedImage] : []}
              />
            </CardContent>
          </Card>

          {/* Theme Template */}
          <Card>
            <CardHeader>
              <CardTitle>Theme template</CardTitle>
            </CardHeader>
            <CardContent>
              <Select 
                value={form.watch("themeTemplate")}
                onValueChange={(value) => form.setValue("themeTemplate", value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default collection</SelectItem>
                  <SelectItem value="featured">Featured collection</SelectItem>
                  <SelectItem value="minimal">Minimal collection</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Save Button */}
          <Button 
            onClick={form.handleSubmit(handleSubmit)}
            disabled={saveCollectionMutation.isPending}
            className="w-full"
          >
            {saveCollectionMutation.isPending ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                <span>Saving...</span>
              </div>
            ) : (
              "Save collection"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}