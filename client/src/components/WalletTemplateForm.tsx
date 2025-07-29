import { useEffect } from 'react';
import { useLocation } from 'wouter';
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
const walletPassSchema = z.object({
  passType: z.enum(['gift_card', 'loyalty_card', 'coupon', 'store_card']),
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

type WalletPassForm = z.infer<typeof walletPassSchema>;

interface WalletTemplateFormProps {
  mode: 'create' | 'edit';
  templateId?: string;
}

const passTypeOptions = [
  { value: 'gift_card', label: 'Gift Card', icon: CreditCard },
  { value: 'loyalty_card', label: 'Loyalty Card', icon: Wallet },
  { value: 'coupon', label: 'Coupon', icon: Palette },
  { value: 'store_card', label: 'Store Card', icon: Smartphone },
];

export default function WalletTemplateForm({ mode, templateId }: WalletTemplateFormProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<WalletPassForm>({
    resolver: zodResolver(walletPassSchema),
    defaultValues: {
      passType: 'gift_card',
      passHeader: mode === 'create' ? 'My Store' : '',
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

  // Fetch existing template data for edit mode
  const { data: templateResponse, isLoading: isLoadingTemplate } = useQuery<WalletPassResponse>({
    queryKey: ['/api/wallet/templates', templateId],
    enabled: mode === 'edit' && !!templateId,
  });

  // Populate form when template data loads (edit mode only)
  useEffect(() => {
    if (mode === 'edit' && templateResponse?.success && templateResponse.data) {
      const template = templateResponse.data;
      form.reset({
        passType: template.passType,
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
      // Clean up empty URLs
      const cleanData = {
        ...data,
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
            {mode === 'create' ? 'Create' : 'Edit'} Wallet Pass Template
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form Section */}
          <div className="space-y-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Basic Information */}
                <Card className="p-6">
                  <CardHeader className="px-0 pt-0">
                    <CardTitle>Basic Information</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    {/* Pass Type */}
                    <FormField
                      control={form.control}
                      name="passType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pass Type *</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select pass type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {passTypeOptions.map((option) => {
                                const Icon = option.icon;
                                return (
                                  <SelectItem key={option.value} value={option.value}>
                                    <div className="flex items-center gap-2">
                                      <Icon className="h-4 w-4" />
                                      {option.label}
                                    </div>
                                  </SelectItem>
                                );
                              })}
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Choose the type of wallet pass you want to create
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
                          <FormLabel>Pass Header *</FormLabel>
                          <FormControl>
                            <Input placeholder="My Store" {...field} />
                          </FormControl>
                          <FormDescription>
                            The main heading that appears on the wallet pass (max 50 characters)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* Design Settings */}
                <Card className="p-6">
                  <CardHeader className="px-0 pt-0">
                    <CardTitle>Design Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    {/* Card Color */}
                    <FormField
                      control={form.control}
                      name="cardColor"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Card Background Color *</FormLabel>
                          <div className="flex gap-3">
                            <FormControl>
                              <Input 
                                placeholder="#E53434" 
                                {...field}
                                className="font-mono"
                              />
                            </FormControl>
                            <div 
                              className="w-12 h-10 rounded border border-gray-300 flex-shrink-0"
                              style={{ backgroundColor: field.value }}
                            />
                          </div>
                          <FormDescription>
                            Hex color code for the wallet pass background
                          </FormDescription>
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
                          <FormLabel>Primary Text Color *</FormLabel>
                          <div className="flex gap-3">
                            <FormControl>
                              <Input 
                                placeholder="#FFFFFF" 
                                {...field}
                                className="font-mono"
                              />
                            </FormControl>
                            <div 
                              className="w-12 h-10 rounded border border-gray-300 flex-shrink-0"
                              style={{ backgroundColor: field.value }}
                            />
                          </div>
                          <FormDescription>
                            Hex color code for primary text elements
                          </FormDescription>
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
                          <FormLabel>Secondary Text Color *</FormLabel>
                          <div className="flex gap-3">
                            <FormControl>
                              <Input 
                                placeholder="#FFC4C4" 
                                {...field}
                                className="font-mono"
                              />
                            </FormControl>
                            <div 
                              className="w-12 h-10 rounded border border-gray-300 flex-shrink-0"
                              style={{ backgroundColor: field.value }}
                            />
                          </div>
                          <FormDescription>
                            Hex color code for secondary text elements
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* Images */}
                <Card className="p-6">
                  <CardHeader className="px-0 pt-0">
                    <CardTitle>Images</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    {/* Logo URL */}
                    <FormField
                      control={form.control}
                      name="logoUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Logo URL</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://example.com/logo.png" 
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            URL to your company logo (optional)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Banner URL */}
                    <FormField
                      control={form.control}
                      name="bannerUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Banner URL</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="https://example.com/banner.png" 
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            URL to a banner image for the pass (optional)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                {/* Settings */}
                <Card className="p-6">
                  <CardHeader className="px-0 pt-0">
                    <CardTitle>Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="px-0 space-y-6">
                    {/* Is Active */}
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

                    {/* Activate for Gift Cards */}
                    <FormField
                      control={form.control}
                      name="activateForGiftCards"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base">
                              Gift Card Integration
                            </FormLabel>
                            <FormDescription>
                              Automatically generate wallet passes for gift card purchases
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
                    className="w-80 h-48 rounded-xl p-6 shadow-lg relative overflow-hidden"
                    style={{ 
                      backgroundColor: watchedValues.cardColor,
                      color: watchedValues.regularTextColor 
                    }}
                  >
                    {/* Logo */}
                    {watchedValues.logoUrl && (
                      <img 
                        src={watchedValues.logoUrl} 
                        alt="Logo"
                        className="absolute top-4 right-4 w-8 h-8 object-contain"
                      />
                    )}
                    
                    {/* Header */}
                    <div className="text-lg font-semibold mb-2">
                      {watchedValues.passHeader || 'My Store'}
                    </div>
                    
                    {/* Pass Type */}
                    <div 
                      className="text-sm mb-4"
                      style={{ color: watchedValues.secondaryTextColor }}
                    >
                      {passTypeOptions.find(opt => opt.value === watchedValues.passType)?.label || 'Gift Card'}
                    </div>
                    
                    {/* Sample Content */}
                    <div className="absolute bottom-6 left-6 right-6">
                      <div className="text-2xl font-bold mb-1">
                        {watchedValues.passType === 'gift_card' ? '$50.00' : 
                         watchedValues.passType === 'loyalty_card' ? '250 Points' :
                         watchedValues.passType === 'coupon' ? '20% OFF' : 
                         'VIP Member'}
                      </div>
                      <div 
                        className="text-xs"
                        style={{ color: watchedValues.secondaryTextColor }}
                      >
                        {watchedValues.passType === 'gift_card' ? 'Gift Card Balance' : 
                         watchedValues.passType === 'loyalty_card' ? 'Loyalty Points' :
                         watchedValues.passType === 'coupon' ? 'Discount Coupon' : 
                         'Membership Level'}
                      </div>
                    </div>
                    
                    {/* Banner */}
                    {watchedValues.bannerUrl && (
                      <img 
                        src={watchedValues.bannerUrl} 
                        alt="Banner"
                        className="absolute inset-0 w-full h-full object-cover opacity-20"
                      />
                    )}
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