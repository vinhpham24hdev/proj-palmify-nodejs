import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Wallet, ArrowLeft, Smartphone, Upload, Palette, CreditCard, Loader2, X } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { supabase } from '@/lib/supabase';

// Form validation schema
const walletPassSchema = z.object({
  passHeader: z.string().min(1, 'Pass header is required').max(50, 'Pass header must be 50 characters or less'),
  cardColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #FF0000)'),
  regularTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #FFFFFF)'),
  secondaryTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #CCCCCC)'),
  logoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  bannerUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  isActive: z.boolean(),
  activateForGiftCards: z.boolean(),
});

interface WalletPassTemplate {
  id: number;
  passType: 'store_card';
  membershipLevelId?: number;
  membershipLevelName?: string;
  passHeader: string;
  cardColor: string;
  regularTextColor: string;
  secondaryTextColor: string;
  logoUrl?: string;
  bannerUrl?: string;
  isActive: boolean;
  activateForGiftCards: boolean;
  createdAt: string;
  updatedAt: string;
}

interface WalletPassResponse {
  success: boolean;
  data?: WalletPassTemplate;
  error?: string;
  details?: string;
}

type WalletPassForm = z.infer<typeof walletPassSchema>;

interface WalletTemplateFormProps {
  mode: 'create' | 'edit';
  templateId?: string;
}

// Only support membership/store cards
const PASS_TYPE = 'store_card' as const;

export default function WalletTemplateForm({ mode, templateId }: WalletTemplateFormProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const form = useForm<WalletPassForm>({
    resolver: zodResolver(walletPassSchema),
    defaultValues: {
      passHeader: mode === 'create' ? 'My Store' : '',
      cardColor: '#e33434',
      regularTextColor: '#ffffff',
      secondaryTextColor: '#ffb4b4',
      logoUrl: '',
      bannerUrl: '',
      isActive: true,
      activateForGiftCards: false,
    },
  });

  // Watch form values for live preview
  const watchedValues = form.watch();

  // File upload handler
  const handleFileUpload = async (file: File, type: 'logo' | 'banner') => {
    if (type === 'logo') {
      setUploadingLogo(true);
      setLogoFile(file);
    } else {
      setUploadingBanner(true);
      setBannerFile(file);
    }

    try {
      const formData = new FormData();
      formData.append('file', file);

      // Get auth token using Supabase session
      const authHeaders: Record<string, string> = {};
      
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.access_token) {
          authHeaders['Authorization'] = `Bearer ${session.access_token}`;
        }
      } catch (error) {
        console.warn('Auth session unavailable:', error);
      }

      const response = await fetch(`/api/uploads/wallet-${type}s`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Failed to upload ${type}`);
      }

      const result = await response.json();
      
      if (type === 'logo') {
        form.setValue('logoUrl', result.url);
      } else {
        form.setValue('bannerUrl', result.url);
      }

      toast({
        title: `${type === 'logo' ? 'Logo' : 'Banner'} uploaded successfully`,
        description: `Your ${type} has been uploaded and is ready to use.`,
      });
    } catch (error) {
      toast({
        title: `Failed to upload ${type}`,
        description: `There was an error uploading your ${type}. Please try again.`,
        variant: 'destructive',
      });
    } finally {
      if (type === 'logo') {
        setUploadingLogo(false);
      } else {
        setUploadingBanner(false);
      }
    }
  };

  // Fetch existing template data for edit mode
  const { data: templateResponse, isLoading: isLoadingTemplate } = useQuery<WalletPassResponse>({
    queryKey: [`/api/wallet/templates/${templateId}`],
    enabled: mode === 'edit' && !!templateId,
  });

  // Populate form when template data loads (edit mode only)
  useEffect(() => {
    if (mode === 'edit' && templateResponse?.success && templateResponse.data) {
      const template = templateResponse.data;
      console.log('Loading template data for edit:', template);
      form.reset({
        passHeader: template.passHeader,
        cardColor: template.cardColor,
        regularTextColor: template.regularTextColor,
        secondaryTextColor: template.secondaryTextColor,
        logoUrl: template.logoUrl || '',
        bannerUrl: template.bannerUrl || '',
        isActive: template.isActive,
        activateForGiftCards: template.activateForGiftCards,
      });
    }
  }, [mode, templateResponse, form]);

  const mutation = useMutation({
    mutationFn: (data: WalletPassForm) => {
      // Clean up empty URLs and add fixed passType
      const cleanData = {
        ...data,
        passType: PASS_TYPE,
        logoUrl: data.logoUrl || undefined,
        bannerUrl: data.bannerUrl || undefined,
      };
      
      if (mode === 'create') {
        return apiRequest('/api/wallet/templates', 'POST', cleanData);
      } else {
        return apiRequest(`/api/wallet/templates/${templateId}`, 'PATCH', cleanData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/templates'] });
      if (mode === 'edit') {
        queryClient.invalidateQueries({ queryKey: ['/api/wallet/templates', templateId] });
      }
      toast({
        title: 'Success',
        description: `Wallet pass template ${mode === 'create' ? 'created' : 'updated'} successfully`,
      });
      setLocation('/admin/wallet');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error?.response?.data?.error || `Failed to ${mode} template`,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: WalletPassForm) => {
    mutation.mutate(data);
  };

  if (mode === 'edit' && isLoadingTemplate) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => setLocation('/admin/wallet')}
            className="text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Wallet Templates
          </Button>
        </div>

        <div className="flex items-center gap-3">
          <Wallet className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">
            {mode === 'create' ? 'Create' : 'Edit'} Membership Card Template
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Section */}
          <div className="space-y-8">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                {/* Apple Pass Header */}
                <div className="space-y-4">
                  <h2 className="text-xl font-semibold text-gray-900">Apple Pass Header</h2>
                  <FormField
                    control={form.control}
                    name="passHeader"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <Input 
                            placeholder="My Store" 
                            {...field} 
                            className="text-lg p-4 border-2 border-blue-500 rounded-lg"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Color Settings */}
                <div className="space-y-6">
                  {/* Card Color */}
                  <FormField
                    control={form.control}
                    name="cardColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium text-gray-900 flex items-center gap-3">
                          <div 
                            className="w-8 h-8 rounded-lg border border-gray-300"
                            style={{ backgroundColor: field.value }}
                          />
                          Card Color
                        </FormLabel>
                        <div className="flex items-center gap-3">
                          <FormControl>
                            <Input 
                              placeholder="#e33434" 
                              {...field}
                              className="font-mono text-lg"
                            />
                          </FormControl>
                          <div className="relative">
                            <input
                              type="color"
                              value={field.value || "#e33434"}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="opacity-0 absolute inset-0 w-10 h-10 cursor-pointer"
                            />
                            <Button type="button" variant="outline" size="sm" className="w-10 h-10">
                              <Palette className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Regular Text Color */}
                  <FormField
                    control={form.control}
                    name="regularTextColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium text-gray-900 flex items-center gap-3">
                          <div 
                            className="w-8 h-8 rounded-lg border border-gray-300"
                            style={{ backgroundColor: field.value }}
                          />
                          Regular text color
                        </FormLabel>
                        <div className="flex items-center gap-3">
                          <FormControl>
                            <Input 
                              placeholder="#ffffff" 
                              {...field}
                              className="font-mono text-lg"
                            />
                          </FormControl>
                          <div className="relative">
                            <input
                              type="color"
                              value={field.value || "#ffffff"}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="opacity-0 absolute inset-0 w-10 h-10 cursor-pointer"
                            />
                            <Button type="button" variant="outline" size="sm" className="w-10 h-10">
                              <Palette className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Secondary Text Color */}
                  <FormField
                    control={form.control}
                    name="secondaryTextColor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium text-gray-900 flex items-center gap-3">
                          <div 
                            className="w-8 h-8 rounded-lg border border-gray-300"
                            style={{ backgroundColor: field.value }}
                          />
                          Secondary text color
                        </FormLabel>
                        <div className="flex items-center gap-3">
                          <FormControl>
                            <Input 
                              placeholder="#ffb4b4" 
                              {...field}
                              className="font-mono text-lg"
                            />
                          </FormControl>
                          <div className="relative">
                            <input
                              type="color"
                              value={field.value || "#ffb4b4"}
                              onChange={(e) => field.onChange(e.target.value)}
                              className="opacity-0 absolute inset-0 w-10 h-10 cursor-pointer"
                            />
                            <Button type="button" variant="outline" size="sm" className="w-10 h-10">
                              <Palette className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Custom Logo */}
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="logoUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium text-gray-900">Add a custom logo</FormLabel>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center relative">
                          {field.value ? (
                            <div className="space-y-4">
                              <img 
                                src={field.value} 
                                alt="Logo preview" 
                                className="mx-auto max-h-20 max-w-20 object-contain"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  field.onChange('');
                                  setLogoFile(null);
                                }}
                                className="flex items-center gap-2"
                              >
                                <X className="h-4 w-4" />
                                Remove
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <Upload className="mx-auto h-8 w-8 text-gray-400" />
                              <div className="text-sm text-gray-600">
                                HEIC,WEBP, SVG,PNG, or JPG.
                              </div>
                              <div className="text-sm text-gray-500">
                                Recommended size: 90px × 90px
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, 'logo');
                                  }
                                }}
                                className="hidden"
                                id="logo-upload"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => document.getElementById('logo-upload')?.click()}
                                disabled={uploadingLogo}
                                className="mt-4 flex items-center gap-2"
                              >
                                {uploadingLogo ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Upload className="h-4 w-4" />
                                )}
                                {uploadingLogo ? 'Uploading...' : 'Upload Logo'}
                              </Button>
                            </div>
                          )}
                          <FormControl>
                            <Input 
                              placeholder="Or enter URL: https://example.com/logo.png" 
                              {...field}
                              className="mt-4"
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Custom Banner */}
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="bannerUrl"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-lg font-medium text-gray-900">Add a custom banner</FormLabel>
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center relative">
                          {field.value ? (
                            <div className="space-y-4">
                              <img 
                                src={field.value} 
                                alt="Banner preview" 
                                className="mx-auto max-h-24 max-w-full object-contain rounded"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  field.onChange('');
                                  setBannerFile(null);
                                }}
                                className="flex items-center gap-2"
                              >
                                <X className="h-4 w-4" />
                                Remove
                              </Button>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <Upload className="mx-auto h-8 w-8 text-gray-400" />
                              <div className="text-sm text-gray-600">
                                HEIC,WEBP, SVG,PNG, or JPG.
                              </div>
                              <div className="text-sm text-gray-500">
                                Recommended size: 1125px × 432px
                              </div>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    handleFileUpload(file, 'banner');
                                  }
                                }}
                                className="hidden"
                                id="banner-upload"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => document.getElementById('banner-upload')?.click()}
                                disabled={uploadingBanner}
                                className="mt-4 flex items-center gap-2"
                              >
                                {uploadingBanner ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Upload className="h-4 w-4" />
                                )}
                                {uploadingBanner ? 'Uploading...' : 'Upload Banner'}
                              </Button>
                            </div>
                          )}
                          <FormControl>
                            <Input 
                              placeholder="Or enter URL: https://example.com/banner.png" 
                              {...field}
                              className="mt-4"
                            />
                          </FormControl>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Settings */}
                <div className="space-y-6">
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Active Template
                          </FormLabel>
                          <FormDescription>
                            Enable this template for wallet pass generation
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

                  <FormField
                    control={form.control}
                    name="activateForGiftCards"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Auto-generate for Members
                          </FormLabel>
                          <FormDescription>
                            Automatically generate wallet passes for membership activations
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

                {/* Actions */}
                <div className="flex gap-3">
                  <Button
                    type="submit"
                    disabled={mutation.isPending}
                    className="flex-1"
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {mode === 'create' ? 'Creating...' : 'Updating...'}
                      </>
                    ) : (
                      <>
                        {mode === 'create' ? 'Create Template' : 'Update Template'}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setLocation('/admin/wallet')}
                    disabled={mutation.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          </div>

          {/* Preview Section */}
          <div className="space-y-6">
            <Card className="p-6">
              <CardHeader className="px-0 pt-0">
                <CardTitle>Live Preview</CardTitle>
              </CardHeader>
              <CardContent className="px-0">
                <div className="flex justify-center">
                  <div 
                    className="w-80 h-[480px] rounded-xl shadow-lg relative overflow-hidden"
                    style={{ backgroundColor: watchedValues.cardColor }}
                  >
                    {/* Header Section with Logo and Store Name */}
                    <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {/* Logo - show uploaded logo or default icon */}
                        {watchedValues.logoUrl ? (
                          <img 
                            src={watchedValues.logoUrl} 
                            alt="Store Logo" 
                            className="w-10 h-10 rounded-full object-cover bg-white border-2 border-white"
                          />
                        ) : (
                          <div className="w-10 h-10 bg-white bg-opacity-20 rounded-full flex items-center justify-center border-2 border-white border-opacity-30">
                            <Wallet className="w-6 h-6 text-white" />
                          </div>
                        )}
                        <div>
                          <div 
                            className="text-xl font-bold"
                            style={{ color: watchedValues.regularTextColor }}
                          >
                            {watchedValues.passHeader || 'My Store'}
                          </div>
                        </div>
                      </div>
                      
                      {/* Reward Points Section */}
                      <div className="text-right">
                        <div 
                          className="text-xs font-medium"
                          style={{ color: watchedValues.secondaryTextColor }}
                        >
                          REWARD POINTS
                        </div>
                        <div 
                          className="text-xl font-bold"
                          style={{ color: watchedValues.regularTextColor }}
                        >
                          1,350
                        </div>
                      </div>
                    </div>

                    {/* Background Image or Decorative Pattern */}
                    <div className="absolute top-20 left-0 right-0 h-52 overflow-hidden">
                      {watchedValues.bannerUrl ? (
                        /* Banner Image Background */
                        <img 
                          src={watchedValues.bannerUrl} 
                          alt="Banner Background"
                          className="w-full h-full object-cover"
                          style={{ opacity: 0.85 }}
                        />
                      ) : (
                        /* Default Decorative Pattern */
                        <div className="w-full h-full relative opacity-30">
                          <div className="absolute inset-0 flex flex-wrap items-center justify-center gap-4 p-6">
                            {/* Shopping and retail themed icons as decorative elements */}
                            <div className="w-8 h-8 bg-white bg-opacity-40 rounded-full"></div>
                            <div className="w-6 h-6 bg-white bg-opacity-30 rounded-sm rotate-45"></div>
                            <div className="w-10 h-6 bg-white bg-opacity-25 rounded-full"></div>
                            <div className="w-7 h-7 bg-white bg-opacity-35 rounded"></div>
                            <div className="w-5 h-8 bg-white bg-opacity-30 rounded-full"></div>
                            <div className="w-9 h-5 bg-white bg-opacity-40 rounded-lg"></div>
                            <div className="w-6 h-6 bg-white bg-opacity-25 rounded-full"></div>
                            <div className="w-8 h-4 bg-white bg-opacity-35 rounded-full"></div>
                            <div className="w-4 h-7 bg-white bg-opacity-30 rounded-sm rotate-12"></div>
                            <div className="w-7 h-7 bg-white bg-opacity-40 rounded-full"></div>
                            <div className="w-5 h-5 bg-white bg-opacity-25 rounded rotate-45"></div>
                            <div className="w-9 h-6 bg-white bg-opacity-30 rounded-lg"></div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* QR Code Section - Below Banner */}
                    <div className="absolute bottom-16 left-0 right-0 flex justify-center">
                      <div 
                        className="w-full h-20 flex items-center justify-center"
                        style={{ backgroundColor: watchedValues.cardColor }}
                      >
                    </div>
                    </div>
                
                    {/* QR Code at Bottom Center */}
                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-center">
                      <div className="bg-white p-4 rounded-lg shadow-md">
                        <svg 
                          width="80" 
                          height="80" 
                          viewBox="0 0 100 100" 
                          className="block"
                        >
                          {/* QR Code pattern - more detailed representation */}
                          <rect width="100" height="100" fill="white"/>
                          <rect x="0" y="0" width="30" height="30" fill="black"/>
                          <rect x="70" y="0" width="30" height="30" fill="black"/>
                          <rect x="0" y="70" width="30" height="30" fill="black"/>
                          <rect x="10" y="10" width="10" height="10" fill="white"/>
                          <rect x="80" y="10" width="10" height="10" fill="white"/>
                          <rect x="10" y="80" width="10" height="10" fill="white"/>
                          
                          {/* Data pattern */}
                          <rect x="40" y="5" width="5" height="5" fill="black"/>
                          <rect x="50" y="5" width="5" height="5" fill="black"/>
                          <rect x="60" y="5" width="5" height="5" fill="black"/>
                          <rect x="35" y="15" width="5" height="5" fill="black"/>
                          <rect x="45" y="15" width="5" height="5" fill="black"/>
                          <rect x="55" y="15" width="5" height="5" fill="black"/>
                          <rect x="65" y="15" width="5" height="5" fill="black"/>
                          <rect x="40" y="25" width="5" height="5" fill="black"/>
                          <rect x="60" y="25" width="5" height="5" fill="black"/>
                          <rect x="35" y="35" width="5" height="5" fill="black"/>
                          <rect x="50" y="35" width="5" height="5" fill="black"/>
                          <rect x="65" y="35" width="5" height="5" fill="black"/>
                          <rect x="5" y="40" width="5" height="5" fill="black"/>
                          <rect x="15" y="40" width="5" height="5" fill="black"/>
                          <rect x="25" y="40" width="5" height="5" fill="black"/>
                          <rect x="40" y="45" width="5" height="5" fill="black"/>
                          <rect x="55" y="45" width="5" height="5" fill="black"/>
                          <rect x="70" y="45" width="5" height="5" fill="black"/>
                          <rect x="85" y="45" width="5" height="5" fill="black"/>
                          <rect x="95" y="45" width="5" height="5" fill="black"/>
                          <rect x="35" y="55" width="5" height="5" fill="black"/>
                          <rect x="50" y="55" width="5" height="5" fill="black"/>
                          <rect x="75" y="55" width="5" height="5" fill="black"/>
                          <rect x="90" y="55" width="5" height="5" fill="black"/>
                          <rect x="5" y="65" width="5" height="5" fill="black"/>
                          <rect x="20" y="65" width="5" height="5" fill="black"/>
                          <rect x="40" y="65" width="5" height="5" fill="black"/>
                          <rect x="55" y="65" width="5" height="5" fill="black"/>
                          <rect x="70" y="65" width="5" height="5" fill="black"/>
                          <rect x="85" y="65" width="5" height="5" fill="black"/>
                          <rect x="35" y="75" width="5" height="5" fill="black"/>
                          <rect x="45" y="75" width="5" height="5" fill="black"/>
                          <rect x="60" y="75" width="5" height="5" fill="black"/>
                          <rect x="75" y="75" width="5" height="5" fill="black"/>
                          <rect x="40" y="85" width="5" height="5" fill="black"/>
                          <rect x="55" y="85" width="5" height="5" fill="black"/>
                          <rect x="70" y="85" width="5" height="5" fill="black"/>
                          <rect x="85" y="85" width="5" height="5" fill="black"/>
                          <rect x="95" y="85" width="5" height="5" fill="black"/>
                          <rect x="50" y="95" width="5" height="5" fill="black"/>
                          <rect x="65" y="95" width="5" height="5" fill="black"/>
                          <rect x="80" y="95" width="5" height="5" fill="black"/>
                        </svg>
                        <div 
                          className="text-xs text-center mt-2 text-black font-mono tracking-wider"
                          style={{ fontSize: '10px' }}
                        >
                          A0B1 C2D3 E4F5 G6H7
                        </div>
                      </div>
                    </div>

                  </div>
                </div>
                
                <div className="mt-4 text-sm text-gray-600 text-center">
                  Preview of how your wallet pass will appear on mobile devices
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}