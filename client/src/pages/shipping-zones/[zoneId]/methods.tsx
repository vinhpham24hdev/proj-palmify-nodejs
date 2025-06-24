import { useState } from "react";
import { Link, useParams } from "wouter";
import { ArrowLeft, Plus, Search, Truck, DollarSign, Calendar, Trash2 } from "lucide-react";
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

import type { ShippingZone, ShippingMethod } from "@shared/schema";

const methodSchema = z.object({
  name: z.string().min(1, "Method name is required"),
  description: z.string().optional(),
  price: z.string().transform(val => parseFloat(val) || 0),
  estimatedDeliveryDays: z.string().transform(val => parseInt(val) || 1),
  freeShippingThreshold: z.string().transform(val => parseFloat(val) || 0).optional(),
  isActive: z.boolean().default(true),
});

type MethodForm = z.infer<typeof methodSchema>;

export default function ZoneMethods() {
  const { zoneId } = useParams();
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<MethodForm>({
    resolver: zodResolver(methodSchema),
    defaultValues: {
      name: "",
      description: "",
      price: "0",
      estimatedDeliveryDays: "1",
      freeShippingThreshold: "0",
      isActive: true,
    },
  });

  const { data: zone } = useQuery<ShippingZone>({
    queryKey: [`/api/shipping-zones/${zoneId}`],
  });

  const { data: methods = [], isLoading } = useQuery<ShippingMethod[]>({
    queryKey: [`/api/shipping-zones/${zoneId}/methods`],
  });

  const createMutation = useMutation({
    mutationFn: async (data: MethodForm) => {
      return apiRequest("POST", `/api/shipping-zones/${zoneId}/methods`, {
        ...data,
        zoneId: parseInt(zoneId!),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Shipping method created",
        description: "New shipping method has been added to the zone",
      });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create shipping method",
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number, data: Partial<MethodForm> }) => {
      return apiRequest("PATCH", `/api/shipping-methods/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Method updated",
        description: "Shipping method has been updated successfully",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (methodId: number) => {
      return apiRequest("DELETE", `/api/shipping-methods/${methodId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/shipping-zones/${zoneId}/methods`] });
      toast({
        title: "Method deleted",
        description: "Shipping method has been removed from the zone",
      });
    },
  });

  const filteredMethods = methods.filter(method => 
    method.name.toLowerCase().includes(search.toLowerCase()) ||
    (method.description && method.description.toLowerCase().includes(search.toLowerCase()))
  );

  const onSubmit = (data: MethodForm) => {
    createMutation.mutate(data);
  };

  const toggleMethodStatus = (id: number, isActive: boolean) => {
    updateMutation.mutate({ id, data: { isActive } });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8">Loading shipping methods...</div>;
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
          <h1 className="text-2xl font-bold">{zone?.name} - Shipping Methods</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Configure shipping methods for this zone
          </p>
        </div>
      </div>

      <div className="flex justify-between items-center mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search methods..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8"
          />
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Add Method
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Shipping Method</DialogTitle>
              <DialogDescription>
                Create a new shipping method for the {zone?.name} zone
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Method Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Standard Shipping, Express" {...field} />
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
                          placeholder="Optional description for this shipping method"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="price"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Price</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            placeholder="0.00"
                            {...field} 
                          />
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
                        <FormLabel>Delivery Days</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            min="1" 
                            placeholder="1"
                            {...field} 
                          />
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
                      <FormLabel>Free Shipping Threshold (Optional)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01" 
                          placeholder="0.00"
                          {...field} 
                        />
                      </FormControl>
                      <div className="text-sm text-muted-foreground">
                        Set 0 to disable free shipping threshold
                      </div>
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

                <div className="flex justify-end gap-3">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create Method"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {filteredMethods.map((method) => (
          <div
            key={method.id}
            className="border rounded-lg p-6"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <Truck className="h-5 w-5 text-orange-500" />
                <div>
                  <h3 className="font-semibold">{method.name}</h3>
                  {method.description && (
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {method.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={method.isActive}
                  onCheckedChange={(checked) => toggleMethodStatus(method.id, checked)}
                  disabled={updateMutation.isPending}
                />
                <Badge variant={method.isActive ? "default" : "secondary"}>
                  {method.isActive ? "Active" : "Inactive"}
                </Badge>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => deleteMutation.mutate(method.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <DollarSign className="h-4 w-4 text-green-500" />
                <span className="font-medium">${method.price}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-500" />
                <span>{method.estimatedDeliveryDays} day(s)</span>
              </div>
              {method.freeShippingThreshold && method.freeShippingThreshold > 0 && (
                <div className="text-xs text-green-600">
                  Free over ${method.freeShippingThreshold}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredMethods.length === 0 && (
        <div className="text-center py-12">
          <Truck className="mx-auto h-12 w-12 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No shipping methods found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {search ? "No methods match your search criteria." : "Add shipping methods to enable shipping for this zone."}
          </p>
          {!search && (
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Add Method
            </Button>
          )}
        </div>
      )}
    </div>
  );
}