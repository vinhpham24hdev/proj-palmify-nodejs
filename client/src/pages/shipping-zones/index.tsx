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

import type { ShippingZone } from "@shared/schema";

const zoneSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

type ZoneForm = z.infer<typeof zoneSchema>;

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
          <h1 className="text-2xl font-bold">Shipping Zones</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Manage shipping zones to organize regions and shipping methods
          </p>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Zone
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredZones.map((zone) => (
          <div
            key={zone.id}
            className="border rounded-lg p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2">
                <Globe className="h-5 w-5 text-blue-500" />
                <h3 className="font-semibold">{zone.name}</h3>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={zone.isActive}
                  onCheckedChange={(checked) => toggleZoneStatus(zone.id, checked)}
                  disabled={updateMutation.isPending}
                />
                <Badge variant={zone.isActive ? "default" : "secondary"}>
                  {zone.isActive ? "Active" : "Inactive"}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate(zone.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {zone.description && (
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {zone.description}
              </p>
            )}

            <div className="flex gap-2">
              <Link href={`/admin/shipping-zones/${zone.id}/regions`}>
                <Button variant="outline" size="sm" className="flex-1">
                  <MapPin className="mr-2 h-4 w-4" />
                  Regions
                </Button>
              </Link>
              <Link href={`/admin/shipping-zones/${zone.id}/methods`}>
                <Button variant="outline" size="sm" className="flex-1">
                  <Settings className="mr-2 h-4 w-4" />
                  Methods
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {filteredZones.length === 0 && (
        <div className="text-center py-12">
          <Globe className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No shipping zones found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {search ? "No zones match your search criteria." : "Get started by creating your first shipping zone."}
          </p>
          {!search && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Create Zone
            </Button>
          )}
        </div>
      )}
    </div>
  );
}