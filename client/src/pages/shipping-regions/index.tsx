import { useState } from 'react';
import { Link } from 'wouter';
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
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

// Form schema for region creation/editing
const regionFormSchema = z.object({
  name: z.string().min(1, 'Region name is required'),
  currency: z.string().min(1, 'Currency is required'),
  flag: z.string().min(1, 'Flag emoji is required'),
  freeShippingThreshold: z.number().min(0, 'Free shipping threshold must be positive'),
  countries: z.string().min(1, 'Countries list is required'),
  isActive: z.boolean().default(true),
});

type RegionFormData = z.infer<typeof regionFormSchema>;

// Common currencies for the dropdown
const CURRENCIES = [
  { value: 'USD', label: 'USD - US Dollar' },
  { value: 'EUR', label: 'EUR - Euro' },
  { value: 'GBP', label: 'GBP - British Pound' },
  { value: 'HKD', label: 'HKD - Hong Kong Dollar' },
  { value: 'SGD', label: 'SGD - Singapore Dollar' },
  { value: 'AUD', label: 'AUD - Australian Dollar' },
  { value: 'CAD', label: 'CAD - Canadian Dollar' },
  { value: 'JPY', label: 'JPY - Japanese Yen' },
  { value: 'CNY', label: 'CNY - Chinese Yuan' },
  { value: 'CHF', label: 'CHF - Swiss Franc' },
  { value: 'SEK', label: 'SEK - Swedish Krona' },
  { value: 'NOK', label: 'NOK - Norwegian Krone' },
  { value: 'DKK', label: 'DKK - Danish Krone' },
  { value: 'PLN', label: 'PLN - Polish Zloty' },
  { value: 'CZK', label: 'CZK - Czech Koruna' },
  { value: 'HUF', label: 'HUF - Hungarian Forint' },
  { value: 'RON', label: 'RON - Romanian Leu' },
  { value: 'BGN', label: 'BGN - Bulgarian Lev' },
  { value: 'HRK', label: 'HRK - Croatian Kuna' },
];

// Define shipping regions with comprehensive data
const SHIPPING_REGIONS = [
  {
    id: 'hk',
    name: 'Hong Kong',
    flag: '🇭🇰',
    currency: 'HK$',
    freeShippingThreshold: 500,
    countries: ['Hong Kong'],
    methodsCount: 4,
    isActive: true
  },
  {
    id: 'us',
    name: 'United States',
    flag: '🇺🇸',
    currency: 'US$',
    freeShippingThreshold: 75,
    countries: ['United States'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'uk',
    name: 'United Kingdom',
    flag: '🇬🇧',
    currency: '£',
    freeShippingThreshold: 50,
    countries: ['United Kingdom', 'England', 'Scotland', 'Wales', 'Northern Ireland'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'au',
    name: 'Australia',
    flag: '🇦🇺',
    currency: 'AU$',
    freeShippingThreshold: 100,
    countries: ['Australia'],
    methodsCount: 2,
    isActive: true
  },
  {
    id: 'ca',
    name: 'Canada',
    flag: '🇨🇦',
    currency: 'CA$',
    freeShippingThreshold: 100,
    countries: ['Canada'],
    methodsCount: 2,
    isActive: true
  },
  {
    id: 'sg',
    name: 'Singapore',
    flag: '🇸🇬',
    currency: 'S$',
    freeShippingThreshold: 80,
    countries: ['Singapore'],
    methodsCount: 3,
    isActive: true
  },
  {
    id: 'cl',
    name: 'Chile',
    flag: '🇨🇱',
    currency: 'CLP$',
    freeShippingThreshold: 50000,
    countries: ['Chile'],
    methodsCount: 1,
    isActive: true
  },
  {
    id: 'eu',
    name: 'European Union',
    flag: '🇪🇺',
    currency: '€',
    freeShippingThreshold: 60,
    countries: ['Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Belgium', 'Austria', 'Portugal'],
    methodsCount: 4,
    isActive: false
  },
  {
    id: 'asia',
    name: 'Asia Pacific',
    flag: '🌏',
    currency: 'US$',
    freeShippingThreshold: 100,
    countries: ['Japan', 'South Korea', 'Taiwan', 'Malaysia', 'Thailand', 'Philippines', 'Indonesia'],
    methodsCount: 2,
    isActive: false
  }
];

export default function ShippingRegions() {
  const [search, setSearch] = useState('');
  const [editingRegion, setEditingRegion] = useState<ShippingRegion | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [regionToDelete, setRegionToDelete] = useState<ShippingRegion | null>(null);
  const { toast } = useToast();

  // Form for editing regions
  const form = useForm<RegionFormData>({
    resolver: zodResolver(regionFormSchema),
    defaultValues: {
      name: '',
      currency: '',
      flag: '',
      freeShippingThreshold: 0,
      countries: '',
      isActive: true,
    },
  });

  // Open edit dialog and populate form
  const handleEditRegion = (region: ShippingRegion) => {
    setEditingRegion(region);
    form.reset({
      name: region.name,
      currency: region.currency,
      flag: region.flag,
      freeShippingThreshold: region.freeShippingThreshold,
      countries: region.countries.join(', '),
      isActive: region.isActive,
    });
    setIsEditDialogOpen(true);
  };

  // Handle form submission
  const onSubmit = (data: RegionFormData) => {
    const countriesArray = data.countries.split(',').map(c => c.trim()).filter(c => c);
    
    // Update the region in localStorage (simulating save)
    const regions = [...SHIPPING_REGIONS];
    const index = regions.findIndex(r => r.id === editingRegion?.id);
    if (index !== -1) {
      regions[index] = {
        ...regions[index],
        name: data.name,
        currency: data.currency,
        flag: data.flag,
        freeShippingThreshold: data.freeShippingThreshold,
        countries: countriesArray,
        isActive: data.isActive,
      };
      
      // In a real app, you would save to the backend here
      toast({
        title: "Region updated",
        description: `${data.name} region has been updated successfully.`,
      });
    }

    setIsEditDialogOpen(false);
    setEditingRegion(null);
    form.reset();
  };

  // Handle delete region
  const handleDeleteRegion = (region: ShippingRegion) => {
    setRegionToDelete(region);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (regionToDelete) {
      // In a real app, you would delete from the backend here
      toast({
        title: "Region deleted",
        description: `${regionToDelete.name} region has been deleted.`,
        variant: "destructive",
      });
    }
    setIsDeleteDialogOpen(false);
    setRegionToDelete(null);
  };

  // Filter regions based on search
  const filteredRegions = SHIPPING_REGIONS.filter(region =>
    region.name.toLowerCase().includes(search.toLowerCase()) ||
    region.countries.some(country => country.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Shipping Regions</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage shipping regions and their available delivery methods
          </p>
        </div>
      </div>

      <main className="space-y-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Available Shipping Regions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <div className="relative flex-1 max-w-md">
                <Input
                  type="text"
                  placeholder="Search regions or countries..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>Active</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                  <span>Inactive</span>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Region</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Free Shipping</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Countries</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Methods</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                  {filteredRegions.map((region) => (
                    <tr key={region.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="text-2xl mr-3">{region.flag}</div>
                          <div>
                            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {region.name}
                            </div>
                            <div className="text-sm text-gray-500 dark:text-gray-400">
                              {region.countries.length} {region.countries.length === 1 ? 'country' : 'countries'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-gray-900 dark:text-gray-200">
                          {region.currency}{region.freeShippingThreshold.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {region.countries.slice(0, 2).map((country) => (
                            <Badge key={country} variant="outline" className="text-xs">
                              {country}
                            </Badge>
                          ))}
                          {region.countries.length > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{region.countries.length - 2} more
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Badge variant="outline">{region.methodsCount} methods</Badge>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs rounded-full ${region.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300' : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'}`}>
                          {region.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <Link href={`/shipping/${region.id}`}>
                            <Button 
                              size="sm"
                              variant={region.isActive ? "default" : "outline"}
                              disabled={!region.isActive}
                            >
                              <i className="ri-truck-line mr-2"></i>
                              {region.isActive ? 'Manage' : 'Coming Soon'}
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditRegion(region)}
                          >
                            <i className="ri-edit-line"></i>
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteRegion(region)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <i className="ri-delete-bin-line"></i>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredRegions.length === 0 && (
              <div className="text-center py-12">
                <i className="ri-map-2-line text-4xl text-gray-300 dark:text-gray-600 mb-4"></i>
                <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                  No regions found
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  {search ? "Try adjusting your search criteria" : "No shipping regions available"}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                  <i className="ri-global-line text-blue-600 dark:text-blue-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Total Regions</p>
                  <p className="text-xl font-semibold">{SHIPPING_REGIONS.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                  <i className="ri-check-line text-green-600 dark:text-green-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Active Regions</p>
                  <p className="text-xl font-semibold">{SHIPPING_REGIONS.filter(r => r.isActive).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                  <i className="ri-earth-line text-purple-600 dark:text-purple-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Countries Covered</p>
                  <p className="text-xl font-semibold">
                    {SHIPPING_REGIONS.reduce((acc, region) => acc + region.countries.length, 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                  <i className="ri-truck-line text-orange-600 dark:text-orange-400"></i>
                </div>
                <div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Shipping Methods</p>
                  <p className="text-xl font-semibold">
                    {SHIPPING_REGIONS.reduce((acc, region) => acc + region.methodsCount, 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Edit Region Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Region</DialogTitle>
            <DialogDescription>
              Update the shipping region details and configuration.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Region Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Hong Kong" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select currency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {CURRENCIES.map((currency) => (
                            <SelectItem key={currency.value} value={currency.value}>
                              {currency.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="flag"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Flag Emoji</FormLabel>
                      <FormControl>
                        <Input placeholder="🇭🇰" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="freeShippingThreshold"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Free Shipping Threshold</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="500" 
                        {...field}
                        onChange={e => field.onChange(Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="countries"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Countries</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Hong Kong, Macau (comma-separated)"
                        className="min-h-[80px]"
                        {...field}
                      />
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
                      <FormLabel>Active Status</FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Enable shipping for this region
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

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    setEditingRegion(null);
                    form.reset();
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Region</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{regionToDelete?.name}"? This action cannot be undone
              and will remove all associated shipping methods.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRegionToDelete(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Region
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}