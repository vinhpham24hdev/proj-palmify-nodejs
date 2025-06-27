import React, { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Gift, Settings, TrendingUp, Calculator } from "lucide-react";

const rewardPointsSettingsSchema = z.object({
  earnRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  earnRatePoints: z.number().int().min(1, "Must be at least 1"),
  redeemRatePoints: z.number().int().min(1, "Must be at least 1"),
  redeemRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  minimumRedemption: z.number().int().min(1, "Must be at least 1"),
  maximumRedemption: z.number().int().min(1, "Must be at least 1").optional(),
  pointsExpiry: z.number().int().min(1, "Must be at least 1 day").optional(),
  isActive: z.boolean(),
  description: z.string().optional(),
});

type RewardPointsSettingsForm = z.infer<typeof rewardPointsSettingsSchema>;

interface RewardPointsSettings {
  id: number;
  earnRateAmount: number;
  earnRatePoints: number;
  redeemRatePoints: number;
  redeemRateAmount: number;
  minimumRedemption: number;
  maximumRedemption: number | null;
  pointsExpiry: number | null;
  isActive: boolean;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function RewardPointsSettings() {
  const { toast } = useToast();
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: settings = [], isLoading } = useQuery<RewardPointsSettings[]>({
    queryKey: ["/api/reward-points-settings"],
  });

  const currentSettings = settings[0]; // Assuming we only have one active settings

  const form = useForm<RewardPointsSettingsForm>({
    resolver: zodResolver(rewardPointsSettingsSchema),
    defaultValues: {
      earnRateAmount: 1.0,
      earnRatePoints: 1,
      redeemRatePoints: 100,
      redeemRateAmount: 1.0,
      minimumRedemption: 100,
      maximumRedemption: undefined,
      pointsExpiry: undefined,
      isActive: true,
      description: "",
    },
  });

  // Update form values when currentSettings changes
  React.useEffect(() => {
    if (currentSettings) {
      form.reset({
        earnRateAmount: currentSettings.earnRateAmount,
        earnRatePoints: currentSettings.earnRatePoints,
        redeemRatePoints: currentSettings.redeemRatePoints,
        redeemRateAmount: currentSettings.redeemRateAmount,
        minimumRedemption: currentSettings.minimumRedemption,
        maximumRedemption: currentSettings.maximumRedemption || undefined,
        pointsExpiry: currentSettings.pointsExpiry || undefined,
        isActive: currentSettings.isActive,
        description: currentSettings.description || "",
      });
    }
  }, [currentSettings, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: RewardPointsSettingsForm) => {
      if (currentSettings) {
        return apiRequest(`/api/reward-points-settings/${currentSettings.id}`, {
          method: "PATCH",
          body: JSON.stringify(data),
        });
      } else {
        return apiRequest("/api/reward-points-settings", {
          method: "POST",
          body: JSON.stringify(data),
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-points-settings"] });
      setEditingId(null);
      toast({
        title: "Success",
        description: "Reward points settings updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update reward points settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RewardPointsSettingsForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const calculateExample = () => {
    const earnRate = form.watch("earnRateAmount");
    const earnPoints = form.watch("earnRatePoints");
    const redeemPoints = form.watch("redeemRatePoints");
    const redeemAmount = form.watch("redeemRateAmount");

    return {
      earnExample: `Spend HK$${earnRate} = ${earnPoints} point${earnPoints === 1 ? '' : 's'}`,
      redeemExample: `${redeemPoints} points = HK$${redeemAmount} discount`,
    };
  };

  const examples = calculateExample();

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-2">
        <Gift className="h-6 w-6 text-blue-600" />
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Reward Points Settings</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Settings Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Points Configuration
            </CardTitle>
            <CardDescription>
              Configure how customers earn and redeem reward points
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                {/* Earning Points Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-green-600" />
                    <h3 className="font-semibold">Earning Points</h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="earnRateAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Amount Spent (HK$)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0.01"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="earnRatePoints"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Points Earned</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <p className="text-sm text-green-700 dark:text-green-300">
                      <strong>Example:</strong> {examples.earnExample}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Redeeming Points Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Calculator className="h-4 w-4 text-blue-600" />
                    <h3 className="font-semibold">Redeeming Points</h3>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="redeemRatePoints"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Points Required</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="redeemRateAmount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Discount Value (HK$)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              step="0.01"
                              min="0.01"
                              {...field}
                              onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      <strong>Example:</strong> {examples.redeemExample}
                    </p>
                  </div>
                </div>

                <Separator />

                {/* Redemption Limits */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Redemption Limits</h3>
                  
                  <FormField
                    control={form.control}
                    name="minimumRedemption"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Points to Redeem</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          />
                        </FormControl>
                        <FormDescription>
                          Minimum number of points required before customers can redeem
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="maximumRedemption"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Maximum Points per Order (Optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="No limit"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormDescription>
                          Maximum points that can be redeemed in a single order
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="pointsExpiry"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Points Expiry (Days, Optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            placeholder="Never expire"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                          />
                        </FormControl>
                        <FormDescription>
                          Number of days after which points expire
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Separator />

                {/* Status and Description */}
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">Active</FormLabel>
                          <FormDescription>
                            Enable or disable the reward points system
                          </FormDescription>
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

                  <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Enter a description for the reward points program..."
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Internal description for the reward points settings
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" disabled={updateMutation.isPending} className="w-full">
                  {updateMutation.isPending ? "Saving..." : "Save Settings"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Current Settings Display */}
        <Card>
          <CardHeader>
            <CardTitle>Current Settings</CardTitle>
            <CardDescription>
              Overview of your reward points configuration
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentSettings ? (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Status</span>
                  <Badge variant={currentSettings.isActive ? "default" : "secondary"}>
                    {currentSettings.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>

                <Separator />

                <div className="space-y-3">
                  <h4 className="font-medium text-green-700 dark:text-green-400">Earning Rate</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Spend HK${currentSettings.earnRateAmount} → {currentSettings.earnRatePoints} point
                    {currentSettings.earnRatePoints === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium text-blue-700 dark:text-blue-400">Redemption Rate</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {currentSettings.redeemRatePoints} points → HK${currentSettings.redeemRateAmount} discount
                  </p>
                </div>

                <div className="space-y-3">
                  <h4 className="font-medium">Limits</h4>
                  <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                    <p>Minimum redemption: {currentSettings.minimumRedemption} points</p>
                    <p>
                      Maximum per order: {
                        currentSettings.maximumRedemption 
                          ? `${currentSettings.maximumRedemption} points` 
                          : "No limit"
                      }
                    </p>
                    <p>
                      Points expiry: {
                        currentSettings.pointsExpiry 
                          ? `${currentSettings.pointsExpiry} days` 
                          : "Never"
                      }
                    </p>
                  </div>
                </div>

                {currentSettings.description && (
                  <div className="space-y-3">
                    <h4 className="font-medium">Description</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {currentSettings.description}
                    </p>
                  </div>
                )}

                <Separator />

                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Last updated: {new Date(currentSettings.updatedAt).toLocaleDateString()}
                </div>
              </>
            ) : (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Gift className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No reward points settings configured</p>
                <p className="text-sm">Configure your first reward points program</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}