import { useState } from 'react';
import { useLocation } from 'wouter';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Plus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

interface Category {
  id: number;
  external_id: string;
  name: string;
  status: number;
  product_count: number;
}

export default function CreateProductPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category_id: '',
    sku: '',
    barcode: '',
    image_url: '',
    status: true,
    cost_price: '',
    weight: '',
    calories: '',
    allergens: '',
    ingredients: '',
    spice_level: '',
    preparation_time: '',
    external_id: '',
    is_takeout: true,
    is_dine_in: true,
    is_printing_to_kitchen: false,
    is_discount_excluded: false,
    is_recommended: false,
    is_track_quantity: true,
    remaining_quantity: '100',
    takeout_price: '',
    dine_in_price: ''
  });

  // Fetch categories
  const { data: categoriesData, isLoading: categoriesLoading } = useQuery({
    queryKey: ['/api/pos/eat365/products/categories'],
    queryFn: () => apiRequest('/api/pos/eat365/products/categories', 'GET'),
  });

  // Create product mutation
  const createProductMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/pos/eat365/products/create', 'POST', data),
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Product created successfully in Eat365',
      });
      setLocation('/admin/pos/mapping');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create product',
        variant: 'destructive',
      });
    },
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price || !formData.category_id) {
      toast({
        title: 'Validation Error',
        description: 'Name, price, and category are required fields',
        variant: 'destructive',
      });
      return;
    }

    console.log('Creating product in Eat365:', {
      name: formData.name,
      price: parseFloat(formData.price),
      category_id: formData.category_id
    });

    const submitData = {
      ...formData,
      price: parseFloat(formData.price),
      category_id: formData.category_id, // Keep as string (external_id)
      status: formData.status ? 1 : 0,
      cost_price: formData.cost_price ? parseFloat(formData.cost_price) : undefined,
      weight: formData.weight ? parseFloat(formData.weight) : undefined,
      calories: formData.calories ? parseInt(formData.calories) : undefined,
      spice_level: formData.spice_level ? parseInt(formData.spice_level) : undefined,
      preparation_time: formData.preparation_time ? parseInt(formData.preparation_time) : undefined,
      takeout_price: formData.takeout_price ? parseFloat(formData.takeout_price) : undefined,
      dine_in_price: formData.dine_in_price ? parseFloat(formData.dine_in_price) : undefined,
      remaining_quantity: formData.remaining_quantity ? parseInt(formData.remaining_quantity) : 100
    };

    createProductMutation.mutate(submitData);
  };

  const categories = categoriesData?.data?.categories || [];

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation('/admin/pos')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to POS
          </Button>
          <h1 className="text-2xl font-bold">Create Eat365 Product</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              New Product
            </CardTitle>
            <CardDescription>
              Create a new product directly in Eat365 POS system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Product Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter product name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category_id">Category *</Label>
                  <Select
                    value={formData.category_id}
                    onValueChange={(value) => handleInputChange('category_id', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categoriesLoading ? (
                        <SelectItem value="loading" disabled>Loading categories...</SelectItem>
                      ) : categories.length > 0 ? (
                        categories.map((category: Category) => (
                          <SelectItem key={category.id} value={category.external_id}>
                            {category.name} ({category.product_count} products)
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value="none" disabled>No categories available</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', e.target.value)}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="cost_price">Cost Price</Label>
                  <Input
                    id="cost_price"
                    type="number"
                    step="0.01"
                    value={formData.cost_price}
                    onChange={(e) => handleInputChange('cost_price', e.target.value)}
                    placeholder="0.00"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => handleInputChange('sku', e.target.value)}
                    placeholder="Product SKU"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="external_id">External ID</Label>
                  <Input
                    id="external_id"
                    value={formData.external_id}
                    onChange={(e) => handleInputChange('external_id', e.target.value)}
                    placeholder="External identifier"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Product description"
                  rows={3}
                />
              </div>

              {/* Additional Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (g)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={formData.weight}
                    onChange={(e) => handleInputChange('weight', e.target.value)}
                    placeholder="Weight in grams"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="calories">Calories</Label>
                  <Input
                    id="calories"
                    type="number"
                    value={formData.calories}
                    onChange={(e) => handleInputChange('calories', e.target.value)}
                    placeholder="Calories per serving"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="preparation_time">Prep Time (min)</Label>
                  <Input
                    id="preparation_time"
                    type="number"
                    value={formData.preparation_time}
                    onChange={(e) => handleInputChange('preparation_time', e.target.value)}
                    placeholder="Preparation time"
                  />
                </div>
              </div>

              {/* Other Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="allergens">Allergens</Label>
                  <Input
                    id="allergens"
                    value={formData.allergens}
                    onChange={(e) => handleInputChange('allergens', e.target.value)}
                    placeholder="e.g., nuts, dairy, gluten"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="spice_level">Spice Level (1-5)</Label>
                  <Input
                    id="spice_level"
                    type="number"
                    min="1"
                    max="5"
                    value={formData.spice_level}
                    onChange={(e) => handleInputChange('spice_level', e.target.value)}
                    placeholder="1-5"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="ingredients">Ingredients</Label>
                <Textarea
                  id="ingredients"
                  value={formData.ingredients}
                  onChange={(e) => handleInputChange('ingredients', e.target.value)}
                  placeholder="List of ingredients"
                  rows={2}
                />
              </div>

              {/* Status */}
              <div className="flex items-center space-x-2">
                <Switch
                  id="status"
                  checked={formData.status}
                  onCheckedChange={(checked) => handleInputChange('status', checked)}
                />
                <Label htmlFor="status">Active Product</Label>
              </div>

              {/* Pricing Options */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Pricing Options</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="takeout_price">Takeout Price</Label>
                    <Input
                      id="takeout_price"
                      type="number"
                      step="0.01"
                      placeholder="Takeout price (leave empty to use main price)"
                      value={formData.takeout_price}
                      onChange={(e) => handleInputChange('takeout_price', e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="dine_in_price">Dine-in Price</Label>
                    <Input
                      id="dine_in_price"
                      type="number"
                      step="0.01"
                      placeholder="Dine-in price (leave empty to use main price)"
                      value={formData.dine_in_price}
                      onChange={(e) => handleInputChange('dine_in_price', e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Service Options */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">Service Options</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_takeout"
                      checked={formData.is_takeout}
                      onCheckedChange={(checked) => handleInputChange('is_takeout', checked)}
                    />
                    <Label htmlFor="is_takeout">Available for Takeout</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_dine_in"
                      checked={formData.is_dine_in}
                      onCheckedChange={(checked) => handleInputChange('is_dine_in', checked)}
                    />
                    <Label htmlFor="is_dine_in">Available for Dine-in</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_printing_to_kitchen"
                      checked={formData.is_printing_to_kitchen}
                      onCheckedChange={(checked) => handleInputChange('is_printing_to_kitchen', checked)}
                    />
                    <Label htmlFor="is_printing_to_kitchen">Print to Kitchen</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_discount_excluded"
                      checked={formData.is_discount_excluded}
                      onCheckedChange={(checked) => handleInputChange('is_discount_excluded', checked)}
                    />
                    <Label htmlFor="is_discount_excluded">Exclude from Discounts</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_recommended"
                      checked={formData.is_recommended}
                      onCheckedChange={(checked) => handleInputChange('is_recommended', checked)}
                    />
                    <Label htmlFor="is_recommended">Recommended Item</Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="is_track_quantity"
                      checked={formData.is_track_quantity}
                      onCheckedChange={(checked) => handleInputChange('is_track_quantity', checked)}
                    />
                    <Label htmlFor="is_track_quantity">Track Quantity</Label>
                  </div>
                </div>
                
                {formData.is_track_quantity && (
                  <div className="space-y-2">
                    <Label htmlFor="remaining_quantity">Initial Quantity</Label>
                    <Input
                      id="remaining_quantity"
                      type="number"
                      placeholder="100"
                      value={formData.remaining_quantity}
                      onChange={(e) => handleInputChange('remaining_quantity', e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* Submit */}
              <div className="flex justify-end gap-4 pt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setLocation('/admin/pos')}
                  disabled={createProductMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createProductMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {createProductMutation.isPending ? (
                    'Creating...'
                  ) : (
                    <>
                      <Plus className="h-4 w-4" />
                      Create Product
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}