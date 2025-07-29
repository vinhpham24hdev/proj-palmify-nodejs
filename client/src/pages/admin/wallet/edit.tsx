import { useState, useEffect } from 'react';
import { useLocation, useRoute } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Wallet, ArrowLeft, Smartphone, Upload, Palette, CreditCard, Loader2 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

// Form validation schema
const updateWalletPassSchema = z.object({
  passType: z.enum(['gift_card', 'loyalty_card', 'coupon', 'store_card']),
  membershipLevelId: z.number().optional(),
  passHeader: z.string().min(1, 'Pass header is required').max(50, 'Pass header must be 50 characters or less'),
  cardColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #FF0000)'),
  regularTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #FFFFFF)'),
  secondaryTextColor: z.string().regex(/^#[0-9A-F]{6}$/i, 'Must be a valid hex color (e.g., #CCCCCC)'),
  logoUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  bannerUrl: z.string().url('Must be a valid URL').optional().or(z.literal('')),
  isActive: z.boolean(),
  activateForGiftCards: z.boolean(),
});

interface MembershipLevel {
  id: number;
  name: string;
  description: string;
  minSpendAmount: number;
}

type UpdateWalletPassForm = z.infer<typeof updateWalletPassSchema>;

interface WalletPassTemplate {
  id: number;
  passType: 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card';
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

const passTypeOptions = [
  { value: 'gift_card', label: 'Gift Card', icon: CreditCard },
  { value: 'loyalty_card', label: 'Loyalty Card', icon: Wallet },
  { value: 'coupon', label: 'Coupon', icon: Palette },
  { value: 'store_card', label: 'Store Card', icon: Smartphone },
];

export default function EditWalletTemplate() {
  const [, setLocation] = useLocation();
  const [match, params] = useRoute('/admin/wallet/:id/edit');
  const templateId = params?.id;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch membership levels for the dropdown
  const { data: membershipLevelsResponse } = useQuery({
    queryKey: ['/api/membership-levels'],
  });

  const membershipLevels = membershipLevelsResponse || [];

  const form = useForm<UpdateWalletPassForm>({
    resolver: zodResolver(updateWalletPassSchema),
    defaultValues: {
      passType: 'gift_card',
      membershipLevelId: undefined,
      passHeader: '',
      cardColor: '#E53434',
      regularTextColor: '#FFFFFF',
      secondaryTextColor: '#FFC4C4',
      logoUrl: '',
      bannerUrl: '',
      isActive: true,
      activateForGiftCards: false,
    },
  });

  // Watch form values for live preview
  const watchedValues = form.watch();

  // Fetch existing template data
  const { data: templateResponse, isLoading: isLoadingTemplate, error: templateError } = useQuery<WalletPassResponse>({
    queryKey: ['/api/wallet/templates', templateId],
    queryFn: () => apiRequest(`/api/wallet/templates/${templateId}`),
    enabled: !!templateId,
  });

  // Populate form when template data loads
  useEffect(() => {
    if (templateResponse?.success && templateResponse.data) {
      const template = templateResponse.data;
      form.reset({
        passType: template.passType,
        membershipLevelId: template.membershipLevelId,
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
  }, [templateResponse, form]);

  const updateMutation = useMutation({
    mutationFn: (data: UpdateWalletPassForm) => {
      // Clean up empty URLs
      const cleanData = {
        ...data,
        logoUrl: data.logoUrl || undefined,
        bannerUrl: data.bannerUrl || undefined,
      };
      return apiRequest(`/api/wallet/templates/${templateId}`, 'PATCH', cleanData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/templates'] });
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/templates', templateId] });
      toast({
        title: 'Success',
        description: 'Wallet pass template updated successfully',
      });
      setLocation('/admin/wallet');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error?.response?.data?.error || 'Failed to update template',
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (data: UpdateWalletPassForm) => {
    updateMutation.mutate(data);
  };

  // Live Preview Component
  const WalletPassPreview = () => {
    const IconComponent = passTypeOptions.find(opt => opt.value === watchedValues.passType)?.icon || Wallet;
    
    return (
      <div className="sticky top-8">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Live Preview</h3>
          <p className="text-sm text-gray-600">Preview how your wallet pass will look on mobile devices</p>
        </div>
        
        <div className="bg-gray-100 rounded-2xl p-8 flex justify-center">
          {/* Phone Frame */}
          <div className="relative">
            <div className="w-64 h-[500px] bg-black rounded-[3rem] p-2 shadow-2xl">
              <div className="w-full h-full bg-white rounded-[2.5rem] overflow-hidden">
                {/* Phone Status Bar */}
                <div className="h-6 bg-black"></div>
                
                {/* Wallet Pass */}
                <div className="p-4">
                  <div 
                    className="relative w-full h-48 rounded-xl shadow-lg overflow-hidden"
                    style={{ backgroundColor: watchedValues.cardColor }}
                  >
                    {/* Background banner if available */}
                    {watchedValues.bannerUrl && (
                      <div 
                        className="absolute inset-0 bg-cover bg-center opacity-20"
                        style={{ backgroundImage: `url(${watchedValues.bannerUrl})` }}
                      />
                    )}
                    
                    {/* Card Content */}
                    <div className="relative p-4 h-full flex flex-col justify-between">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          {watchedValues.logoUrl ? (
                            <img 
                              src={watchedValues.logoUrl} 
                              alt="Logo" 
                              className="w-6 h-6 rounded object-cover"
                              onError={(e) => {
                                (e.target as HTMLImageElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <IconComponent 
                              className="w-6 h-6" 
                              style={{ color: watchedValues.regularTextColor }}
                            />
                          )}
                          <span 
                            className="text-xs font-medium"
                            style={{ color: watchedValues.secondaryTextColor }}
                          >
                            {passTypeOptions.find(opt => opt.value === watchedValues.passType)?.label}
                          </span>
                        </div>
                      </div>

                      {/* Pass Header */}
                      <div className="text-center">
                        <h3 
                          className="text-lg font-bold mb-2"
                          style={{ color: watchedValues.regularTextColor }}
                        >
                          {watchedValues.passHeader || 'My Store'}
                        </h3>
                        
                        {/* QR Code Placeholder */}
                        <div className="mx-auto w-16 h-16 bg-white bg-opacity-90 rounded flex items-center justify-center mb-2">
                          <div className="w-12 h-12 bg-black bg-opacity-60 rounded grid grid-cols-8 gap-[1px] p-1">
                            {Array.from({ length: 64 }).map((_, i) => (
                              <div 
                                key={i} 
                                className={`${Math.random() > 0.5 ? 'bg-black' : 'bg-white'} rounded-[0.5px]`}
                              />
                            ))}
                          </div>
                        </div>
                        
                        {watchedValues.activateForGiftCards && watchedValues.passType === 'gift_card' && (
                          <div 
                            className="text-xs opacity-80"
                            style={{ color: watchedValues.secondaryTextColor }}
                          >
                            Auto-activate for gift cards
                          </div>
                        )}
                      </div>

                      {/* Footer */}
                      <div className="flex justify-center">
                        <Smartphone 
                          className="w-4 h-4 opacity-60" 
                          style={{ color: watchedValues.secondaryTextColor }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!templateId) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-red-600">
                <p>Invalid template ID</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (templateError) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-red-600">
                <p>Error loading template</p>
                <p className="text-sm text-gray-600 mt-2">
                  {templateError instanceof Error ? templateError.message : 'Unknown error occurred'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoadingTemplate) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-blue-600" />
                <p className="text-gray-600">Loading template...</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center space-x-4 mb-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation('/admin/wallet')}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Wallet UI</span>
            </Button>
            
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Wallet className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Edit Wallet Pass Template</h1>
                <p className="text-gray-600">Update wallet pass template design</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Form Section */}
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Template Configuration</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    
                    {/* Pass Type */}
                    <FormField
                      control={form.control}
                      name="passType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pass Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select pass type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {passTypeOptions.map((option) => {
                                const IconComponent = option.icon;
                                return (
                                  <SelectItem key={option.value} value={option.value}>
                                    <div className="flex items-center space-x-2">
                                      <IconComponent className="w-4 h-4" />
                                      <span>{option.label}</span>
                                    </div>
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Choose the type of wallet pass template to create
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Membership Level (Optional) */}
                    <FormField
                      control={form.control}
                      name="membershipLevelId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Membership Level (Optional)</FormLabel>
                          <Select 
                            onValueChange={(value) => field.onChange(value ? parseInt(value) : undefined)} 
                            value={field.value?.toString() || ''}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select membership level (optional)" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="">
                                <span className="text-gray-500">No specific membership level</span>
                              </SelectItem>
                              {membershipLevels.map((level: MembershipLevel) => (
                                <SelectItem key={level.id} value={level.id.toString()}>
                                  <div className="flex items-center justify-between w-full">
                                    <span className="font-medium">{level.name}</span>
                                    <span className="text-xs text-gray-500 ml-2">
                                      ${level.minSpendAmount}+ spend
                                    </span>
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Link this template to a specific membership tier for personalized wallet passes
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Pass Header */}
                    <FormField
                      control={form.control}
                      name="passHeader"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Apple Pass Header</FormLabel>
                          <FormControl>
                            <Input placeholder="My Store" {...field} />
                          </FormControl>
                          <FormDescription>
                            The main title displayed on the wallet pass
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Color Configuration */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900">Color Configuration</h3>
                      
                      <FormField
                        control={form.control}
                        name="cardColor"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Card Color</FormLabel>
                            <div className="flex items-center space-x-3">
                              <FormControl>
                                <Input placeholder="#E53434" {...field} className="w-32" />
                              </FormControl>
                              <div 
                                className="w-10 h-10 rounded border border-gray-200 shadow-sm"
                                style={{ backgroundColor: field.value }}
                              />
                              <input
                                type="color"
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                                className="w-10 h-10 rounded border border-gray-200 cursor-pointer"
                              />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="regularTextColor"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Regular Text Color</FormLabel>
                            <div className="flex items-center space-x-3">
                              <FormControl>
                                <Input placeholder="#FFFFFF" {...field} className="w-32" />
                              </FormControl>
                              <div 
                                className="w-10 h-10 rounded border border-gray-200 shadow-sm"
                                style={{ backgroundColor: field.value }}
                              />
                              <input
                                type="color"
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                                className="w-10 h-10 rounded border border-gray-200 cursor-pointer"
                              />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="secondaryTextColor"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Secondary Text Color</FormLabel>
                            <div className="flex items-center space-x-3">
                              <FormControl>
                                <Input placeholder="#FFC4C4" {...field} className="w-32" />
                              </FormControl>
                              <div 
                                className="w-10 h-10 rounded border border-gray-200 shadow-sm"
                                style={{ backgroundColor: field.value }}
                              />
                              <input
                                type="color"
                                value={field.value}
                                onChange={(e) => field.onChange(e.target.value)}
                                className="w-10 h-10 rounded border border-gray-200 cursor-pointer"
                              />
                            </div>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Logo and Banner */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900">Assets</h3>
                      
                      <FormField
                        control={form.control}
                        name="logoUrl"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Add a custom logo</FormLabel>
                            <FormControl>
                              <div className="flex items-center space-x-3">
                                <div className="flex-1">
                                  <Input 
                                    placeholder="https://example.com/logo.png" 
                                    {...field} 
                                  />
                                </div>
                                <Button type="button" variant="outline" size="sm">
                                  <Upload className="w-4 h-4 mr-2" />
                                  Upload
                                </Button>
                              </div>
                            </FormControl>
                            <FormDescription>
                              HEIC, WEBP, SVG, PNG, or JPG. Recommended size: 90px x 90px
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
                            <FormLabel>Add a custom banner</FormLabel>
                            <FormControl>
                              <div className="flex items-center space-x-3">
                                <div className="flex-1">
                                  <Input 
                                    placeholder="https://example.com/banner.png" 
                                    {...field} 
                                  />
                                </div>
                                <Button type="button" variant="outline" size="sm">
                                  <Upload className="w-4 h-4 mr-2" />
                                  Upload
                                </Button>
                              </div>
                            </FormControl>
                            <FormDescription>
                              HEIC, WEBP, SVG, PNG, or JPG. Recommended size: 1125px x 432px
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {/* Configuration */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900">Configuration</h3>
                      
                      <FormField
                        control={form.control}
                        name="activateForGiftCards"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Activate Apple Wallet passes for gift cards
                              </FormLabel>
                              <FormDescription>
                                Automatically create wallet passes when gift cards are purchased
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
                        name="isActive"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Active Template
                              </FormLabel>
                              <FormDescription>
                                Enable this template for use in mobile apps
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

                    {/* Submit Buttons */}
                    <div className="flex justify-end space-x-3 pt-6 border-t">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setLocation('/admin/wallet')}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="submit" 
                        disabled={updateMutation.isPending}
                        className="min-w-[120px]"
                      >
                        {updateMutation.isPending ? 'Updating...' : 'Update Template'}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Preview Section */}
          <div>
            <WalletPassPreview />
          </div>
        </div>
      </div>
    </div>
  );
}