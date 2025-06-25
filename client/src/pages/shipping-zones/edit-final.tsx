import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ArrowLeft, Plus, Edit, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import RegionSelector from "@/components/RegionSelector";
import type { ShippingZone, ShippingRegion, ShippingMethod } from "@shared/schema";

export default function EditShippingZone() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isRegionDialogOpen, setIsRegionDialogOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  // Fetch zone data
  const { data: zone, isLoading } = useQuery<ShippingZone>({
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
      reset({
        name: zone.name,
        description: zone.description || "",
      });
    }
  }, [zone, reset]);

  // Update zone mutation
  const updateZone = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("PUT", `/api/shipping-zones/${zoneId}`, data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Zone updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones`] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update zone",
        variant: "destructive",
      });
    },
  });

  // Toggle method status
  const toggleMethod = useMutation({
    mutationFn: async ({ methodId, enabled }: { methodId: number; enabled: boolean }) => {
      return apiRequest(
        "PUT",
        `/api/shipping-zones/${zoneId}/methods/${methodId}`,
        { enabled }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Success", 
        description: "Shipping method updated",
      });
    },
  });

  // Update regions
  const updateRegions = useMutation({
    mutationFn: async (selectedRegions: ShippingRegion[]) => {
      console.log('Sending regions to API:', selectedRegions);
      return apiRequest(
        "PUT",
        `/api/shipping-zones/${zoneId}/regions`,
        { regions: selectedRegions }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/regions`] });
      toast({
        title: "Success",
        description: "Regions updated successfully",
      });
    },
    onError: (error) => {
      console.error("Failed to update regions:", error);
      toast({
        title: "Error",
        description: "Failed to update regions",
        variant: "destructive",
      });
    },
  });

  const handleRegionsChange = (selectedRegions: ShippingRegion[]) => {
    console.log('Updating regions with:', selectedRegions);
    updateRegions.mutate(selectedRegions);
  };

  const onSubmit = (data: any) => {
    updateZone.mutate(data);
  };

  if (isLoading) {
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
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <Label htmlFor="name">Zone Name</Label>
              <Input
                id="name"
                placeholder="Enter zone name"
                {...register("name", { required: "Zone name is required" })}
              />
              {errors.name && (
                <p className="text-sm text-red-600 mt-1">{errors.name.message as string}</p>
              )}
            </div>

            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea 
                id="description"
                placeholder="Enter zone description (optional)" 
                {...register("description")}
                rows={3}
              />
            </div>

            <div className="flex justify-end">
              <Button 
                type="submit" 
                disabled={updateZone.isPending}
                className="min-w-[120px]"
              >
                {updateZone.isPending ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Regions Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Zone regions</CardTitle>
              <p className="text-sm text-gray-600 mt-1">
                List the regions you'd like to include in your shipping zone.<br />
                Customers will be matched against these regions.
              </p>
            </div>
            <Dialog open={isRegionDialogOpen} onOpenChange={setIsRegionDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Region
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
                <DialogHeader>
                  <DialogTitle>Select Regions</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto">
                  <RegionSelector
                    selectedRegions={regions.map(r => ({
                      id: r.id,
                      name: r.name,
                      zoneId: r.zoneId,
                      countryCode: r.countries?.[0],
                      countries: r.countries,
                      currency: r.currency,
                      isActive: r.isActive
                    }))}
                    onRegionsChange={(selectedRegions) => {
                      const shippingRegions = selectedRegions.map(r => ({
                        id: r.id,
                        name: r.name,
                        zoneId: r.zoneId,
                        countries: r.countries || [r.countryCode || 'Unknown'],
                        currency: r.currency || 'USD',
                        isActive: r.isActive ?? true,
                        createdAt: r.createdAt || new Date().toISOString()
                      }));
                      handleRegionsChange(shippingRegions);
                      setIsRegionDialogOpen(false);
                    }}
                    zoneId={zoneId || ""}
                    onClose={() => setIsRegionDialogOpen(false)}
                  />
                </div>
              </DialogContent>
            </Dialog>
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
                      const updatedRegions = regions.filter(r => r.id !== region.id);
                      handleRegionsChange(updatedRegions);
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
                      <Badge variant={method.isActive ? "default" : "secondary"}>
                        {method.isActive ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    {method.description && (
                      <p className="text-sm text-gray-600 mt-1">{method.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={method.isActive}
                      onCheckedChange={(isActive) => {
                        toggleMethod.mutate({
                          methodId: method.id,
                          isActive,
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