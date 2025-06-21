import { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface MembershipSettingsDialogProps {
  onClose: () => void;
}

export function MembershipSettingsDialog({ onClose }: MembershipSettingsDialogProps) {
  const [resetType, setResetType] = useState<string>("annual");
  const [resetDate, setResetDate] = useState<string>("");
  const [resetDay, setResetDay] = useState<string>("1");
  const [resetMonth, setResetMonth] = useState<string>("1");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get current settings
  const { data: settings, isLoading } = useQuery({
    queryKey: ["/api/membership-settings"],
  });

  // Initialize form values when settings are loaded
  useEffect(() => {
    if (settings) {
      setResetType(settings.resetType || "annual");
      setResetDate(settings.resetDate || "");
      setResetDay(settings.resetDay?.toString() || "1");
      setResetMonth(settings.resetMonth?.toString() || "1");
    }
  }, [settings]);

  // Update settings mutation
  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/membership-settings", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/membership-settings"] });
      toast({
        title: "Success",
        description: "Membership settings updated successfully",
      });
      onClose();
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Reset membership levels mutation
  const resetMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/membership-levels/reset");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/membership-levels"] });
      toast({
        title: "Success",
        description: "All customer membership levels have been recalculated",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSave = async () => {
    const settingsData = {
      resetType,
      resetDate: resetType === "custom" ? resetDate : null,
      resetDay: resetType === "monthly" ? parseInt(resetDay) : resetType === "annual" ? parseInt(resetDay) : null,
      resetMonth: resetType === "annual" ? parseInt(resetMonth) : null,
    };

    updateMutation.mutate(settingsData);
  };

  const handleResetMemberships = async () => {
    if (confirm("Are you sure you want to recalculate all customer membership levels? This action cannot be undone.")) {
      resetMutation.mutate();
    }
  };

  const formatNextResetDate = () => {
    const now = new Date();
    let nextReset: Date;

    switch (resetType) {
      case "monthly":
        nextReset = new Date(now.getFullYear(), now.getMonth(), parseInt(resetDay));
        if (nextReset <= now) {
          nextReset = new Date(now.getFullYear(), now.getMonth() + 1, parseInt(resetDay));
        }
        break;
      case "annual":
        nextReset = new Date(now.getFullYear(), parseInt(resetMonth) - 1, parseInt(resetDay));
        if (nextReset <= now) {
          nextReset = new Date(now.getFullYear() + 1, parseInt(resetMonth) - 1, parseInt(resetDay));
        }
        break;
      case "custom":
        nextReset = new Date(resetDate);
        break;
      default:
        return "Never";
    }

    return nextReset.toLocaleDateString();
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5" />
            Membership Level Settings
          </DialogTitle>
          <DialogDescription>
            Configure when membership levels should be recalculated based on customer spending
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Reset Schedule Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Reset Schedule</CardTitle>
              <CardDescription>
                Choose when customer membership levels should be automatically recalculated
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="resetType">Reset Frequency</Label>
                <Select value={resetType} onValueChange={setResetType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select reset frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="never">Never (Manual only)</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                    <SelectItem value="custom">Custom Date</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {resetType === "monthly" && (
                <div className="space-y-2">
                  <Label htmlFor="resetDay">Reset Day of Month</Label>
                  <Select value={resetDay} onValueChange={setResetDay}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select day" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                        <SelectItem key={day} value={day.toString()}>
                          {day}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {resetType === "annual" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="resetMonth">Reset Month</Label>
                      <Select value={resetMonth} onValueChange={setResetMonth}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select month" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">January</SelectItem>
                          <SelectItem value="2">February</SelectItem>
                          <SelectItem value="3">March</SelectItem>
                          <SelectItem value="4">April</SelectItem>
                          <SelectItem value="5">May</SelectItem>
                          <SelectItem value="6">June</SelectItem>
                          <SelectItem value="7">July</SelectItem>
                          <SelectItem value="8">August</SelectItem>
                          <SelectItem value="9">September</SelectItem>
                          <SelectItem value="10">October</SelectItem>
                          <SelectItem value="11">November</SelectItem>
                          <SelectItem value="12">December</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="resetDay">Reset Day</Label>
                      <Select value={resetDay} onValueChange={setResetDay}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select day" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                            <SelectItem key={day} value={day.toString()}>
                              {day}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              )}

              {resetType === "custom" && (
                <div className="space-y-2">
                  <Label>Reset Date</Label>
                  <DatePicker
                    date={resetDate ? new Date(resetDate) : undefined}
                    onDateChange={(date) => setResetDate(date ? date.toISOString().split('T')[0] : '')}
                    placeholder="Select reset date"
                  />
                </div>
              )}

              {resetType !== "never" && (
                <div className="p-3 bg-muted rounded-md">
                  <p className="text-sm text-muted-foreground">
                    Next automatic reset: <span className="font-medium">{formatNextResetDate()}</span>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Separator />

          {/* Manual Reset */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Manual Reset</CardTitle>
              <CardDescription>
                Immediately recalculate all customer membership levels based on their current spending
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={handleResetMemberships}
                disabled={resetMutation.isPending}
                className="w-full"
              >
                {resetMutation.isPending ? "Recalculating..." : "Recalculate All Membership Levels"}
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                This will update all customer membership levels based on their total spending amount. 
                The process may take a few moments for large customer databases.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-2 pt-4">
          <Button variant="outline" onClick={onClose}>
            <X className="mr-2 h-4 w-4" />
            Cancel
          </Button>
          <Button 
            onClick={handleSave} 
            disabled={updateMutation.isPending}
          >
            <Save className="mr-2 h-4 w-4" />
            {updateMutation.isPending ? "Saving..." : "Save Settings"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}