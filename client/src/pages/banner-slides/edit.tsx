import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useParams } from "wouter";
import { Upload, ImageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { insertBannerSlideSchema, type InsertBannerSlide, type BannerSlide } from "@shared/schema";
import { supabase } from "@/lib/supabase";

export default function EditBannerSlide() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  console.log("EditBannerSlide - ID from params:", id);
  
  if (!id) {
    console.log("No ID parameter found in route");
    return (
      <div className="p-6">
        <h1>Error: No banner slide ID provided</h1>
        <Link href="/admin/banner-slides">
          <Button>Back to Banner Slides</Button>
        </Link>
      </div>
    );
  }
  const queryClient = useQueryClient();
  const [desktopImagePreview, setDesktopImagePreview] = useState<string | null>(null);
  const [mobileImagePreview, setMobileImagePreview] = useState<string | null>(null);

  const { data: bannerSlide, isLoading } = useQuery<BannerSlide>({
    queryKey: [`/api/banner-slides/${id}`],
    enabled: !!id,
  });

  const form = useForm<InsertBannerSlide>({
    resolver: zodResolver(insertBannerSlideSchema),
    defaultValues: {
      title: "",
      desktopImageUrl: "",
      mobileImageUrl: "",
      bannerUrl: "",
      isActive: true,
      sortOrder: 1,
    },
  });

  useEffect(() => {
    if (bannerSlide) {
      form.reset({
        title: bannerSlide.title,
        desktopImageUrl: bannerSlide.desktopImageUrl,
        mobileImageUrl: bannerSlide.mobileImageUrl,
        bannerUrl: bannerSlide.bannerUrl || "",
        isActive: bannerSlide.isActive,
        sortOrder: bannerSlide.sortOrder || 1,
      });
      setDesktopImagePreview(bannerSlide.desktopImageUrl);
      setMobileImagePreview(bannerSlide.mobileImageUrl);
    }
  }, [bannerSlide, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: InsertBannerSlide) => {
      return apiRequest(`/api/banner-slides/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Banner slide updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides"] });
      queryClient.invalidateQueries({ queryKey: [`/api/banner-slides/${id}`] });
      setLocation("/admin/banner-slides");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update banner slide",
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = async (file: File, type: 'desktop' | 'mobile') => {
    if (!file) return;

    // Show file preview immediately
    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;
      if (type === 'desktop') {
        setDesktopImagePreview(imageUrl);
      } else {
        setMobileImagePreview(imageUrl);
      }
    };
    reader.readAsDataURL(file);

    try {
      // Upload to Supabase Storage
      const formData = new FormData();
      formData.append('image', file);

      // Get auth token
      const headers: Record<string, string> = {};
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          headers["Authorization"] = `Bearer ${session.access_token}`;
        }
      } catch (error) {
        console.error('Failed to get Supabase session for upload:', error);
      }

      const response = await fetch('/api/upload/banner-image', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to upload ${file.name}`);
      }

      const { imageUrl } = await response.json();
      
      // Set the actual Supabase URL in the form
      if (type === 'desktop') {
        form.setValue("desktopImageUrl", imageUrl);
      } else {
        form.setValue("mobileImageUrl", imageUrl);
      }

      toast({
        title: "Success",
        description: `${type === 'desktop' ? 'Desktop' : 'Mobile'} image uploaded successfully`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: `Failed to upload ${type === 'desktop' ? 'desktop' : 'mobile'} image`,
        variant: "destructive",
      });
      
      // Clear the preview if upload failed
      if (type === 'desktop') {
        setDesktopImagePreview(null);
        form.setValue("desktopImageUrl", "");
      } else {
        setMobileImagePreview(null);
        form.setValue("mobileImageUrl", "");
      }
    }
  };

  const onSubmit = (data: InsertBannerSlide) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!bannerSlide) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-semibold mb-2">Banner slide not found</h2>
        <p className="text-muted-foreground mb-4">The banner slide you're looking for doesn't exist.</p>
        <Link href="/admin/banner-slides">
          <Button>Back to Banner Slides</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Banner Slide</h1>
          <p className="text-muted-foreground">
            Update your banner slide information
          </p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Basic Info */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Banner Information</CardTitle>
                  <CardDescription>
                    Enter the title and URL for your banner slide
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
                          <Input placeholder="Enter banner title" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="bannerUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Banner URL</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="https://example.com or /products" 
                            {...field} 
                            value={field.value || ""}
                          />
                        </FormControl>
                        <FormDescription>
                          Optional link when banner is clicked
                        </FormDescription>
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
                            value={field.value || 1}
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
                            checked={field.value || false}
                            onCheckedChange={field.onChange}
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Image Uploads */}
            <div className="space-y-6">
              {/* Desktop Image */}
              <Card>
                <CardHeader>
                  <CardTitle>Desktop Image</CardTitle>
                  <CardDescription>
                    Upload an image for desktop displays (recommended: 1200x400px)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="desktopImageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Desktop Image</FormLabel>
                        <FormControl>
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                              {desktopImagePreview ? (
                                <div className="space-y-4">
                                  <img
                                    src={desktopImagePreview}
                                    alt="Desktop Preview"
                                    className="w-full h-32 object-cover rounded-md"
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setDesktopImagePreview(null);
                                        form.setValue("desktopImageUrl", "");
                                      }}
                                    >
                                      Remove
                                    </Button>
                                    <Label htmlFor="desktop-image-upload-edit" className="cursor-pointer">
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
                                <Label htmlFor="desktop-image-upload-edit" className="cursor-pointer">
                                  <div className="flex flex-col items-center justify-center py-6">
                                    <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                    <p className="text-sm text-gray-600 mb-1">
                                      Click to upload desktop image
                                    </p>
                                    <p className="text-xs text-gray-400">
                                      PNG, JPG, GIF up to 10MB
                                    </p>
                                  </div>
                                </Label>
                              )}
                              
                              <input
                                id="desktop-image-upload-edit"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleImageUpload(file, 'desktop');
                                }}
                              />
                            </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </CardContent>
              </Card>

              {/* Mobile Image */}
              <Card>
                <CardHeader>
                  <CardTitle>Mobile Image</CardTitle>
                  <CardDescription>
                    Upload an image for mobile displays (recommended: 600x300px)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <FormField
                    control={form.control}
                    name="mobileImageUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Mobile Image</FormLabel>
                        <FormControl>
                          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                              {mobileImagePreview ? (
                                <div className="space-y-4">
                                  <img
                                    src={mobileImagePreview}
                                    alt="Mobile Preview"
                                    className="w-full h-32 object-cover rounded-md"
                                  />
                                  <div className="flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        setMobileImagePreview(null);
                                        form.setValue("mobileImageUrl", "");
                                      }}
                                    >
                                      Remove
                                    </Button>
                                    <Label htmlFor="mobile-image-upload-edit" className="cursor-pointer">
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
                                <Label htmlFor="mobile-image-upload-edit" className="cursor-pointer">
                                  <div className="flex flex-col items-center justify-center py-6">
                                    <ImageIcon className="w-8 h-8 text-gray-400 mb-2" />
                                    <p className="text-sm text-gray-600 mb-1">
                                      Click to upload mobile image
                                    </p>
                                    <p className="text-xs text-gray-400">
                                      PNG, JPG, GIF up to 10MB
                                    </p>
                                  </div>
                                </Label>
                              )}
                              
                              <input
                                id="mobile-image-upload-edit"
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleImageUpload(file, 'mobile');
                                }}
                              />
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