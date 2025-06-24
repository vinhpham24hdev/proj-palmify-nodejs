import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Plus, Search, MapPin, Trash2 } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import type { ShippingZone, ShippingRegion } from "@shared/schema";

const COUNTRY_LIST = [
  "United States", "Canada", "United Kingdom", "Australia", "Germany", 
  "France", "Japan", "Singapore", "Hong Kong", "South Korea", "Taiwan",
  "India", "Brazil", "Mexico", "Italy", "Spain", "Netherlands", "Sweden",
  "Norway", "Denmark", "Finland", "Belgium", "Switzerland", "Austria",
  "New Zealand", "Ireland", "Portugal", "Greece", "Poland", "Czech Republic"
];

const CURRENCIES = [
  { code: "USD", name: "US Dollar", symbol: "$" },
  { code: "EUR", name: "Euro", symbol: "€" },
  { code: "GBP", name: "British Pound", symbol: "£" },
  { code: "JPY", name: "Japanese Yen", symbol: "¥" },
  { code: "CAD", name: "Canadian Dollar", symbol: "CA$" },
  { code: "AUD", name: "Australian Dollar", symbol: "AU$" },
  { code: "HKD", name: "Hong Kong Dollar", symbol: "HK$" },
  { code: "SGD", name: "Singapore Dollar", symbol: "S$" },
  { code: "CHF", name: "Swiss Franc", symbol: "CHF" },
  { code: "SEK", name: "Swedish Krona", symbol: "SEK" },
];

const regionSchema = z.object({
  name: z.string().min(1, "Region name is required"),
  countries: z.array(z.string()).min(1, "At least one country is required"),
  currency: z.string().min(1, "Currency is required"),
  isActive: z.boolean().default(true),
});

type RegionForm = z.infer<typeof regionSchema>;

export default function ZoneRegions() {
  const { zoneId } = useParams();
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<RegionForm>({
    resolver: zodResolver(regionSchema),
    defaultValues: {
      name: "",
      countries: [],
      currency: "USD",
      isActive: true,
    },
  });

  const { data: zone } = useQuery<ShippingZone>({
    queryKey: [`/api/shipping-zones/${zoneId}`],
  });

  const { data: regions = [], isLoading } = useQuery<ShippingRegion[]>({
    queryKey: [`/api/shipping-zones/${zoneId}/regions`],
  });

  const createMutation = useMutation({
    mutationFn: async (data: RegionForm) => {
      return apiRequest("POST", `/api/shipping-zones/${zoneId}/regions`, {
        ...data,
        zoneId: parseInt(zoneId!),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/regions`] });
      toast({
        title: "Region created",
        description: "New region has been added to the zone",
      });
      setIsDialogOpen(false);
      setSelectedCountries([]);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create region",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<RegionForm> }) => {
      return apiRequest("PATCH", `/api/shipping-regions/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/regions`] });
      toast({
        title: "Region updated",
        description: "Region has been updated successfully",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (regionId: number) => {
      return apiRequest("DELETE", `/api/shipping-regions/${regionId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/regions`] });
      toast({
        title: "Region deleted",
        description: "Region has been removed from the zone",
      });
    },
  });

  const filteredRegions = regions.filter(region => 
    region.name.toLowerCase().includes(search.toLowerCase()) ||
    region.countries.some(country => 
      country.toLowerCase().includes(search.toLowerCase())
    )
  );

  const onSubmit = (data: RegionForm) => {
    createMutation.mutate({
      ...data,
      countries: selectedCountries,
    });
  };

  const addCountry = (country: string) => {
    if (!selectedCountries.includes(country)) {
      setSelectedCountries([...selectedCountries, country]);
    }
  };

  const removeCountry = (country: string) => {
    setSelectedCountries(selectedCountries.filter(c => c !== country));
  };

  const toggleRegionStatus = (id: number, isActive: boolean) => {
    updateMutation.mutate({ id, data: { isActive } });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading regions...</div>;
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/shipping-zones">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Zones
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{zone?.name} - Regions</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage regions within this shipping zone
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search regions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Region
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add New Region</DialogTitle>
              <DialogDescription>
                Create a new region within the {zone?.name} zone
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
                        <Input placeholder="e.g., North America, Western Europe" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div>
                  <FormLabel>Countries</FormLabel>
                  <Select onValueChange={addCountry}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select countries to add" />
                    </SelectTrigger>
                    <SelectContent>
                      {COUNTRY_LIST.filter(country => !selectedCountries.includes(country))
                        .map(country => (
                        <SelectItem key={country} value={country}>
                          {country}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {selectedCountries.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {selectedCountries.map(country => (
                        <Badge 
                          key={country} 
                          variant="secondary" 
                          className="cursor-pointer"
                          onClick={() => removeCountry(country)}
                        >
                          {country}
                          <Trash2 className="ml-1 h-3 w-3" />
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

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
                          {CURRENCIES.map(currency => (
                            <SelectItem key={currency.code} value={currency.code}>
                              {currency.symbol} {currency.name} ({currency.code})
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
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enable this region for shipping calculations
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
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || selectedCountries.length === 0}
                  >
                    {createMutation.isPending ? "Creating..." : "Create Region"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {filteredRegions.map((region) => (
          <div
            key={region.id}
            className="border rounded-lg p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-green-500" />
                <div>
                  <h3 className="font-semibold">{region.name}</h3>
                  <p className="text-sm text-gray-500">
                    Currency: {region.currency}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={region.isActive}
                  onCheckedChange={(checked) => toggleRegionStatus(region.id, checked)}
                  disabled={updateMutation.isPending}
                />
                <Badge variant={region.isActive ? "default" : "secondary"}>
                  {region.isActive ? "Active" : "Inactive"}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate(region.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {region.countries.map(country => (
                <Badge key={country} variant="outline" className="text-xs">
                  {country}
                </Badge>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filteredRegions.length === 0 && (
        <div className="text-center py-12">
          <MapPin className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No regions found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {search ? "No regions match your search criteria." : "Add regions to organize countries within this zone."}
          </p>
          {!search && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Region
            </Button>
          )}
        </div>
      )}
    </div>
  );
}