import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Plus } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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

const COUNTRY_LIST = [
  "United States", "Canada", "United Kingdom", "Australia", "Germany", 
  "France", "Japan", "Singapore", "Hong Kong", "South Korea", "Taiwan",
  "India", "Brazil", "Mexico", "Italy", "Spain", "Netherlands", "Sweden",
  "Norway", "Denmark", "Finland", "Belgium", "Switzerland", "Austria",
  "New Zealand", "Ireland", "Portugal", "Greece", "Poland", "Czech Republic"
];

const zoneSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  regions: z.array(z.string()).min(1, "At least one region is required"),
  shippingMethods: z.array(z.object({
    name: z.string().min(1, "Method name is required"),
    price: z.number().min(0, "Price must be positive"),
    enabled: z.boolean().default(true),
    description: z.string().optional(),
  })).default([]),
});

type ZoneForm = z.infer<typeof zoneSchema>;

export default function AddShippingZone() {
  const [, setLocation] = useLocation();
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [regionFilter, setRegionFilter] = useState("");
  const [shippingMethods, setShippingMethods] = useState<Array<{
    id: string;
    name: string;
    price: number;
    enabled: boolean;
    description: string;
  }>>([]);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ZoneForm>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: "",
      regions: [],
      shippingMethods: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ZoneForm) => {
      // First create the zone
      const zone = await apiRequest("POST", "/api/shipping-zones", {
        name: data.name,
        description: `Shipping zone for ${data.regions.join(", ")}`,
        isActive: true,
      });

      // Then create regions for the zone
      for (const regionName of data.regions) {
        await apiRequest("POST", `/api/shipping-zones/${zone.id}/regions`, {
          zoneId: zone.id,
          name: regionName,
          countries: [regionName], // Simplified - treating region as country
          currency: "USD",
          isActive: true,
        });
      }

      // Finally create shipping methods
      for (const method of data.shippingMethods) {
        await apiRequest("POST", `/api/shipping-zones/${zone.id}/methods`, {
          zoneId: zone.id,
          name: method.name,
          description: method.description,
          price: method.price,
          estimatedDeliveryDays: 5,
          isActive: method.enabled,
        });
      }

      return zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-zones"] });
      toast({
        title: "Zone created",
        description: "New shipping zone has been created successfully",
      });
      setLocation("/admin/shipping-zones");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create shipping zone",
        variant: "destructive",
      });
    },
  });

  const addRegion = (region: string) => {
    if (!selectedRegions.includes(region)) {
      setSelectedRegions([...selectedRegions, region]);
    }
  };

  const removeRegion = (region: string) => {
    setSelectedRegions(selectedRegions.filter(r => r !== region));
  };

  const addShippingMethod = () => {
    const newMethod = {
      id: Date.now().toString(),
      name: "",
      price: 0,
      enabled: true,
      description: "",
    };
    setShippingMethods([...shippingMethods, newMethod]);
  };

  const updateShippingMethod = (id: string, updates: Partial<typeof shippingMethods[0]>) => {
    setShippingMethods(methods => 
      methods.map(method => 
        method.id === id ? { ...method, ...updates } : method
      )
    );
  };

  const removeShippingMethod = (id: string) => {
    setShippingMethods(methods => methods.filter(method => method.id !== id));
  };

  const onSubmit = (data: ZoneForm) => {
    createMutation.mutate({
      ...data,
      regions: selectedRegions,
      shippingMethods: shippingMethods.filter(method => method.name.trim()),
    });
  };

  const filteredRegions = COUNTRY_LIST.filter(country =>
    country.toLowerCase().includes(regionFilter.toLowerCase()) &&
    !selectedRegions.includes(country)
  );

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/shipping-zones">
          <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Shipping zones
          </Button>
        </Link>
        <span className="text-gray-400">&gt;</span>
        <span className="font-medium">Zone</span>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Zone Name Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Zone name</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Give your zone a name! E.g. Local, or Worldwide.
            </p>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                      placeholder="Zone name"
                      className="max-w-md"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Zone Regions Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Zone regions</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              List the regions you'd like to include in your shipping zone. Customers will be matched against these regions.
            </p>
            
            <div className="space-y-4">
              <div className="relative">
                <Input
                  placeholder="Start typing to filter zones"
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="max-w-md"
                />
              </div>
              
              <Button 
                type="button" 
                variant="link" 
                className="text-blue-600 hover:text-blue-800 p-0"
              >
                Limit to specific ZIP/postcodes
              </Button>

              {/* Filtered regions dropdown */}
              {regionFilter && filteredRegions.length > 0 && (
                <div className="border rounded-lg max-w-md max-h-48 overflow-y-auto">
                  {filteredRegions.slice(0, 10).map(region => (
                    <button
                      key={region}
                      type="button"
                      onClick={() => {
                        addRegion(region);
                        setRegionFilter("");
                      }}
                      className="w-full text-left px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 border-b last:border-b-0"
                    >
                      {region}
                    </button>
                  ))}
                </div>
              )}

              {/* Selected regions */}
              {selectedRegions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-medium text-sm">Selected regions:</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedRegions.map(region => (
                      <div
                        key={region}
                        className="flex items-center gap-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm"
                      >
                        {region}
                        <button
                          type="button"
                          onClick={() => removeRegion(region)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Methods Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Shipping methods</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Add the shipping methods you'd like to make available to customers in this zone.
            </p>

            {shippingMethods.length === 0 ? (
              <div className="bg-gray-50 dark:bg-gray-700 border rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  You can add multiple shipping methods within this zone. Only customers within the zone will see them.
                </p>
              </div>
            ) : (
              <div className="space-y-4 mb-4">
                <div className="grid grid-cols-4 gap-4 text-sm font-medium text-gray-500 dark:text-gray-400 border-b pb-2">
                  <div>Title</div>
                  <div>Enabled</div>
                  <div>Description</div>
                  <div>Price</div>
                </div>
                {shippingMethods.map(method => (
                  <div key={method.id} className="grid grid-cols-4 gap-4 items-center border-b pb-4">
                    <Input
                      placeholder="Method name"
                      value={method.name}
                      onChange={(e) => updateShippingMethod(method.id, { name: e.target.value })}
                    />
                    <Switch
                      checked={method.enabled}
                      onCheckedChange={(enabled) => updateShippingMethod(method.id, { enabled })}
                    />
                    <Input
                      placeholder="Description"
                      value={method.description}
                      onChange={(e) => updateShippingMethod(method.id, { description: e.target.value })}
                    />
                    <div className="flex items-center gap-2">
                      <span>$</span>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00"
                        value={method.price}
                        onChange={(e) => updateShippingMethod(method.id, { price: parseFloat(e.target.value) || 0 })}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeShippingMethod(method.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button
              type="button"
              onClick={addShippingMethod}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Add shipping method
            </Button>
          </div>

          {/* Save Button */}
          <div className="flex justify-start">
            <Button
              type="submit"
              disabled={createMutation.isPending || selectedRegions.length === 0}
              className="bg-gray-600 hover:bg-gray-700"
            >
              {createMutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}