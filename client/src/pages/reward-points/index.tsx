import React, { useState, useEffect } from "react";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Gift, Settings, TrendingUp, Calculator, Clock } from "lucide-react";

const rewardPointsSettingsSchema = z.object({
  earnRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  earnRatePoints: z.number().int().min(1, "Must be at least 1"),
  redeemRatePoints: z.number().int().min(1, "Must be at least 1"),
  redeemRateAmount: z.number().min(0.01, "Must be at least 0.01"),
  minimumRedemption: z.number().int().min(1, "Must be at least 1"),
  maximumRedemption: z.number().int().min(1, "Must be at least 1").optional(),
  expiryType: z.enum(["never", "days", "date"]).default("never"),
  pointsExpiryDays: z.number().int().min(1, "Must be at least 1 day").optional(),
  pointsExpiryDate: z.date().optional(),
  isActive: z.boolean(),
  description: z.string().optional(),
}).refine((data) => {
  if (data.expiryType === "days" && !data.pointsExpiryDays) {
    return false;
  }
  if (data.expiryType === "date" && !data.pointsExpiryDate) {
    return false;
  }
  return true;
}, {
  message: "Please provide expiry days or date based on selected expiry type",
  path: ["pointsExpiryDays", "pointsExpiryDate"]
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
  expiryType: "never" | "days" | "date";
  pointsExpiryDays: number | null;
  pointsExpiryDate: string | null;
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
      expiryType: "never",
      pointsExpiryDays: undefined,
      pointsExpiryDate: undefined,
      isActive: true,
      description: "",
    },
  });

  // Reset form when settings are loaded
  useEffect(() => {
    if (currentSettings) {
      form.reset({
        earnRateAmount: currentSettings.earnRateAmount,
        earnRatePoints: currentSettings.earnRatePoints,
        redeemRatePoints: currentSettings.redeemRatePoints,
        redeemRateAmount: currentSettings.redeemRateAmount,
        minimumRedemption: currentSettings.minimumRedemption,
        maximumRedemption: currentSettings.maximumRedemption || undefined,
        expiryType: currentSettings.expiryType,
        pointsExpiryDays: currentSettings.pointsExpiryDays || undefined,
        pointsExpiryDate: currentSettings.pointsExpiryDate ? new Date(currentSettings.pointsExpiryDate) : undefined,
        isActive: currentSettings.isActive,
        description: currentSettings.description || "",
      });
    }
  }, [currentSettings, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: RewardPointsSettingsForm) => {
      if (currentSettings) {
        return apiRequest(`/api/reward-points-settings/${currentSettings.id}`, "PUT", data);
      } else {
        return apiRequest("/api/reward-points-settings", "POST", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reward-points-settings"] });
      toast({
        title: "Success",
        description: "Reward points settings saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save settings",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RewardPointsSettingsForm) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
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
    <div className="p-6 space-y-6">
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
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : "")}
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
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : "")}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Example: {examples.earnExample}
                  </p>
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
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : "")}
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
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : "")}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Example: {examples.redeemExample}
                  </p>
                </div>

                <Separator />

                {/* Redemption Limits */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Redemption Limits</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="minimumRedemption"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Minimum Points</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : "")}
                            />
                          </FormControl>
                          <FormDescription>
                            Minimum points required to redeem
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
                          <FormLabel>Maximum Points (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                              placeholder="No limit"
                            />
                          </FormControl>
                          <FormDescription>
                            Maximum points per order (leave empty for no limit)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <Separator />

                {/* Points Expiry Section */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-orange-600" />
                    <h3 className="font-semibold">Points Expiry</h3>
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="expiryType"
                    render={({ field }) => (
                      <FormItem className="space-y-3">
                        <FormLabel>Expiry Type</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex flex-col space-y-2"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="never" id="never" />
                              <Label htmlFor="never">Never expire</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="days" id="days" />
                              <Label htmlFor="days">Expire after number of days</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="date" id="date" />
                              <Label htmlFor="date">Expire on specific date</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Conditional Days Input */}
                  {form.watch("expiryType") === "days" && (
                    <FormField
                      control={form.control}
                      name="pointsExpiryDays"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expiry Days</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              value={field.value || ""}
                              onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : "")}
                              placeholder="Enter number of days"
                            />
                          </FormControl>
                          <FormDescription>
                            Points will expire after this many days
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}

                  {/* Conditional Date Picker */}
                  {form.watch("expiryType") === "date" && (
                    <FormField
                      control={form.control}
                      name="pointsExpiryDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Expiry Date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  variant={"outline"}
                                  className={cn(
                                    "w-[240px] pl-3 text-left font-normal",
                                    !field.value && "text-muted-foreground"
                                  )}
                                >
                                  {field.value ? (
                                    format(field.value, "PPP")
                                  ) : (
                                    <span>Pick a date</span>
                                  )}
                                  <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                disabled={(date) =>
                                  date < new Date() || date < new Date("1900-01-01")
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormDescription>
                            All points will expire on this date
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )}
                </div>

                <Separator />

                {/* Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Describe your reward points program..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Active Status */}
                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Active Status</FormLabel>
                        <FormDescription>
                          Enable or disable the reward points program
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

                <Button 
                  type="submit" 
                  className="w-full"
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? "Saving..." : "Save Settings"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Current Settings Display */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gift className="h-5 w-5" />
              Current Settings
            </CardTitle>
            <CardDescription>
              Overview of your active reward points configuration
            </CardDescription>
          </CardHeader>
          <CardContent>
            {currentSettings ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Status</span>
                    <Badge variant={currentSettings.isActive ? "default" : "secondary"}>
                      {currentSettings.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <h4 className="font-medium">Earning Rate</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Spend HK${currentSettings.earnRateAmount} = {currentSettings.earnRatePoints} point{currentSettings.earnRatePoints === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Redemption Rate</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {currentSettings.redeemRatePoints} points = HK${currentSettings.redeemRateAmount} discount
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Redemption Limits</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Min: {currentSettings.minimumRedemption} points
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Max: {currentSettings.maximumRedemption ? `${currentSettings.maximumRedemption} points` : 'No limit'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-medium">Points Expiry</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {currentSettings.expiryType === "never" && "Points never expire"}
                      {currentSettings.expiryType === "days" && `Points expire after ${currentSettings.pointsExpiryDays} days`}
                      {currentSettings.expiryType === "date" && `Points expire on ${currentSettings.pointsExpiryDate ? format(new Date(currentSettings.pointsExpiryDate), "PPP") : "No date set"}`}
                    </p>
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