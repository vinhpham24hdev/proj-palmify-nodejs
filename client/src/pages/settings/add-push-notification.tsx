import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Calendar } from "lucide-react";

// Push notification schema
const pushNotificationSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  content: z.string().min(1, "Content is required"),
  type: z.string().min(1, "Type is required"),
  audience: z.string().min(1, "Audience is required"),
  startDateTime: z.string().optional(),
});

type PushNotificationFormValues = z.infer<typeof pushNotificationSchema>;

export default function AddPushNotification() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const form = useForm<PushNotificationFormValues>({
    resolver: zodResolver(pushNotificationSchema),
    defaultValues: {
      title: "",
      description: "",
      content: "",
      type: "",
      audience: "",
      startDateTime: "",
    },
  });

  // Create push notification mutation
  const createNotificationMutation = useMutation({
    mutationFn: async (data: PushNotificationFormValues) => {
      return await apiRequest('/api/push-notifications', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Push notification created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/push-notifications'] });
      setLocation('/admin/settings/push-notifications');
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create push notification.",
        variant: "destructive",
      });
    },
  });

  const handleCancel = () => {
    setLocation('/admin/settings/push-notifications');
  };

  const handleSaveDraft = () => {
    const formData = form.getValues();
    createNotificationMutation.mutate({ ...formData, type: "draft" });
  };

  const handleSend = () => {
    const formData = form.getValues();
    createNotificationMutation.mutate({ ...formData, type: "sent" });
  };

  return (
    <div className="p-6 max-w-4xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold mb-2">Add Push Notification</h1>
        <div className="flex items-center text-sm text-muted-foreground">
          <span>Push Notification</span>
          <span className="mx-2">•</span>
          <span className="text-gray-400">Add Push Notification</span>
        </div>
      </div>

      <Form {...form}>
        <form className="space-y-8">
          {/* Details Section */}
          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
              <p className="text-sm text-muted-foreground">Title, short description, image...</p>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input placeholder="Title" {...field} />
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
                    <FormControl>
                      <Input placeholder="Description" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="content"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="content" 
                        rows={6}
                        className="resize-none"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="announcement">Announcement</SelectItem>
                        <SelectItem value="promotion">Promotion</SelectItem>
                        <SelectItem value="update">Update</SelectItem>
                        <SelectItem value="reminder">Reminder</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Audience Section */}
          <Card>
            <CardHeader>
              <CardTitle>Audience</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="audience"
                render={({ field }) => (
                  <FormItem>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Audience" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all_customers">All Customers</SelectItem>
                        <SelectItem value="premium_customers">Premium Customers</SelectItem>
                        <SelectItem value="new_customers">New Customers</SelectItem>
                        <SelectItem value="inactive_customers">Inactive Customers</SelectItem>
                        <SelectItem value="specific_segment">Specific Segment</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Schedule Section */}
          <Card>
            <CardHeader>
              <CardTitle>Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="startDateTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date & Time</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input 
                          type="datetime-local" 
                          placeholder="YYYY/MM/DD hh:mm"
                          {...field} 
                        />
                      </FormControl>
                      <Calendar className="absolute right-3 top-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6">
            <Button 
              type="button" 
              variant="outline" 
              onClick={handleCancel}
              disabled={createNotificationMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="outline" 
              className="bg-slate-800 hover:bg-slate-700 text-white border-slate-800"
              onClick={handleSaveDraft}
              disabled={createNotificationMutation.isPending}
            >
              {createNotificationMutation.isPending ? "Saving..." : "Save draft"}
            </Button>
            <Button 
              type="button" 
              className="bg-slate-800 hover:bg-slate-700 text-white"
              onClick={handleSend}
              disabled={createNotificationMutation.isPending}
            >
              {createNotificationMutation.isPending ? "Sending..." : "Send"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}