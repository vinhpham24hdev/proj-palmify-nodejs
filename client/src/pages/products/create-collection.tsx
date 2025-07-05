import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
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
import { ProductImageUpload } from "@/components/ProductImageUpload";

const createCollectionSchema = z.object({
  name: z.string().min(1, "Collection name is required"),
  description: z.string().optional(),
  collectionType: z.enum(["manual", "smart"]).default("manual"),
  onlineStore: z.boolean().default(true),
  pointOfSale: z.boolean().default(false),
  themeTemplate: z.string().default("default"),
  imageUrl: z.string().optional(),
  searchEngineTitle: z.string().optional(),
  searchEngineDescription: z.string().optional(),
});

type CreateCollectionForm = z.infer<typeof createCollectionSchema>;

interface Product {
  id: number;
  name: string;
  sku: string;
  price: number;
  imageUrl?: string;
  collections?: string;
}

export default function CreateCollection() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState("best_selling");
  const [seoExpanded, setSeoExpanded] = useState(false);

  const form = useForm<CreateCollectionForm>({
    resolver: zodResolver(createCollectionSchema),
    defaultValues: {
      name: "",
      description: "",
      collectionType: "manual",
      onlineStore: true,
      pointOfSale: false,
      themeTemplate: "default",
      imageUrl: "",
      searchEngineTitle: "",
      searchEngineDescription: "",
    },
  });

  const { data: productsData, isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products"],
  });

  const products = productsData?.products || [];

  const createCollectionMutation = useMutation({
    mutationFn: (data: CreateCollectionForm) => apiRequest("/api/collections", "POST", data),
    onSuccess: () => {
      toast({
        title: "Collection created",
        description: "Your collection has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      setLocation("/admin/products/collections");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create collection",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: CreateCollectionForm) => {
    if (uploadedImages.length > 0) {
      data.imageUrl = uploadedImages[0];
    }
    createCollectionMutation.mutate(data);
  };

  const handleImageUpload = (imageUrl: string) => {
    setUploadedImages([imageUrl]);
    form.setValue("imageUrl", imageUrl);
  };

  const handleImageRemove = () => {
    setUploadedImages([]);
    form.setValue("imageUrl", "");
  };

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleProductToggle = (productId: number) => {
    setSelectedProducts(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const getSortedProducts = () => {
    let sorted = [...filteredProducts];
    switch (sortBy) {
      case "best_selling":
        return sorted; // Default order
      case "title_asc":
        return sorted.sort((a, b) => a.name.localeCompare(b.name));
      case "title_desc":
        return sorted.sort((a, b) => b.name.localeCompare(a.name));
      case "price_asc":
        return sorted.sort((a, b) => a.price - b.price);
      case "price_desc":
        return sorted.sort((a, b) => b.price - a.price);
      default:
        return sorted;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-6">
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
          <h1 className="text-2xl font-bold">Create collection</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Title */}
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Title</Label>
                    <Input
                      id="name"
                      placeholder="e.g. Summer collection, Under $100, Staff picks"
                      {...form.register("name")}
                      className="mt-1"
                    />
                    {form.formState.errors.name && (
                      <p className="text-sm text-red-600 mt-1">{form.formState.errors.name.message}</p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Description */}
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <Label htmlFor="description">Description</Label>
                  <RichTextEditor
                    value={form.watch("description") || ""}
                    onChange={(value) => form.setValue("description", value)}
                    placeholder="Write a description for your collection..."
                  />
                </div>
              </CardContent>
            </Card>

            {/* Collection Type */}
            <Card>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <Label>Collection type</Label>
                  <RadioGroup
                    value={form.watch("collectionType")}
                    onValueChange={(value) => form.setValue("collectionType", value as "manual" | "smart")}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start space-x-3">
                        <RadioGroupItem value="manual" id="manual" className="mt-1" />
                        <div className="flex-1">
                          <Label htmlFor="manual" className="font-medium">Manual</Label>
                          <p className="text-sm text-gray-500 mt-1">
                            Add products to this collection one by one. Learn more about{" "}
                            <a href="#" className="text-blue-600 hover:underline">manual collections</a>.
                          </p>
                        </div>
                      </div>
                      <div className="flex items-start space-x-3">
                        <RadioGroupItem value="smart" id="smart" className="mt-1" />
                        <div className="flex-1">
                          <Label htmlFor="smart" className="font-medium">Smart</Label>
                          <p className="text-sm text-gray-500 mt-1">
                            Existing and future products that match the conditions you set will automatically be added to this collection. Learn more about{" "}
                            <a href="#" className="text-blue-600 hover:underline">smart collections</a>.
                          </p>
                        </div>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              </CardContent>
            </Card>

            {/* Products Section */}
            <Card>
              <CardHeader>
                <CardTitle>Products</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex gap-4">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                        placeholder="Search products"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                    <Button variant="outline">Browse</Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Label htmlFor="sort">Sort:</Label>
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-48">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="best_selling">Best selling</SelectItem>
                        <SelectItem value="title_asc">Alphabetically, A-Z</SelectItem>
                        <SelectItem value="title_desc">Alphabetically, Z-A</SelectItem>
                        <SelectItem value="price_asc">Price, low to high</SelectItem>
                        <SelectItem value="price_desc">Price, high to low</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Products List */}
                  <div className="border rounded-lg p-8 text-center">
                    {productsLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
                      </div>
                    ) : getSortedProducts().length === 0 ? (
                      <div className="space-y-4">
                        <Package className="w-12 h-12 text-gray-400 mx-auto" />
                        <div>
                          <p className="font-medium text-gray-900 dark:text-gray-100">
                            There are no products in this collection.
                          </p>
                          <p className="text-sm text-gray-500 mt-1">
                            Search or browse to add products.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {getSortedProducts().map((product) => (
                          <div
                            key={product.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                            onClick={() => handleProductToggle(product.id)}
                          >
                            <div className="flex items-center gap-3">
                              <Checkbox
                                checked={selectedProducts.includes(product.id)}
                                onChange={() => {}} // Handled by parent onClick
                              />
                              <div className="w-10 h-10 bg-gray-200 dark:bg-gray-700 rounded border flex items-center justify-center">
                                {product.imageUrl ? (
                                  <img
                                    src={product.imageUrl}
                                    alt={product.name}
                                    className="w-full h-full object-cover rounded"
                                  />
                                ) : (
                                  <Package className="w-5 h-5 text-gray-400" />
                                )}
                              </div>
                              <div className="text-left">
                                <p className="font-medium">{product.name}</p>
                                <p className="text-sm text-gray-500">{product.sku}</p>
                              </div>
                            </div>
                            <p className="font-medium">${product.price}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Search Engine Listing */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Search engine listing</CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSeoExpanded(!seoExpanded)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <p className="text-sm text-gray-500 mb-4">
                  Add a title and description to see how this collection might appear in a search engine listing
                </p>
                
                {seoExpanded && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="searchEngineTitle">Search engine title</Label>
                      <Input
                        id="searchEngineTitle"
                        placeholder="Collection title"
                        {...form.register("searchEngineTitle")}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label htmlFor="searchEngineDescription">Search engine description</Label>
                      <Textarea
                        id="searchEngineDescription"
                        placeholder="Collection description"
                        {...form.register("searchEngineDescription")}
                        className="mt-1"
                        rows={3}
                      />
                    </div>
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
                  <Button variant="link" size="sm" className="text-blue-600">
                    Manage
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium">Sales channels</Label>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={form.watch("onlineStore")}
                            onCheckedChange={(checked) => form.setValue("onlineStore", checked as boolean)}
                          />
                          <span className="text-sm">Online Store</span>
                        </div>
                        <Eye className="w-4 h-4 text-gray-400" />
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            checked={form.watch("pointOfSale")}
                            onCheckedChange={(checked) => form.setValue("pointOfSale", checked as boolean)}
                          />
                          <span className="text-sm">Shop and Point of Sale</span>
                        </div>
                        <EyeOff className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Collection Image */}
            <Card>
              <CardHeader>
                <CardTitle>Image</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-8 text-center">
                    {uploadedImages.length > 0 ? (
                      <div className="space-y-4">
                        <img
                          src={uploadedImages[0]}
                          alt="Collection"
                          className="w-full h-32 object-cover rounded"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleImageRemove}
                        >
                          Remove image
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <Upload className="w-8 h-8 text-gray-400 mx-auto" />
                        <div>
                          <Button
                            variant="outline"
                            onClick={() => {
                              // Trigger file input click
                              const fileInput = document.createElement('input');
                              fileInput.type = 'file';
                              fileInput.accept = 'image/*';
                              fileInput.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  // Handle file upload here
                                  const reader = new FileReader();
                                  reader.onload = (e) => {
                                    const result = e.target?.result as string;
                                    handleImageUpload(result);
                                  };
                                  reader.readAsDataURL(file);
                                }
                              };
                              fileInput.click();
                            }}
                          >
                            Add image
                          </Button>
                          <p className="text-sm text-gray-500 mt-2">
                            or drop an image to upload
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Theme Template */}
            <Card>
              <CardHeader>
                <CardTitle>Theme template</CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <Select
                  value={form.watch("themeTemplate")}
                  onValueChange={(value) => form.setValue("themeTemplate", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Default collection</SelectItem>
                    <SelectItem value="grid">Grid layout</SelectItem>
                    <SelectItem value="list">List layout</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Save Button */}
        <div className="fixed bottom-6 right-6">
          <Button
            onClick={form.handleSubmit(handleSubmit)}
            disabled={createCollectionMutation.isPending}
            size="lg"
            className="shadow-lg"
          >
            {createCollectionMutation.isPending ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                <span>Saving...</span>
              </div>
            ) : (
              "Save"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}