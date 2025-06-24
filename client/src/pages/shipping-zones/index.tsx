import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search, Globe, Settings, MapPin, Trash2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

import type { ShippingZone, ShippingRegion, ShippingMethod } from "@shared/schema";

const zoneSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

type ZoneForm = z.infer<typeof zoneSchema>;

// Component for individual shipping zone row
function ShippingZoneRow({ 
  zone, 
  onToggleStatus, 
  onDelete, 
  isUpdating, 
  isDeleting 
}: {
  zone: ShippingZone;
  onToggleStatus: (id: number, isActive: boolean) => void;
  onDelete: (id: number) => void;
  isUpdating: boolean;
  isDeleting: boolean;
}) {
  const { data: regions = [] } = useQuery<ShippingRegion[]>({
    queryKey: [`/api/shipping-zones/${zone.id}/regions`],
  });

  const { data: methods = [] } = useQuery<ShippingMethod[]>({
    queryKey: [`/api/shipping-zones/${zone.id}/methods`],
  });

  return (
    <tr className="hover:bg-gray-50 dark:hover:bg-gray-700">
      <td className="px-6 py-4 whitespace-nowrap">
        <div className="flex items-center">
          <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center">
            <div className="h-6 w-6 bg-gray-200 dark:bg-gray-600 rounded flex items-center justify-center">
              <span className="text-xs">⚬⚬</span>
            </div>
          </div>
          <div className="ml-4">
            <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {zone.name}
            </div>
            {zone.description && (
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {zone.description}
              </div>
            )}
          </div>
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="text-sm text-gray-900 dark:text-gray-100">
          {regions.length > 0 ? (
            <div className="space-y-1">
              {regions.slice(0, 3).map(region => (
                <div key={region.id}>{region.name}</div>
              ))}
              {regions.length > 3 && (
                <div className="text-gray-500 dark:text-gray-400">
                  +{regions.length - 3} more
                </div>
              )}
            </div>
          ) : (
            <span className="text-gray-500 dark:text-gray-400">No regions</span>
          )}
        </div>
      </td>
      <td className="px-6 py-4">
        <div className="text-sm text-gray-900 dark:text-gray-100">
          {methods.length > 0 ? (
            <div className="space-y-1">
              {methods.slice(0, 3).map(method => (
                <div key={method.id} className="flex items-center gap-2">
                  <span>{method.name}</span>
                  {method.price > 0 && (
                    <span className="text-gray-500 dark:text-gray-400">
                      (${method.price})
                    </span>
                  )}
                  {method.freeShippingThreshold && method.freeShippingThreshold > 0 && (
                    <span className="text-green-600 text-xs">
                      Free over ${method.freeShippingThreshold}
                    </span>
                  )}
                </div>
              ))}
              {methods.length > 3 && (
                <div className="text-gray-500 dark:text-gray-400">
                  +{methods.length - 3} more methods
                </div>
              )}
            </div>
          ) : (
            <span className="text-gray-500 dark:text-gray-400">No methods</span>
          )}
        </div>
      </td>
      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
        <div className="flex items-center justify-end gap-2">
          <Link href={`/admin/shipping-zones/${zone.id}/regions`}>
            <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-900">
              Edit
            </Button>
          </Link>
          <span className="text-gray-300">|</span>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-red-600 hover:text-red-900"
            onClick={() => onDelete(zone.id)}
            disabled={isDeleting}
          >
            Delete
          </Button>
        </div>
      </td>
    </tr>
  );
}

export default function ShippingZones() {
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ZoneForm>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: "",
      description: "",
      isActive: true,
    },
  });

  const { data: zones = [], isLoading } = useQuery<ShippingZone[]>({
    queryKey: ["/api/shipping-zones"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: ZoneForm) => {
      return apiRequest("POST", "/api/shipping-zones", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-zones"] });
      toast({
        title: "Zone created",
        description: "New shipping zone has been created successfully",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create shipping zone",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<ZoneForm> }) => {
      return apiRequest("PATCH", `/api/shipping-zones/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-zones"] });
      toast({
        title: "Zone updated",
        description: "Shipping zone has been updated successfully",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest("DELETE", `/api/shipping-zones/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-zones"] });
      toast({
        title: "Zone deleted",
        description: "Shipping zone has been deleted successfully",
      });
    },
  });

  const filteredZones = zones.filter(zone => 
    zone.name.toLowerCase().includes(search.toLowerCase()) ||
    (zone.description && zone.description.toLowerCase().includes(search.toLowerCase()))
  );

  const onSubmit = (data: ZoneForm) => {
    createMutation.mutate(data);
  };

  const toggleZoneStatus = (id: number, isActive: boolean) => {
    updateMutation.mutate({ id, data: { isActive } });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading zones...</div>;
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <div className="flex items-center gap-4 mb-4">
            <h1 className="text-2xl font-bold">Shipping zones</h1>
            <span className="text-blue-600 hover:text-blue-800 cursor-pointer">Shipping settings</span>
            <span className="text-gray-400">|</span>
            <span className="text-gray-500">Classes</span>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              A shipping zone consists of the region(s) you'd like to ship to and the shipping method(s) offered. A shopper can only be matched 
              to one zone, and we'll use their shipping address to show them the methods available in their area. To offer local pickup, configure 
              your pickup locations in the{" "}
              <span className="text-blue-600 hover:text-blue-800 cursor-pointer underline">
                local pickup settings
              </span>.
            </p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              Add zone
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Shipping Zone</DialogTitle>
              <DialogDescription>
                Create a new shipping zone to group regions and manage shipping methods
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Zone Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., North America, Europe, Asia Pacific" {...field} />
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
                        <Textarea 
                          placeholder="Optional description for this zone"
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
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Enable this zone for shipping calculations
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
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create Zone"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search zones..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>
      </div>

      {/* Shipping Zones Table */}
      <div className="bg-white dark:bg-gray-800 border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                Zone name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                Region(s)
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                Shipping method(s)
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-600">
            {filteredZones.map((zone) => (
              <ShippingZoneRow
                key={zone.id}
                zone={zone}
                onToggleStatus={toggleZoneStatus}
                onDelete={(id) => deleteMutation.mutate(id)}
                isUpdating={updateMutation.isPending}
                isDeleting={deleteMutation.isPending}
              />
            ))}
          </tbody>
        </table>
      </div>

      {filteredZones.length === 0 && (
        <div className="bg-white dark:bg-gray-800 border rounded-lg p-12 text-center">
          <Globe className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No shipping zones found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {search ? "No zones match your search criteria." : "Get started by creating your first shipping zone."}
          </p>
          {!search && (
            <Button variant="outline" onClick={() => setIsDialogOpen(true)}>
              Add zone
            </Button>
          )}
        </div>
      )}

      {/* Rest of the world zone */}
      {filteredZones.length > 0 && (
        <div className="bg-white dark:bg-gray-800 border rounded-lg overflow-hidden mt-6">
          <table className="w-full">
            <tbody>
              <tr className="border-t">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-10 w-10 flex items-center justify-center">
                      <Globe className="h-5 w-5 text-gray-400" />
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                        Rest of the world
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    An optional zone you can use to set the shipping method(s) available to any regions that have not been listed above.
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-500 dark:text-gray-400">
                    Not configured
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                  <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-900">
                    Edit
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}