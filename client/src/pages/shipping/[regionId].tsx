import { useState, useMemo } from 'react';
import { useParams, Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

// Define shipping regions data
const SHIPPING_REGIONS = {
  'hk': { name: 'Hong Kong', flag: '🇭🇰', currency: 'HK$' },
  'us': { name: 'United States', flag: '🇺🇸', currency: 'US$' },
  'uk': { name: 'United Kingdom', flag: '🇬🇧', currency: '£' },
  'au': { name: 'Australia', flag: '🇦🇺', currency: 'AU$' },
  'ca': { name: 'Canada', flag: '🇨🇦', currency: 'CA$' },
  'sg': { name: 'Singapore', flag: '🇸🇬', currency: 'S$' },
  'cl': { name: 'Chile', flag: '🇨🇱', currency: 'CLP$' },
  'eu': { name: 'European Union', flag: '🇪🇺', currency: '€' },
  'asia': { name: 'Asia Pacific', flag: '🌏', currency: 'US$' }
};

const shippingMethodSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  price: z.string().transform(val => parseFloat(val) || 0),
  estimatedDeliveryDays: z.string().transform(val => parseInt(val) || 1),
  region: z.string().min(1, "Region is required"),
  isActive: z.boolean().default(true),
});

type ShippingMethodFormData = z.infer<typeof shippingMethodSchema>;

export default function RegionShippingMethods() {
  const { regionId } = useParams();
  const [search, setSearch] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const region = SHIPPING_REGIONS[regionId as keyof typeof SHIPPING_REGIONS];

  const form = useForm<ShippingMethodFormData>({
    resolver: zodResolver(shippingMethodSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      estimatedDeliveryDays: 1,
      region: region?.name || '',
      isActive: true,
    },
  });

  const editForm = useForm<ShippingMethodFormData>({
    resolver: zodResolver(shippingMethodSchema),
    defaultValues: {
      name: '',
      description: '',
      price: 0,
      estimatedDeliveryDays: 1,
      region: region?.name || '',
      isActive: true,
    },
  });

  // Fetch shipping methods for this region
  const { data: methods = [], isLoading } = useQuery({
    queryKey: ['/api/shipping-methods', regionId],
    queryFn: async () => {
      const response = await fetch(`/api/shipping-methods?region=${region?.name}`);
      if (!response.ok) throw new Error('Failed to fetch shipping methods');
      return response.json();
    },
    enabled: !!region
  });

  // Filter methods based on search
  const filteredMethods = useMemo(() => {
    if (!search) return methods;
    return methods.filter((method: any) =>
      method.name.toLowerCase().includes(search.toLowerCase()) ||
      method.description?.toLowerCase().includes(search.toLowerCase())
    );
  }, [methods, search]);

  // Create shipping method mutation
  const createMutation = useMutation({
    mutationFn: async (data: ShippingMethodFormData) => {
      return apiRequest('/api/shipping-methods', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods', regionId] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Shipping method created successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create shipping method",
        variant: "destructive",
      });
    },
  });

  // Update shipping method mutation
  const updateMutation = useMutation({
    mutationFn: async (data: ShippingMethodFormData & { id: number }) => {
      return apiRequest(`/api/shipping-methods/${data.id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods', regionId] });
      setEditDialogOpen(false);
      setEditingMethod(null);
      editForm.reset();
      toast({
        title: "Success",
        description: "Shipping method updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update shipping method",
        variant: "destructive",
      });
    },
  });

  // Toggle status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest(`/api/shipping-methods/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shipping-methods', regionId] });
      toast({
        title: "Success",
        description: "Shipping method status updated",
      });
    },
  });

  const formatCurrency = (amount: number) => {
    return `${region?.currency || 'HK$'}${amount.toFixed(2)}`;
  };

  const onSubmit = (data: ShippingMethodFormData) => {
    createMutation.mutate(data);
  };

  const onEditSubmit = (data: ShippingMethodFormData) => {
    if (editingMethod) {
      updateMutation.mutate({ ...data, id: editingMethod.id });
    }
  };

  const handleEdit = (method: any) => {
    setEditingMethod(method);
    editForm.reset({
      name: method.name,
      description: method.description || '',
      price: method.price,
      estimatedDeliveryDays: method.estimatedDeliveryDays || 1,
      region: method.region,
      isActive: method.isActive,
    });
    setEditDialogOpen(true);
  };

  if (!region) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <i className="ri-error-warning-line text-4xl text-gray-400 mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            Region not found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            The requested shipping region does not exist.
          </p>
          <Link href="/shipping-regions">
            <Button>
              <i className="ri-arrow-left-line mr-2"></i>
              Back to Regions
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Link href="/shipping-regions">
            <Button variant="ghost" size="icon">
              <i className="ri-arrow-left-line"></i>
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <div className="text-3xl">{region.flag}</div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {region.name} - Shipping Methods
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage delivery options for {region.name}
              </p>
            </div>
          </div>
        </div>
      </div>

      <main className="p-6">
        <Card className="mb-6">
          <CardHeader className="pb-3">
            <CardTitle>Shipping Methods for {region.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <div className="relative flex-1">
                <Input
                  type="text"
                  placeholder="Search shipping methods..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <i className="ri-add-line mr-2"></i>
                    Add Shipping Method
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[425px]">
                  <DialogHeader>
                    <DialogTitle>Add New Shipping Method</DialogTitle>
                    <DialogDescription>
                      Create a new shipping method for {region.name} with pricing and delivery information.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Enter shipping method name" {...field} />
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
                              <Textarea placeholder="Enter description (optional)" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="price"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Price ({region.currency})</FormLabel>
                            <FormControl>
                              <Input type="number" step="0.01" min="0" placeholder="0.00" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="estimatedDeliveryDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Estimated Delivery Days</FormLabel>
                            <FormControl>
                              <Input type="number" min="1" placeholder="1" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                              <FormLabel>Active</FormLabel>
                              <div className="text-sm text-muted-foreground">
                                Enable this shipping method for customers
                              </div>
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
                      
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setIsDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createMutation.isPending}>
                          {createMutation.isPending ? "Creating..." : "Create"}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Name</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Description</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Price</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Delivery Time</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-32" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-40" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-20" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-6 w-20 rounded-full" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <Skeleton className="h-8 w-8 rounded-md" />
                            <Skeleton className="h-8 w-8 rounded-md" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : filteredMethods && filteredMethods.length > 0 ? (
                    filteredMethods.map((method: any) => (
                      <tr key={method.id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="h-8 w-8 rounded-md bg-primary-100 text-primary-600 dark:bg-primary-900 dark:text-primary-400 flex items-center justify-center mr-3">
                              <i className="ri-truck-line"></i>
                            </div>
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-200">{method.name}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xs truncate">{method.description || "—"}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm font-medium text-gray-900 dark:text-gray-200">{formatCurrency(method.price)}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-500 dark:text-gray-400">
                            {method.estimatedDeliveryDays 
                              ? `${method.estimatedDeliveryDays} day${method.estimatedDeliveryDays !== 1 ? 's' : ''}` 
                              : "—"}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${method.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}>
                            {method.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex space-x-2">
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => toggleStatusMutation.mutate({ id: method.id, isActive: !method.isActive })}
                            >
                              <i className={`ri-${method.isActive ? 'eye-off-line' : 'eye-line'} text-gray-500 dark:text-gray-400`}></i>
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => handleEdit(method)}
                            >
                              <i className="ri-edit-line text-gray-500 dark:text-gray-400"></i>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">
                        {search ? "No shipping methods found matching your search" : "No shipping methods found for this region"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Edit Shipping Method Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Edit Shipping Method</DialogTitle>
              <DialogDescription>
                Update the shipping method details for {region.name}.
              </DialogDescription>
            </DialogHeader>
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(onEditSubmit)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Standard Delivery" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={editForm.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Delivery within 3-5 business days" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={editForm.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price ({region.currency})</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="0.00" 
                            {...field}
                            onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={editForm.control}
                    name="estimatedDeliveryDays"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Delivery Days</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="1" 
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={editForm.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enable this shipping method for customers
                        </div>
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
                <div className="flex justify-end space-x-2">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setEditDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? "Updating..." : "Update Method"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </main>
    </>
  );
}