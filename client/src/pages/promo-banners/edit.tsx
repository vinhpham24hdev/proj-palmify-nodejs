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
import { Textarea } from "@/components/ui/textarea";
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
import { insertPromoBannerSchema, type InsertPromoBanner, type PromoBanner } from "@shared/schema";
import { supabase } from "@/lib/supabase";

export default function EditPromoBanner() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const [desktopImagePreview, setDesktopImagePreview] = useState<string>("");
  const [mobileImagePreview, setMobileImagePreview] = useState<string>("");
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);

  const { data: banner, isLoading } = useQuery({
    queryKey: ["/api/promo-banners", id],
    queryFn: () => apiRequest(`/api/promo-banners/${id}`, "GET") as Promise<PromoBanner>,
    enabled: !!id,
  });

  const form = useForm<InsertPromoBanner>({
    resolver: zodResolver(insertPromoBannerSchema),
    defaultValues: {
      title: "",
      desktopImageUrl: "",
      mobileImageUrl: "",
      bannerUrl: "",
      description: "",
      promoCode: "",
      isActive: true,
      sortOrder: 1,
    },
  });

  // Load banner data when it's available
  useEffect(() => {
    if (banner) {
      form.reset({
        title: banner.title,
        desktopImageUrl: banner.desktopImageUrl,
        mobileImageUrl: banner.mobileImageUrl,
        bannerUrl: banner.bannerUrl || "",
        description: banner.description || "",
        promoCode: banner.promoCode || "",
        isActive: banner.isActive ?? true,
        sortOrder: banner.sortOrder || 1,
      });
      setDesktopImagePreview(banner.desktopImageUrl);
      setMobileImagePreview(banner.mobileImageUrl);
    }
  }, [banner, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: InsertPromoBanner) => {
      return apiRequest(`/api/promo-banners/${id}`, "PUT", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Promo banner updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/promo-banners"] });
      queryClient.invalidateQueries({ queryKey: ["/api/promo-banners", id] });
      setLocation("/admin/promo-banners");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update promo banner",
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

      if (type === 'desktop') {
        setUploadingDesktop(true);
      } else {
        setUploadingMobile(true);
      }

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

      const response = await fetch('/api/uploads/promo-banners', {
        method: 'POST',
        headers,
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload image');
      }

      const { url } = await response.json();

      // Update form with uploaded URL
      if (type === 'desktop') {
        form.setValue('desktopImageUrl', url);
      } else {
        form.setValue('mobileImageUrl', url);
      }

      toast({
        title: "Success",
        description: `${type === 'desktop' ? 'Desktop' : 'Mobile'} image uploaded successfully`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Error",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    } finally {
      if (type === 'desktop') {
        setUploadingDesktop(false);
      } else {
        setUploadingMobile(false);
      }
    }
  };

  const onSubmit = (data: InsertPromoBanner) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-32">
          <div className="text-lg">Loading promo banner...</div>
        </div>
      </div>
    );
  }

  if (!banner) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Promo Banner Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The promo banner you're looking for doesn't exist.
          </p>
          <Link href="/admin/promo-banners">
            <Button>Back to Promo Banners</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Promo Banner</h1>
          <p className="text-muted-foreground">
            Update the promotional banner information
          </p>
        </div>
        <Link href="/admin/promo-banners">
          <Button variant="outline">Back to Promo Banners</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Promo Banner Details</CardTitle>
          <CardDescription>
            Update the information for your promotional banner
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter promo banner title"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="promoCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Promo Code</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter promo code (optional)"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Optional promo code associated with this banner
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Enter banner description (optional)"
                        rows={3}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      Brief description of the promotional campaign
                    </FormDescription>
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
                        placeholder="Enter destination URL (optional)"
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>
                      URL where users will be redirected when clicking the banner
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Desktop Image Upload */}
              <div className="space-y-4">
                <Label>Desktop Image</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  <div className="text-center">
                    {desktopImagePreview ? (
                      <div className="space-y-4">
                        <img
                          src={desktopImagePreview}
                          alt="Desktop preview"
                          className="mx-auto max-h-48 rounded"
                        />
                        <p className="text-sm text-muted-foreground">Desktop image preview</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <p className="text-sm text-muted-foreground">Upload desktop image</p>
                      </div>
                    )}
                    <div className="mt-4">
                      <Label htmlFor="desktop-image" className="cursor-pointer">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={uploadingDesktop}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {uploadingDesktop ? "Uploading..." : "Change Desktop Image"}
                        </Button>
                      </Label>
                      <Input
                        id="desktop-image"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(file, 'desktop');
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Image Upload */}
              <div className="space-y-4">
                <Label>Mobile Image</Label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                  <div className="text-center">
                    {mobileImagePreview ? (
                      <div className="space-y-4">
                        <img
                          src={mobileImagePreview}
                          alt="Mobile preview"
                          className="mx-auto max-h-48 rounded"
                        />
                        <p className="text-sm text-muted-foreground">Mobile image preview</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <p className="text-sm text-muted-foreground">Upload mobile image</p>
                      </div>
                    )}
                    <div className="mt-4">
                      <Label htmlFor="mobile-image" className="cursor-pointer">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={uploadingMobile}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {uploadingMobile ? "Uploading..." : "Change Mobile Image"}
                        </Button>
                      </Label>
                      <Input
                        id="mobile-image"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageUpload(file, 'mobile');
                          }
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sort Order</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormDescription>
                        Lower numbers appear first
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
                          Enable this promo banner to display on the website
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

              <div className="flex justify-end space-x-4">
                <Link href="/admin/promo-banners">
                  <Button variant="outline" type="button">
                    Cancel
                  </Button>
                </Link>
                <Button 
                  type="submit" 
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? "Updating..." : "Update Promo Banner"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}