import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight, Bell, User, Users, Package, Code } from "lucide-react";

// Notification settings schema
const notificationSchema = z.object({
  senderEmail: z.string().email("Invalid email address"),
  customerNotifications: z.boolean().default(true),
  staffNotifications: z.boolean().default(true),
  fulfillmentNotifications: z.boolean().default(true),
  webhooksEnabled: z.boolean().default(false),
  webhookUrl: z.string().url().optional(),
});

type NotificationFormValues = z.infer<typeof notificationSchema>;

export default function Notifications() {
  const { toast } = useToast();
  const [isVerifying, setIsVerifying] = useState(false);

  // Fetch current notification settings
  const { data: notificationSettings, isLoading } = useQuery({
    queryKey: ['/api/settings/notifications'],
  });

  // Type the notification settings data
  const typedSettings = notificationSettings as {
    senderEmail: string;
    emailVerified: boolean;
    customerNotifications: boolean;
    staffNotifications: boolean;
    fulfillmentNotifications: boolean;
    webhooksEnabled: boolean;
    webhookUrl: string;
  } | undefined;

  const form = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationSchema),
    defaultValues: typedSettings || {
      senderEmail: "",
      customerNotifications: true,
      staffNotifications: true,
      fulfillmentNotifications: true,
      webhooksEnabled: false,
      webhookUrl: "",
    },
  });

  // Update notification settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (data: NotificationFormValues) => {
      return await apiRequest('/api/settings/notifications', 'PUT', data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Notification settings updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/settings/notifications'] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update notification settings.",
        variant: "destructive",
      });
    },
  });

  // Resend verification email mutation
  const resendVerificationMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest('/api/settings/notifications/verify', 'POST', {
        email: form.getValues('senderEmail'),
      });
    },
    onSuccess: () => {
      toast({
        title: "Verification sent",
        description: "Check your email for verification instructions.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to send verification email.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: NotificationFormValues) => {
    updateSettingsMutation.mutate(data);
  };

  const handleResendVerification = () => {
    setIsVerifying(true);
    resendVerificationMutation.mutate();
    setTimeout(() => setIsVerifying(false), 2000);
  };

  const senderEmail = form.watch('senderEmail');
  const isEmailVerified = typedSettings?.emailVerified || false;

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Bell className="h-5 w-5" />
          <h1 className="text-2xl font-semibold">Notifications</h1>
        </div>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Sender Email Section */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div>
                <Label className="text-base font-medium">Sender email</Label>
                <p className="text-sm text-muted-foreground mt-1">
                  The email your store uses to send emails to your customers
                </p>
              </div>

              <div className="flex gap-2">
                <div className="flex-1">
                  <Input
                    {...form.register('senderEmail')}
                    placeholder="store@example.com"
                    className="text-base"
                  />
                  {form.formState.errors.senderEmail && (
                    <p className="text-sm text-red-600 mt-1">
                      {form.formState.errors.senderEmail.message}
                    </p>
                  )}
                </div>
                <Badge variant={isEmailVerified ? "default" : "secondary"} className="px-3 py-2">
                  {isEmailVerified ? "Verified" : "Unverified"}
                </Badge>
              </div>

              <div className="text-sm text-muted-foreground">
                Confirm you have access to this email.{" "}
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={isVerifying || !senderEmail}
                  className="text-primary underline hover:no-underline disabled:opacity-50"
                >
                  Resend verification
                </button>
              </div>

              <div className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-md">
                Recipients will see your email as{" "}
                <span className="font-medium">
                  {senderEmail || "store+67853385922@shopifyemail.com"}
                </span>
                . For better brand recognition, use an email with a custom domain.
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Notification Categories */}
        <div className="space-y-4">
          {/* Customer notifications */}
          <Card className="group hover:shadow-sm transition-shadow cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <User className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-medium">Customer notifications</h3>
                    <p className="text-sm text-muted-foreground">
                      Notify customers about order and account events
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
            </CardContent>
          </Card>

          {/* Staff notifications */}
          <Card className="group hover:shadow-sm transition-shadow cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-medium">Staff notifications</h3>
                    <p className="text-sm text-muted-foreground">
                      Notify staff members about new order events
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
            </CardContent>
          </Card>

          {/* Fulfillment request notification */}
          <Card className="group hover:shadow-sm transition-shadow cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Package className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-medium">Fulfillment request notification</h3>
                    <p className="text-sm text-muted-foreground">
                      Notify your fulfillment service provider when you mark an order as fulfilled
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
            </CardContent>
          </Card>

          {/* Webhooks */}
          <Card className="group hover:shadow-sm transition-shadow cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Code className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <h3 className="font-medium">Webhooks</h3>
                    <p className="text-sm text-muted-foreground">
                      Send XML or JSON notifications about store events to a URL
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-foreground transition-colors" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4">
          <Button 
            type="submit" 
            disabled={updateSettingsMutation.isPending}
            className="px-6"
          >
            {updateSettingsMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      </form>
    </div>
  );
}