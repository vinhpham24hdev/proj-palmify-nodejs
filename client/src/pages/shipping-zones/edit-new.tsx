import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, X, Plus, Edit, Trash2, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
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
      return apiRequest(`/api/shipping-zones/${zoneId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Shipping zone updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update shipping zone",
        variant: "destructive",
      });
    },
  });

  // Toggle method status mutation
  const toggleMethodMutation = useMutation({
    mutationFn: async ({ methodId, enabled }: { methodId: number; enabled: boolean }) => {
      return apiRequest(`/api/shipping-zones/${zoneId}/methods/${methodId}`, {
        method: "PUT",
        body: JSON.stringify({ enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
    },
  });

  const onSubmit = (data: ZoneFormData) => {
    updateZoneMutation.mutate(data);
  };

  if (isLoadingZone) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading zone details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!zone) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Zone not found</h2>
          <p className="text-gray-600 mb-4">The shipping zone you're looking for doesn't exist.</p>
          <Link href="/admin/shipping-zones">
            <Button>Back to Shipping Zones</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/admin/shipping-zones">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Shipping Zones
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Shipping Zone</h1>
          <p className="text-gray-600">Manage your shipping zone settings, regions, and methods</p>
        </div>
      </div>

      {/* Zone Details Form */}
      <Card>
        <CardHeader>
          <CardTitle>Zone Details</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Zone Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Enter zone name" {...field} />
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
                        placeholder="Enter zone description (optional)" 
                        {...field}
                        rows={3}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                <Button 
                  type="submit" 
                  disabled={updateZoneMutation.isPending}
                  className="min-w-[120px]"
                >
                  {updateZoneMutation.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Regions Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Regions</CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                Countries and regions where this shipping zone applies
              </p>
            </div>
            <Button size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Region
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {regions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {regions.map((region) => (
                <Badge key={region.id} variant="secondary" className="px-3 py-1">
                  {region.name}
                  <button
                    onClick={() => {
                      // Handle region removal
                    }}
                    className="ml-2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No regions configured</p>
              <p className="text-sm">Add regions to define where this shipping zone applies</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shipping Methods Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Shipping Methods</CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                Configure shipping options available for this zone
              </p>
            </div>
            <Button size="sm">
              <Plus className="w-4 h-4 mr-2" />
              Add Method
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {methods.length > 0 ? (
            <div className="space-y-4">
              {methods.map((method) => (
                <div key={method.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h4 className="font-medium">{method.name}</h4>
                      <Badge variant={method.enabled ? "default" : "secondary"}>
                        {method.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    {method.description && (
                      <p className="text-sm text-gray-600 mt-1">{method.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={method.enabled}
                      onCheckedChange={(enabled) => {
                        toggleMethodMutation.mutate({
                          methodId: method.id,
                          enabled,
                        });
                      }}
                    />
                    <Button variant="ghost" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>No shipping methods configured</p>
              <p className="text-sm">Add shipping methods to provide delivery options</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}