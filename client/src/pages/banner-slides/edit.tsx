import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "wouter";
import { ArrowLeft, Upload, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertBannerSlideSchema, type InsertBannerSlide, type BannerSlide } from "@shared/schema";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

export default function EditBannerSlidePage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { id } = useParams();
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const { data: slide, isLoading } = useQuery<BannerSlide>({
    queryKey: ["/api/banner-slides", id],
    queryFn: () => apiRequest("GET", `/api/banner-slides/${id}`),
  });

  const form = useForm<InsertBannerSlide>({
    resolver: zodResolver(insertBannerSlideSchema),
    defaultValues: {
      title: "",
      subtitle: "",
      description: "",
      imageUrl: "",
      buttonText: "",
      buttonUrl: "",
      sortOrder: 1,
      isActive: true,
    },
  });

  useEffect(() => {
    if (slide) {
      form.reset({
        title: slide.title,
        subtitle: slide.subtitle || "",
        description: slide.description || "",
        imageUrl: slide.imageUrl,
        buttonText: slide.buttonText || "",
        buttonUrl: slide.buttonUrl || "",
        sortOrder: slide.sortOrder || 1,
        isActive: slide.isActive || true,
      });
      setImagePreview(slide.imageUrl);
    }
  }, [slide, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: InsertBannerSlide) => {
      return await apiRequest("PATCH", `/api/banner-slides/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides"] });
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides", id] });
      toast({
        title: "Success",
        description: "Banner slide updated successfully",
      });
      setLocation("/banner-slides");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update banner slide",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        setImagePreview(result);
        form.setValue("imageUrl", result);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = (data: InsertBannerSlide) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="h-96 bg-gray-200 rounded animate-pulse" />
      </div>
    );
  }

  if (!slide) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/banner-slides">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Banner Slide Not Found</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/banner-slides">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Edit Banner Slide</h1>
          <p className="text-muted-foreground">
            Update banner slide: {slide.title}
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left Column - Form Fields */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Information</CardTitle>
                  <CardDescription>
                    Update the basic details for your banner slide
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Title *</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter slide title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="subtitle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Subtitle</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter subtitle (optional)" {...field} />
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
                          <Textarea 
                            placeholder="Enter description (optional)" 
                            rows={3}
                            {...field} 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Call to Action</CardTitle>
                  <CardDescription>
                    Update the optional button for your banner slide
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="buttonText"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Button Text</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., Shop Now, Learn More" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="buttonUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Button URL</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g., /products, https://example.com" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Settings</CardTitle>
                  <CardDescription>
                    Configure slide display settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <FormField
                    control={form.control}
                    name="sortOrder"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sort Order</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1"
                            placeholder="1" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          />
                        </FormControl>
                        <FormDescription>
                          Lower numbers appear first in the slider
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Active</FormLabel>
                          <FormDescription>
                            Make this slide visible on the homepage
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
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Image Upload */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Banner Image</CardTitle>
                  <CardDescription>
                    Update the image for your banner slide (recommended: 1200x400px)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Image</FormLabel>
                        <FormControl>
                          <div className="space-y-4">
                            <Input 
                              placeholder="Enter image URL or upload below" 
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                                if (e.target.value && !imagePreview) {
                                  setImagePreview(e.target.value);
                                }
                              }}
                            />
                            
                            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                              {imagePreview ? (
                                <div className="space-y-4">
                                  <img
                                    src={imagePreview}
                                    alt="Preview"
                                    className="w-full h-32 object-cover rounded-md"
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setImagePreview(null);
                                        form.setValue("imageUrl", "");
                                      }}
                                    >
                                      Remove
                                    </Button>
                                    <Label htmlFor="image-upload" className="cursor-pointer">
                                      <Button type="button" variant="outline" size="sm" asChild>
                                        <span>
                                          <Upload className="w-4 h-4 mr-2" />
                                          Change Image
                                        </span>
                                      </Button>
                                    </Label>
                                  </div>
                                </div>
                              ) : (
                                <Label htmlFor="image-upload" className="cursor-pointer">
                                  <div className="flex flex-col items-center justify-center py-6">
                                    <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                    <p className="text-sm text-gray-600 mb-1">
                                      Click to upload an image
                                    </p>
                                    <p className="text-xs text-gray-400">
                                      PNG, JPG, GIF up to 10MB
                                    </p>
                                  </div>
                                </Label>
                              )}
                              
                              <input
                                id="image-upload"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={handleImageUpload}
                              />
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button 
              type="submit" 
              disabled={updateMutation.isPending}
              className="min-w-[120px]"
            >
              {updateMutation.isPending ? "Updating..." : "Update Slide"}
            </Button>
            <Link href="/banner-slides">
              <Button variant="outline">Cancel</Button>
            </Link>
          </div>
        </form>
      </Form>
    </div>
  );
}