import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, X, Plus, Edit, Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { ShippingZone, ShippingRegion, ShippingMethod } from "@shared/schema";

const zoneFormSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  description: z.string().optional(),
});

type ZoneFormData = z.infer<typeof zoneFormSchema>;

export default function EditShippingZone() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const [, setLocation] = useLocation();
  const [showRegionDialog, setShowRegionDialog] = useState(false);
  const [showMethodDialog, setShowMethodDialog] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ZoneFormData>({
    resolver: zodResolver(zoneFormSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  // Fetch zone data
  const { data: zone, isLoading: isLoadingZone } = useQuery<ShippingZone>({
    queryKey: [`/api/shipping-zones/${zoneId}`],
    enabled: !!zoneId,
  });

  // Fetch regions
  const { data: regions = [] } = useQuery<ShippingRegion[]>({
    queryKey: [`/api/shipping-zones/${zoneId}/regions`],
    enabled: !!zoneId,
  });

  // Fetch methods
  const { data: methods = [] } = useQuery<ShippingMethod[]>({
    queryKey: [`/api/shipping-zones/${zoneId}/methods`],
    enabled: !!zoneId,
  });

  // Update form when zone data loads
  useEffect(() => {
    if (zone) {
      form.reset({
        name: zone.name,
        description: zone.description || "",
      });
    }
  }, [zone, form]);

  // Update zone mutation
  const updateZoneMutation = useMutation({
    mutationFn: async (data: ZoneFormData) => {
      return apiRequest("PATCH", `/api/shipping-zones/${zoneId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}`] });
      toast({
        title: "Zone updated",
        description: "Shipping zone has been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update shipping zone",
        variant: "destructive",
      });
    },
  });

  // Toggle method status mutation
  const toggleMethodMutation = useMutation({
    mutationFn: async ({ methodId, enabled }: { methodId: number; enabled: boolean }) => {
      return apiRequest("PATCH", `/api/shipping-zones/${zoneId}/methods/${methodId}`, { 
        enabled 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Method updated",
        description: "Shipping method status has been updated",
      });
    },
  });

  // Delete method mutation
  const deleteMethodMutation = useMutation({
    mutationFn: async (methodId: number) => {
      return apiRequest("DELETE", `/api/shipping-zones/${zoneId}/methods/${methodId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Method deleted",
        description: "Shipping method has been deleted",
      });
    },
  });

  const onSubmit = (data: ZoneFormData) => {
    updateZoneMutation.mutate(data);
  };

  const handleToggleMethod = (methodId: number, enabled: boolean) => {
    toggleMethodMutation.mutate({ methodId, enabled });
  };

  const handleDeleteMethod = (methodId: number) => {
    if (confirm("Are you sure you want to delete this shipping method?")) {
      deleteMethodMutation.mutate(methodId);
    }
  };

  if (isLoadingZone) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!zone) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Zone not found</h1>
          <Link href="/admin/shipping-zones">
            <Button>Back to Shipping Zones</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-6 text-sm">
        <Link href="/admin/shipping-zones" className="text-blue-600 hover:text-blue-800">
          Shipping zones
        </Link>
        <span className="text-gray-400">&gt;</span>
        <span className="font-medium">{zone.name}</span>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Zone Name Section */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="name" className="text-base font-medium">
                Zone name
              </Label>
              <p className="text-sm text-gray-500 mb-2">
                Give your zone a name! E.g. Local, or Worldwide.
              </p>
            </div>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input {...field} className="max-w-md" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Zone Regions Section */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Zone regions</Label>
              <p className="text-sm text-gray-500 mb-4">
                List the regions you'd like to include in your shipping zone. 
                Customers will be matched against these regions.
              </p>
            </div>
            
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {regions.map((region) => (
                  <Badge 
                    key={region.id} 
                    variant="secondary" 
                    className="flex items-center gap-1 px-3 py-1"
                  >
                    {region.name}
                    <X 
                      className="h-3 w-3 cursor-pointer hover:text-red-500" 
                      onClick={() => {
                        // TODO: Implement region removal
                      }}
                    />
                  </Badge>
                ))}
                {regions.length === 0 && (
                  <p className="text-sm text-gray-500">No regions added yet</p>
                )}
              </div>
              
              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowRegionDialog(true)}
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Region
                </Button>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm"
                  className="text-blue-600 hover:text-blue-800"
                >
                  Limit to specific ZIP/postcodes
                </Button>
              </div>
            </div>
          </div>

          {/* Shipping Methods Section */}
          <div className="space-y-4">
            <div>
              <Label className="text-base font-medium">Shipping methods</Label>
              <p className="text-sm text-gray-500 mb-4">
                Add the shipping methods you'd like to make available to customers in this zone.
              </p>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-hidden">
                  {/* Table Header */}
                  <div className="grid grid-cols-12 gap-4 p-4 bg-gray-50 dark:bg-gray-900 border-b text-sm font-medium text-gray-700 dark:text-gray-300">
                    <div className="col-span-1"></div>
                    <div className="col-span-4">Title</div>
                    <div className="col-span-2">Enabled</div>
                    <div className="col-span-4">Description</div>
                    <div className="col-span-1"></div>
                  </div>

                  {/* Method Rows */}
                  {methods.map((method) => (
                    <div 
                      key={method.id} 
                      className="grid grid-cols-12 gap-4 p-4 border-b hover:bg-gray-50 dark:hover:bg-gray-800 items-center"
                    >
                      <div className="col-span-1">
                        <GripVertical className="h-4 w-4 text-gray-400" />
                      </div>
                      
                      <div className="col-span-4">
                        <span className="font-medium">{method.name}</span>
                      </div>
                      
                      <div className="col-span-2">
                        <Switch
                          checked={method.enabled || false}
                          onCheckedChange={(enabled) => handleToggleMethod(method.id, enabled)}
                        />
                      </div>
                      
                      <div className="col-span-4">
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {method.description || "Lets you charge a fixed rate for shipping."}
                        </span>
                      </div>
                      
                      <div className="col-span-1">
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-blue-600 hover:text-blue-800 h-auto p-1"
                            onClick={() => {
                              setLocation(`/admin/shipping-zones/${zoneId}/methods/${method.id}/edit`);
                            }}
                          >
                            Edit
                          </Button>
                          <span className="text-gray-300">|</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-red-600 hover:text-red-800 h-auto p-1"
                            onClick={() => handleDeleteMethod(method.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {methods.length === 0 && (
                    <div className="p-8 text-center text-gray-500">
                      <p className="mb-4">No shipping methods added yet</p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setShowMethodDialog(true)}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Shipping Method
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {methods.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowMethodDialog(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Shipping Method
              </Button>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-between pt-6 border-t">
            <Link href="/admin/shipping-zones">
              <Button type="button" variant="outline">
                Cancel
              </Button>
            </Link>
            <Button 
              type="submit" 
              disabled={updateZoneMutation.isPending}
            >
              {updateZoneMutation.isPending ? "Saving..." : "Save Zone"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}