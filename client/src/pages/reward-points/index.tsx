import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { Coins, Settings, TrendingUp, Users } from "lucide-react";

const rewardPointsSettingsSchema = z.object({
  earnRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  earnRatePoints: z.number().int().min(1, "Must be at least 1 point"),
  redeemRatePoints: z.number().int().min(1, "Must be at least 1 point"),
  redeemRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  minimumRedemption: z.number().int().min(1, "Must be at least 1 point"),
  maximumRedemption: z.number().int().min(1, "Must be at least 1 point"),
  pointsExpiryDays: z.number().int().min(1, "Must be at least 1 day"),
  isActive: z.boolean(),
});

type RewardPointsSettings = z.infer<typeof rewardPointsSettingsSchema>;

export default function RewardPointsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("settings");

  // Fetch reward points settings
  const { data: settings, isLoading: settingsLoading } = useQuery({
    queryKey: ["/api/settings/reward-points"],
    enabled: activeTab === "settings",
  });

  // Fetch dashboard stats
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/dashboard/reward-points-stats"],
    enabled: activeTab === "overview",
  });

  const form = useForm<RewardPointsSettings>({
    resolver: zodResolver(rewardPointsSettingsSchema),
    defaultValues: {
      earnRateAmount: 1,
      earnRatePoints: 1,
      redeemRatePoints: 100,
      redeemRateAmount: 1,
      minimumRedemption: 100,
      maximumRedemption: 10000,
      pointsExpiryDays: 365,
      isActive: true,
    },
  });

  // Update form values when settings data loads
  if (settings && !form.formState.isDirty) {
    form.reset({
      earnRateAmount: parseFloat(settings.earnRateAmount || "1"),
      earnRatePoints: parseInt(settings.earnRatePoints || "1"),
      redeemRatePoints: parseInt(settings.redeemRatePoints || "100"),
      redeemRateAmount: parseFloat(settings.redeemRateAmount || "1"),
      minimumRedemption: parseInt(settings.minimumRedemption || "100"),
      maximumRedemption: parseInt(settings.maximumRedemption || "10000"),
      pointsExpiryDays: parseInt(settings.pointsExpiryDays || "365"),
      isActive: settings.isActive !== false,
    });
  }

  const updateSettingsMutation = useMutation({
    mutationFn: async (data: RewardPointsSettings) => {
      return apiRequest("/api/settings/reward-points", {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Settings Updated",
        description: "Reward points settings have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/settings/reward-points"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RewardPointsSettings) => {
    updateSettingsMutation.mutate(data);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center space-x-2">
        <Coins className="h-8 w-8 text-blue-600" />
        <h1 className="text-3xl font-bold">Reward Points Management</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Points Awarded</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? "Loading..." : (stats?.totalPointsAwarded || 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  All time points awarded to customers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Points Redeemed</CardTitle>
                <Coins className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? "Loading..." : (stats?.totalPointsRedeemed || 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  Total points used by customers
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Customers</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {statsLoading ? "Loading..." : (stats?.customersWithPoints || 0).toLocaleString()}
                </div>
                <p className="text-xs text-muted-foreground">
                  Customers with reward points
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Current Reward Points Configuration</CardTitle>
              <CardDescription>
                View the current reward points earning and redemption rates
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {settingsLoading ? (
                <p>Loading settings...</p>
              ) : settings ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-medium">Earning Rate</h4>
                    <p className="text-sm text-muted-foreground">
                      {settings.earnRatePoints} point(s) per HK${settings.earnRateAmount}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Redemption Rate</h4>
                    <p className="text-sm text-muted-foreground">
                      {settings.redeemRatePoints} points = HK${settings.redeemRateAmount}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Minimum Redemption</h4>
                    <p className="text-sm text-muted-foreground">
                      {settings.minimumRedemption} points
                    </p>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-medium">Points Expiry</h4>
                    <p className="text-sm text-muted-foreground">
                      {settings.pointsExpiryDays} days
                    </p>
                  </div>
                </div>
              ) : (
                <p>No settings configured</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="h-5 w-5" />
                <span>Reward Points Settings</span>
              </CardTitle>
              <CardDescription>
                Configure how customers earn and redeem reward points
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Earning Configuration</h3>
                      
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
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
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
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="pointsExpiryDays"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Points Expiry (Days)</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-lg font-medium">Redemption Configuration</h3>
                      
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
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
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
                                onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="minimumRedemption"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Minimum Redemption</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="maximumRedemption"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Maximum Redemption</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min="1"
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                        <div className="space-y-0.5">
                          <FormLabel className="text-base">
                            Enable Reward Points System
                          </FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Allow customers to earn and redeem reward points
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

                  <div className="pt-4">
                    <Button
                      type="submit"
                      disabled={updateSettingsMutation.isPending}
                      className="w-full md:w-auto"
                    >
                      {updateSettingsMutation.isPending ? "Saving..." : "Save Settings"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configuration Preview</CardTitle>
              <CardDescription>
                Preview how the current settings will work for customers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-muted p-4 space-y-2">
                <h4 className="font-medium">Example: Customer spends HK$100</h4>
                <p className="text-sm text-muted-foreground">
                  • Points earned: {Math.floor((100 / (form.watch("earnRateAmount") || 1)) * (form.watch("earnRatePoints") || 1))} points
                </p>
                <p className="text-sm text-muted-foreground">
                  • Points needed for HK$1 discount: {form.watch("redeemRatePoints") || 100} points
                </p>
                <p className="text-sm text-muted-foreground">
                  • Minimum redemption: {form.watch("minimumRedemption") || 100} points (HK${((form.watch("minimumRedemption") || 100) * (form.watch("redeemRateAmount") || 1) / (form.watch("redeemRatePoints") || 100)).toFixed(2)})
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}