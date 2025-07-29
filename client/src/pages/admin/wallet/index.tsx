import { useState, useEffect } from 'react';
import { Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Wallet, Plus, Search, Edit, Trash2, Smartphone, Palette, CreditCard } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog';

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
  data?: WalletPassTemplate[];
  error?: string;
  details?: string;
}

const passTypeIcons = {
  gift_card: CreditCard,
  loyalty_card: Wallet,
  coupon: Palette,
  store_card: Smartphone,
};

const passTypeLabels = {
  gift_card: 'Gift Card',
  loyalty_card: 'Loyalty Card',
  coupon: 'Coupon',
  store_card: 'Store Card',
};

export default function WalletUI() {
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<WalletPassTemplate | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch wallet pass templates
  const { data: templatesResponse, isLoading, error } = useQuery<WalletPassResponse>({
    queryKey: ['/api/wallet/templates'],
  });

  const templates = templatesResponse?.success ? templatesResponse.data : [];

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/wallet/templates/${id}`, 'DELETE'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/wallet/templates'] });
      toast({
        title: 'Success',
        description: 'Wallet pass template deleted successfully',
      });
      setDeleteDialogOpen(false);
      setSelectedTemplate(null);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error?.response?.data?.error || 'Failed to delete template',
        variant: 'destructive',
      });
    },
  });

  // Filter templates based on search
  const filteredTemplates = templates?.filter(template =>
    template.passHeader.toLowerCase().includes(searchTerm.toLowerCase()) ||
    template.passType.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const handleDeleteClick = (template: WalletPassTemplate) => {
    setSelectedTemplate(template);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedTemplate) {
      deleteTemplateMutation.mutate(selectedTemplate.id);
    }
  };

  // Wallet Pass Preview Component
  const WalletPassPreview = ({ template }: { template: WalletPassTemplate }) => {
    const IconComponent = passTypeIcons[template.passType];
    
    return (
      <div 
        className="relative w-full h-48 rounded-xl shadow-lg overflow-hidden transform transition-transform hover:scale-105"
        style={{ backgroundColor: template.cardColor }}
      >
        {/* Background banner if available */}
        {template.bannerUrl && (
          <div 
            className="absolute inset-0 bg-cover bg-center opacity-20"
            style={{ backgroundImage: `url(${template.bannerUrl})` }}
          />
        )}
        
        {/* Card Content */}
        <div className="relative p-4 h-full flex flex-col justify-between">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              {template.logoUrl ? (
                <img 
                  src={template.logoUrl} 
                  alt="Logo" 
                  className="w-8 h-8 rounded object-cover"
                />
              ) : (
                <IconComponent 
                  className="w-8 h-8" 
                  style={{ color: template.regularTextColor }}
                />
              )}
              <span 
                className="text-sm font-medium"
                style={{ color: template.secondaryTextColor }}
              >
                {passTypeLabels[template.passType]}
              </span>
            </div>
            <Badge 
              variant={template.isActive ? "default" : "secondary"}
              className="text-xs"
            >
              {template.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>

          {/* Pass Header */}
          <div className="text-center">
            <h3 
              className="text-xl font-bold mb-2"
              style={{ color: template.regularTextColor }}
            >
              {template.passHeader}
            </h3>
            <div 
              className="text-sm opacity-80"
              style={{ color: template.secondaryTextColor }}
            >
              {template.membershipLevelName && (
                <div className="mb-1">
                  <span className="font-medium">For {template.membershipLevelName} Members</span>
                </div>
              )}
              {template.activateForGiftCards && template.passType === 'gift_card' && (
                <span>Auto-activate for gift cards</span>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-between items-center">
            <span 
              className="text-xs"
              style={{ color: template.secondaryTextColor }}
            >
              ID: {template.id}
            </span>
            <Smartphone 
              className="w-4 h-4 opacity-60" 
              style={{ color: template.secondaryTextColor }}
            />
          </div>
        </div>
      </div>
    );
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-red-600">
                <p>Error loading wallet templates</p>
                <p className="text-sm text-gray-600 mt-2">
                  {error instanceof Error ? error.message : 'Unknown error occurred'}
                </p>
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
          <div className="flex items-center space-x-3 mb-4">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Wallet className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Apple Wallet Configuration</h1>
              <p className="text-gray-600">Set up wallet pass templates for gift cards, loyalty cards, and promotions</p>
            </div>
          </div>
          
          {/* Template Guidance */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start space-x-3">
              <div className="p-1 bg-blue-100 rounded">
                <Smartphone className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-blue-900 mb-1">Template Recommendations</h3>
                <p className="text-blue-700 text-sm mb-2">
                  Most businesses need only <strong>one template per type</strong>: Gift Cards, Loyalty Cards, Coupons, and Store Cards.
                </p>
                <ul className="text-blue-700 text-sm space-y-1">
                  <li>• <strong>Gift Card</strong> - For digital gift cards and store credit</li>
                  <li>• <strong>Loyalty Card</strong> - For customer loyalty programs</li>
                  <li>• <strong>Coupon</strong> - For promotional discounts and special offers</li>
                  <li>• <strong>Store Card</strong> - For membership cards and VIP access</li>
                </ul>
                <div className="mt-3 p-2 bg-green-50 border border-green-200 rounded">
                  <p className="text-green-800 text-sm">
                    💡 <strong>Pro tip:</strong> Assign templates to membership levels from the{' '}
                    <a href="/admin/membership-levels" className="underline font-medium hover:text-green-900">
                      Membership Levels page
                    </a>
                    {' '}for better organization.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <Wallet className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Templates</p>
                    <p className="text-2xl font-bold text-gray-900">{templates?.length || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Smartphone className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Active Templates</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {templates?.filter(t => t.isActive).length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <CreditCard className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Gift Cards</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {templates?.filter(t => t.passType === 'gift_card').length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <Palette className="w-5 h-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-600">Loyalty Cards</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {templates?.filter(t => t.passType === 'loyalty_card').length || 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Controls */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <Input
                    placeholder="Search templates..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 w-64"
                  />
                </div>
              </div>
              
              <Link href="/admin/wallet/add">
                <Button className="inline-flex items-center space-x-2">
                  <Plus className="w-4 h-4" />
                  <span>Create New Template</span>
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Templates Grid */}
        {isLoading ? (
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-gray-600">Loading wallet templates...</p>
              </div>
            </CardContent>
          </Card>
        ) : filteredTemplates.length === 0 ? (
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <Wallet className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No templates found</h3>
                <p className="text-gray-600 mb-4">
                  {searchTerm ? 'No templates match your search criteria.' : 'Get started by creating your first wallet pass template.'}
                </p>
                <Link href="/admin/wallet/add">
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Template
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((template) => (
              <Card key={template.id} className="group hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  {/* Preview */}
                  <div className="mb-4">
                    <WalletPassPreview template={template} />
                  </div>

                  {/* Template Info */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-gray-900 truncate">{template.passHeader}</h3>
                      <Badge variant={template.isActive ? "default" : "secondary"}>
                        {template.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-600">
                      <span className="capitalize">{passTypeLabels[template.passType]}</span>
                      <span>ID: {template.id}</span>
                    </div>

                    {/* Color Indicators */}
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-gray-500">Colors:</span>
                      <div 
                        className="w-4 h-4 rounded border border-gray-200" 
                        style={{ backgroundColor: template.cardColor }}
                        title={`Card: ${template.cardColor}`}
                      />
                      <div 
                        className="w-4 h-4 rounded border border-gray-200" 
                        style={{ backgroundColor: template.regularTextColor }}
                        title={`Text: ${template.regularTextColor}`}
                      />
                      <div 
                        className="w-4 h-4 rounded border border-gray-200" 
                        style={{ backgroundColor: template.secondaryTextColor }}
                        title={`Secondary: ${template.secondaryTextColor}`}
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between pt-2 border-t">
                      <Link href={`/admin/wallet/${template.id}/edit`}>
                        <Button variant="outline" size="sm" className="flex items-center space-x-1">
                          <Edit className="w-3 h-3" />
                          <span>Edit</span>
                        </Button>
                      </Link>
                      
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleDeleteClick(template)}
                        className="flex items-center space-x-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Delete</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Wallet Template</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete the "{selectedTemplate?.passHeader}" template? 
                This action cannot be undone and will affect all associated customer passes.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={confirmDelete}
                className="bg-red-600 hover:bg-red-700"
                disabled={deleteTemplateMutation.isPending}
              >
                {deleteTemplateMutation.isPending ? 'Deleting...' : 'Delete Template'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}