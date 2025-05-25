import { useState, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Customer, insertCustomerSchema } from "@shared/schema";
import { ArrowLeft, Save } from "lucide-react";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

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

  // Form state
  const [formData, setFormData] = useState<FormValues>({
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
      
      setFormData({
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
  }, [customer]);

  // Handle form field changes
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Handle switch changes
  const handleSwitchChange = (name: string, value: boolean) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.name || !formData.email) {
      toast({
        title: "Validation Error",
        description: "Name and email are required",
        variant: "destructive",
      });
      return;
    }
    
    updateCustomer.mutate(formData);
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
          onClick={handleSubmit} 
          disabled={updateCustomer.isPending}
          className="flex items-center"
        >
          <Save className="h-4 w-4 mr-2" />
          Save changes
        </Button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Customer Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Name</Label>
                      <Input 
                        id="name"
                        name="name"
                        placeholder="Customer name" 
                        value={formData.name} 
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input 
                        id="email"
                        name="email"
                        placeholder="customer@example.com" 
                        value={formData.email} 
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input 
                        id="phone"
                        name="phone"
                        placeholder="Phone number" 
                        value={formData.phone} 
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Input 
                        id="address"
                        name="address"
                        placeholder="Address" 
                        value={formData.address} 
                        onChange={handleChange}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input 
                        id="city"
                        name="city"
                        placeholder="City" 
                        value={formData.city} 
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="state">State / Province</Label>
                      <Input 
                        id="state"
                        name="state"
                        placeholder="State" 
                        value={formData.state} 
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input 
                        id="country"
                        name="country"
                        placeholder="Country" 
                        value={formData.country} 
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zipCode">Postal / ZIP Code</Label>
                      <Input 
                        id="zipCode"
                        name="zipCode"
                        placeholder="ZIP Code" 
                        value={formData.zipCode} 
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </div>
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
                      checked={formData.emailSubscribed}
                      onCheckedChange={(checked) => handleSwitchChange("emailSubscribed", checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="sms-marketing">SMS notifications</Label>
                    <Switch 
                      id="sms-marketing" 
                      checked={formData.smsSubscribed}
                      onCheckedChange={(checked) => handleSwitchChange("smsSubscribed", checked)}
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
                <div className="space-y-2">
                  <Label htmlFor="tags">Tags</Label>
                  <Input 
                    id="tags"
                    name="tags"
                    placeholder="Add tags separated by commas" 
                    value={formData.tags} 
                    onChange={handleChange}
                  />
                  <p className="text-xs text-gray-500">
                    E.g. VIP, loyal, wholesale
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea 
                    id="notes"
                    name="notes"
                    placeholder="Add notes about this customer" 
                    className="min-h-[120px]"
                    value={formData.notes} 
                    onChange={handleChange}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </form>
    </div>
  );
}