import React from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Edit, Trash2, Calendar, Percent, DollarSign, Users, Package, Settings, Clock, Copy, Tag, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const discountFormSchema = z.object({
  code: z.string().min(1, "Code is required"),
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  type: z.enum(["percentage", "fixed"]),
  discount: z.coerce.number().min(0, "Discount must be positive"),
  minimumAmount: z.coerce.number().min(0, "Minimum amount must be positive").optional(),
  isActive: z.boolean(),
});

type DiscountFormData = z.infer<typeof discountFormSchema>;

export default function DiscountDetail() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [editableCode, setEditableCode] = React.useState("");

  const { data: discount, isLoading } = useQuery({
    queryKey: [`/api/discounts/${id}`],
  });

  const form = useForm<DiscountFormData>({
    resolver: zodResolver(discountFormSchema),
    defaultValues: {
      code: "",
      name: "",
      description: "",
      type: "percentage",
      discount: 0,
      minimumAmount: 0,
      isActive: true,
    },
  });

  React.useEffect(() => {
    if (discount) {
      setEditableCode(discount.code);
      form.reset({
        code: discount.code,
        name: discount.name,
        description: discount.description || "",
        type: discount.type,
        discount: discount.discount,
        minimumAmount: discount.minimumAmount || 0,
        isActive: discount.isActive,
      });
    }
  }, [discount, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: DiscountFormData) => {
      return apiRequest(`/api/discounts/${id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/discounts", id] });
      setIsEditDialogOpen(false);
      toast({
        title: "Success",
        description: "Discount updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update discount",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest(`/api/discounts/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Success",
        description: "Discount deleted successfully",
      });
      // Redirect to discounts list
      window.location.href = "/admin/discounts";
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete discount",
        variant: "destructive",
      });
    },
  });

  const updateCodeMutation = useMutation({
    mutationFn: async (newCode: string) => {
      return apiRequest(`/api/discounts/${id}`, "PATCH", { code: newCode });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/discounts/${id}`] });
      toast({
        title: "Success",
        description: "Discount code updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update discount code",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: DiscountFormData) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    );
  }

  if (!discount) {
    return (
      <div className="p-6">
        <div className="flex items-center gap-4 mb-6">
          <Link href="/admin/discounts">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Discounts
            </Button>
          </Link>
        </div>
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">Discount not found</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/discounts">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Discounts
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-semibold">{discount.name}</h1>
            <p className="text-muted-foreground">Code: {discount.code}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Edit Discount</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input {...field} />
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
                          <Textarea {...field} />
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
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="percentage">Percentage</SelectItem>
                            <SelectItem value="fixed">Fixed Amount</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="discount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Discount Value</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="minimumAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Minimum Amount</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end gap-2 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsEditDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateMutation.isPending}>
                      {updateMutation.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Discount</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete this discount? This action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => deleteMutation.mutate()}
                  disabled={deleteMutation.isPending}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {deleteMutation.isPending ? "Deleting..." : "Delete"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Discount Summary */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                  <Tag className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-xl">{discount.type === "percentage" ? "Amount off products" : "Fixed amount discount"}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {discount.type === "percentage" ? `${discount.discount}% off products` : `HK$${discount.discount} off order`}
                  </p>
                </div>
              </div>
              <Badge variant={discount.isActive ? "default" : "secondary"} className="text-sm">
                {discount.isActive ? "Active" : "Inactive"}
              </Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-muted-foreground">Discount Code</label>
                    <Button 
                      variant="link" 
                      size="sm" 
                      className="text-blue-600 dark:text-blue-400 p-0 h-auto text-sm"
                      onClick={() => {
                        const randomCode = Math.random().toString(36).substring(2, 10).toUpperCase();
                        setEditableCode(randomCode);
                        updateCodeMutation.mutate(randomCode);
                      }}
                    >
                      Generate random code
                    </Button>
                  </div>
                  <Input 
                    value={discount.code} 
                    onChange={(e) => {
                      // This would update the discount code in a real implementation
                      console.log('Code changed:', e.target.value);
                    }}
                    className="font-mono"
                    placeholder="Enter discount code"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Customers must enter this code at checkout</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Discount Value</label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-semibold">
                      {discount.type === "percentage" ? `${discount.discount}%` : `HK$${discount.discount}`}
                    </span>
                  </div>
                </div>
              </div>
              {discount.description && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Description</label>
                  <p className="mt-1 text-sm">{discount.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Applies To */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Applies to
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                  <span className="font-medium">All products</span>
                </div>
                <p className="text-sm text-muted-foreground ml-6">This discount applies to all products in your store</p>
              </div>
            </CardContent>
          </Card>

          {/* Customer Eligibility */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Customer eligibility
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                  <span className="font-medium">All customers</span>
                </div>
                <p className="text-sm text-muted-foreground ml-6">All customers can use this discount</p>
              </div>
            </CardContent>
          </Card>

          {/* Minimum Requirements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Minimum purchase requirements
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {discount.minimumAmount && discount.minimumAmount > 0 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                      <span className="font-medium">Minimum purchase amount (HK$)</span>
                    </div>
                    <p className="text-sm text-muted-foreground ml-6">
                      Minimum order value of HK${discount.minimumAmount} required
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center">
                        <div className="w-2 h-2 bg-white rounded-full"></div>
                      </div>
                      <span className="font-medium">No minimum requirements</span>
                    </div>
                    <p className="text-sm text-muted-foreground ml-6">
                      This discount can be used on any order value
                    </p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Usage Limits */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Maximum discount uses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-gray-300 flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                    <span className="text-muted-foreground">Limit number of times this discount can be used in total</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-gray-300 flex items-center justify-center">
                      <div className="w-2 h-2 bg-white rounded-full"></div>
                    </div>
                    <span className="text-muted-foreground">Limit to one use per customer</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">No usage limits set for this discount</p>
              </div>
            </CardContent>
          </Card>

          {/* Active Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Active dates
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Start date</label>
                  <p className="mt-1 font-medium">{new Date(discount.createdAt).toLocaleDateString()}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" disabled className="rounded" />
                    <span className="text-sm text-muted-foreground">Set end date</span>
                  </div>
                  <p className="text-sm text-muted-foreground">This discount will run indefinitely</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Summary & Performance */}
        <div className="space-y-6">
          {/* Summary Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{discount.code}</span>
                <Badge variant={discount.isActive ? "default" : "secondary"}>
                  {discount.isActive ? "Active" : "Inactive"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Type</p>
                <p className="font-medium">
                  {discount.type === "percentage" ? "Amount off products" : "Fixed amount discount"}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <Package className="h-3 w-3 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">Product discount</span>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <p className="text-sm text-muted-foreground">Details</p>
                <ul className="text-sm space-y-1 mt-2">
                  <li>• For Online Store</li>
                  <li>• {discount.type === "percentage" ? `${discount.discount}% off` : `HK$${discount.discount} off`}</li>
                  {discount.minimumAmount > 0 ? (
                    <li>• Minimum purchase of HK${discount.minimumAmount}</li>
                  ) : (
                    <li>• No minimum purchase requirement</li>
                  )}
                  <li>• All customers</li>
                  <li>• No usage limits</li>
                  <li>• Can't combine with other discounts</li>
                  <li>• Active from {new Date(discount.createdAt).toLocaleDateString()}</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Performance */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Performance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center">
                <div className="text-2xl font-bold">0</div>
                <p className="text-sm text-muted-foreground">used</p>
              </div>
              
              <Button variant="link" className="w-full text-blue-600 dark:text-blue-400 p-0 h-auto">
                View the sales by discount report
              </Button>
            </CardContent>
          </Card>

          {/* Sales Channel Access */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Sales channel access</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input type="checkbox" disabled checked className="rounded" />
                  <span className="text-sm">Allow discount to be featured on selected channels</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  This discount is available on all active sales channels
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}