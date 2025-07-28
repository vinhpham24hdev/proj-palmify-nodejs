import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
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

interface PromoBannerFormProps {
  mode: 'create' | 'edit';
  banner?: PromoBanner;
  bannerId?: string;
}

export default function PromoBannerForm({ mode, banner, bannerId }: PromoBannerFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [desktopImagePreview, setDesktopImagePreview] = useState<string>("");
  const [mobileImagePreview, setMobileImagePreview] = useState<string>("");
  const [uploadingDesktop, setUploadingDesktop] = useState(false);
  const [uploadingMobile, setUploadingMobile] = useState(false);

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

  // Load banner data when available (edit mode)
  useEffect(() => {
    if (banner && mode === 'edit') {
      form.reset({
        title: banner.title || "",
        desktopImageUrl: banner.desktopImageUrl || "",
        mobileImageUrl: banner.mobileImageUrl || "",
        bannerUrl: banner.bannerUrl || "",
        description: banner.description || "",
        promoCode: banner.promoCode || "",
        isActive: banner.isActive ?? true,
        sortOrder: banner.sortOrder || 1,
      });
      setDesktopImagePreview(banner.desktopImageUrl || "");
      setMobileImagePreview(banner.mobileImageUrl || "");
    }
  }, [banner, form, mode]);

  const mutation = useMutation({
    mutationFn: async (data: InsertPromoBanner) => {
      if (mode === 'create') {
        return apiRequest("/api/promo-banners", "POST", data);
      } else {
        return apiRequest(`/api/promo-banners/${bannerId}`, "PUT", data);
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: `Promo banner ${mode === 'create' ? 'created' : 'updated'} successfully`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/promo-banners"] });
      if (mode === 'edit' && bannerId) {
        queryClient.invalidateQueries({ queryKey: ["/api/promo-banners", bannerId] });
      }
      setLocation("/admin/promo-banners");
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${mode} promo banner`,
        variant: "destructive",
      });
    },
  });

  const handleImageUpload = async (file: File, type: 'desktop' | 'mobile') => {
    if (!file) {
      console.log('No file selected for upload');
      return;
    }

    console.log(`Starting ${type} image upload:`, file.name, file.size);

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
        console.log('Supabase session status:', session ? 'Found' : 'Not found');
        if (session?.access_token) {
          headers["Authorization"] = `Bearer ${session.access_token}`;
          console.log('Authorization header added for upload');
        } else {
          console.warn('No access token available for upload');
        }
      } catch (error) {
        console.error('Failed to get Supabase session for upload:', error);
      }

      console.log('Making upload request to /api/uploads/promo-banners');
      const response = await fetch('/api/uploads/promo-banners', {
        method: 'POST',
        headers,
        body: formData,
      });

      console.log('Upload response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Upload failed with status:', response.status, 'Response:', errorText);
        throw new Error(`Failed to upload image: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('Upload successful, received URL:', result.url);

      // Update form with uploaded URL
      if (type === 'desktop') {
        form.setValue('desktopImageUrl', result.url);
      } else {
        form.setValue('mobileImageUrl', result.url);
      }

      toast({
        title: "Success",
        description: `${type === 'desktop' ? 'Desktop' : 'Mobile'} image uploaded successfully`,
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Error",
        description: `Failed to upload image: ${error instanceof Error ? error.message : 'Unknown error'}`,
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
    mutation.mutate(data);
  };

  const pageTitle = mode === 'create' ? 'Add Promo Banner' : 'Edit Promo Banner';
  const pageDescription = mode === 'create' 
    ? 'Create a new promotional banner for marketing campaigns'
    : 'Update the promotional banner information';
  const cardTitle = 'Promo Banner Details';
  const cardDescription = mode === 'create'
    ? 'Fill in the information for your new promotional banner'
    : 'Update the information for your promotional banner';
  const submitButtonText = mode === 'create' ? 'Create Promo Banner' : 'Update Promo Banner';
  const uploadButtonText = (type: 'desktop' | 'mobile', uploading: boolean) => {
    if (uploading) return "Uploading...";
    if (mode === 'edit') return `Change ${type === 'desktop' ? 'Desktop' : 'Mobile'} Image`;
    return `Choose ${type === 'desktop' ? 'Desktop' : 'Mobile'} Image`;
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{pageTitle}</h1>
          <p className="text-muted-foreground">{pageDescription}</p>
        </div>
        <Link href="/admin/promo-banners">
          <Button variant="outline">Back to Promo Banners</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{cardTitle}</CardTitle>
          <CardDescription>{cardDescription}</CardDescription>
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
                          value={field.value || ''}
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
                        value={field.value || ''}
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
                        value={field.value || ''}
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
                      <Button
                        type="button"
                        variant="outline"
                        disabled={uploadingDesktop}
                        onClick={() => {
                          const input = document.getElementById('desktop-image') as HTMLInputElement;
                          input?.click();
                        }}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        {uploadButtonText('desktop', uploadingDesktop)}
                      </Button>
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
                      <Button
                        type="button"
                        variant="outline"
                        disabled={uploadingMobile}
                        onClick={() => {
                          const input = document.getElementById('mobile-image') as HTMLInputElement;
                          input?.click();
                        }}
                      >
                        <Upload className="mr-2 h-4 w-4" />
                        {uploadButtonText('mobile', uploadingMobile)}
                      </Button>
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
                          value={field.value || 0}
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
                          checked={field.value || false}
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
                  disabled={mutation.isPending}
                >
                  {mutation.isPending ? `${mode === 'create' ? 'Creating' : 'Updating'}...` : submitButtonText}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}