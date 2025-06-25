import { useParams } from "wouter";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { ArrowLeft, Plus, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { ShippingZone, ShippingRegion, ShippingMethod } from "@shared/schema";

export default function EditShippingZone() {
  const { zoneId } = useParams<{ zoneId: string }>();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset } = useForm();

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

  // Update zone mutation
  const updateZone = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest(`/api/shipping-zones/${zoneId}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Zone updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}`] });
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
      return apiRequest(`/api/shipping-zones/${zoneId}/methods/${methodId}`, {
        method: "PUT",
        body: JSON.stringify({ enabled }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
    },
  });

  const onSubmit = (data: any) => {
    updateZone.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!zone) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-4">Zone not found</h2>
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
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Edit Shipping Zone</h1>
          <p className="text-gray-600">Configure zone settings and methods</p>
        </div>
      </div>

      {/* Zone Details */}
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
                defaultValue={zone.name}
                {...register("name", { required: true })}
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                defaultValue={zone.description || ""}
                {...register("description")}
              />
            </div>
            <Button type="submit" disabled={updateZone.isPending}>
              {updateZone.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Regions */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Regions</CardTitle>
              <p className="text-sm text-gray-600">Countries and regions for this zone</p>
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
                <Badge key={region.id} variant="secondary">
                  {region.name}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No regions configured</p>
          )}
        </CardContent>
      </Card>

      {/* Shipping Methods */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Shipping Methods</CardTitle>
              <p className="text-sm text-gray-600">Available shipping options</p>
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
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{method.name}</h4>
                      <Badge variant={method.enabled ? "default" : "secondary"}>
                        {method.enabled ? "Enabled" : "Disabled"}
                      </Badge>
                    </div>
                    {method.description && (
                      <p className="text-sm text-gray-600">{method.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={method.enabled}
                      onCheckedChange={(enabled) => {
                        toggleMethod.mutate({ methodId: method.id, enabled });
                      }}
                    />
                    <Button variant="ghost" size="sm">
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="sm" className="text-red-600">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-4">No shipping methods configured</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}