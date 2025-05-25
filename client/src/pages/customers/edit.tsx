import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Customer, insertCustomerSchema } from "@shared/schema";
import { ArrowLeft, Save } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiRequest } from "@/lib/queryClient";

// Extend customer schema for form validation
const formSchema = insertCustomerSchema.extend({
  address: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  state: z.string().nullable().optional(),
  country: z.string().nullable().optional(),
  zipCode: z.string().nullable().optional(),
  emailSubscribed: z.boolean().default(false),
  smsSubscribed: z.boolean().default(false),
  notes: z.string().nullable().optional(),
  tags: z.string().nullable().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export default function EditCustomer() {
  const [location, setLocation] = useLocation();
  const { id } = useParams<{ id: string }>();
  const customerId = parseInt(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Get customer data
  const { data: customer, isLoading } = useQuery<Customer>({
    queryKey: ["/api/customers", customerId],
  });

  // Create form with customer data
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      address: "",
      phone: "",
      city: "",
      state: "",
      country: "",
      zipCode: "",
      emailSubscribed: false,
      smsSubscribed: false,
      notes: "",
      tags: "",
    },
  });

  // Update form values when customer data is loaded
  useEffect(() => {
    if (customer) {
      // Get marketing preferences from a pseudo-random value based on customerId
      const seed = customer.id;
      const random = (min: number, max: number) => {
        const x = Math.sin(seed) * 10000;
        const rand = x - Math.floor(x);
        return Math.floor(rand * (max - min + 1)) + min;
      };
      
      const emailSubscribed = random(0, 100) > 30;
      const smsSubscribed = random(0, 100) > 70;
      
      form.reset({
        name: customer.name,
        email: customer.email,
        address: customer.address || "",
        phone: customer.phone || "",
        city: customer.city || "",
        state: customer.state || "",
        country: customer.country || "",
        zipCode: customer.zipCode || "",
        emailSubscribed,
        smsSubscribed,
        notes: "", // We'd load this from a real API
        tags: "", // We'd load this from a real API
      });
    }
  }, [customer, form]);

  // Update customer mutation
  const updateCustomer = useMutation({
    mutationFn: async (data: FormValues) => {
      // Filter out marketing preferences and other UI-only fields before sending to API
      const { emailSubscribed, smsSubscribed, notes, tags, ...customerData } = data;
      
      const response = await fetch(`/api/customers/${customerId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(customerData),
      });
      
      if (!response.ok) {
        throw new Error("Failed to update customer");
      }
      
      return await response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Customer information has been updated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/customers", customerId] });
      setLocation(`/customers/${customerId}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update customer information",
        variant: "destructive",
      });
      console.error("Error updating customer:", error);
    },
  });

  const onSubmit = async (data: FormValues) => {
    updateCustomer.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center mb-6">
          <Button variant="ghost" onClick={() => setLocation("/customers")} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-gray-500 dark:text-gray-400">Customer not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Button variant="ghost" onClick={() => setLocation(`/customers/${customerId}`)} className="mr-2">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <h1 className="text-xl font-semibold">Edit {customer.name}</h1>
        </div>
        <Button 
          onClick={form.handleSubmit(onSubmit)} 
          disabled={updateCustomer.isPending}
          className="flex items-center"
        >
          <Save className="h-4 w-4 mr-2" />
          Save changes
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Customer name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input placeholder="customer@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone</FormLabel>
                          <FormControl>
                            <Input placeholder="Phone number" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Address</FormLabel>
                          <FormControl>
                            <Input placeholder="Address" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <FormField
                      control={form.control}
                      name="city"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>City</FormLabel>
                          <FormControl>
                            <Input placeholder="City" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="state"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>State / Province</FormLabel>
                          <FormControl>
                            <Input placeholder="State" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country</FormLabel>
                          <FormControl>
                            <Input placeholder="Country" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="zipCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Postal / ZIP Code</FormLabel>
                          <FormControl>
                            <Input placeholder="ZIP Code" {...field} value={field.value || ""} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-1">
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Marketing Preferences</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="email-marketing">Email marketing</Label>
                  <Switch 
                    id="email-marketing" 
                    checked={form.watch("emailSubscribed")}
                    onCheckedChange={(checked) => form.setValue("emailSubscribed", checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="sms-marketing">SMS notifications</Label>
                  <Switch 
                    id="sms-marketing" 
                    checked={form.watch("smsSubscribed")}
                    onCheckedChange={(checked) => form.setValue("smsSubscribed", checked)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="mb-6">
            <CardHeader>
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Input placeholder="Add tags separated by commas" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormDescription className="text-xs mt-1">
                      E.g. VIP, loyal, wholesale
                    </FormDescription>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <Textarea 
                        placeholder="Add notes about this customer" 
                        className="min-h-[120px]"
                        {...field} 
                        value={field.value || ""} 
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}