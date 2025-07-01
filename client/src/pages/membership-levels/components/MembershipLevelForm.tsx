import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { X, Star, Award, Crown, Diamond } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { MembershipLevel, InsertMembershipLevel } from "@shared/schema";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().min(1, "Description is required"),
  minSpendAmount: z.number().min(0, "Minimum spend must be non-negative"),
  maxSpendAmount: z.number().nullable(),
  discountPercentage: z.number().min(0).max(100, "Discount must be between 0 and 100"),
  color: z.string().min(1, "Color is required"),
  icon: z.string().min(1, "Icon is required"),
  cardImageUrl: z.string().optional(),
  isActive: z.boolean(),
  sortOrder: z.number().min(1, "Sort order must be positive"),
  benefits: z.array(z.string()).optional(),
});

type FormData = z.infer<typeof formSchema>;

interface MembershipLevelFormProps {
  level?: MembershipLevel | null;
  onClose: () => void;
}

const iconOptions = [
  { value: "Star", label: "Star", icon: Star },
  { value: "Award", label: "Award", icon: Award },
  { value: "Crown", label: "Crown", icon: Crown },
  { value: "Diamond", label: "Diamond", icon: Diamond },
];

const colorOptions = [
  { value: "#CD7F32", label: "Bronze" },
  { value: "#C0C0C0", label: "Silver" },
  { value: "#FFD700", label: "Gold" },
  { value: "#E5E4E2", label: "Platinum" },
  { value: "#FF6B6B", label: "Red" },
  { value: "#4ECDC4", label: "Teal" },
  { value: "#45B7D1", label: "Blue" },
  { value: "#96CEB4", label: "Green" },
  { value: "#FECA57", label: "Yellow" },
  { value: "#A29BFE", label: "Purple" },
];

export function MembershipLevelForm({ level, onClose }: MembershipLevelFormProps) {
  const [benefits, setBenefits] = useState<string[]>(level?.benefits || []);
  const [newBenefit, setNewBenefit] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: level?.name || "",
      description: level?.description || "",
      minSpendAmount: level?.minSpendAmount || 0,
      maxSpendAmount: level?.maxSpendAmount,
      discountPercentage: level?.discountPercentage || 0,
      color: level?.color || "#6B7280",
      icon: level?.icon || "Star",
      cardImageUrl: level?.cardImageUrl || "",
      isActive: level?.isActive ?? true,
      sortOrder: level?.sortOrder || 1,
      benefits: level?.benefits || [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: InsertMembershipLevel) => {
      return await apiRequest("/api/membership-levels", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/membership-levels"] });
      toast({
        title: "Success",
        description: "Membership level created successfully",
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

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<InsertMembershipLevel>) => {
      return await apiRequest(`/api/membership-levels/${level!.id}`, "PATCH", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/membership-levels"] });
      toast({
        title: "Success",
        description: "Membership level updated successfully",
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

  const onSubmit = (data: FormData) => {
    const submitData = {
      ...data,
      benefits: benefits.length > 0 ? benefits : undefined,
    };

    if (level) {
      updateMutation.mutate(submitData);
    } else {
      createMutation.mutate(submitData);
    }
  };

  const addBenefit = () => {
    if (newBenefit.trim() && !benefits.includes(newBenefit.trim())) {
      setBenefits([...benefits, newBenefit.trim()]);
      setNewBenefit("");
    }
  };

  const removeBenefit = (index: number) => {
    setBenefits(benefits.filter((_, i) => i !== index));
  };

  const selectedIcon = iconOptions.find(opt => opt.value === form.watch("icon"));
  const IconComponent = selectedIcon?.icon || Star;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <CardTitle>
            {level ? "Edit Membership Level" : "Create Membership Level"}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Gold" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="sortOrder"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Sort Order</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="1" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Premium membership for valued customers" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="minSpendAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Min Spend ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="0" 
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
                  name="maxSpendAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Max Spend ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          placeholder="No limit" 
                          value={field.value || ""}
                          onChange={(e) => field.onChange(e.target.value ? parseFloat(e.target.value) : null)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="discountPercentage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Discount (%)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.1"
                          placeholder="5" 
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select color" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {colorOptions.map((color) => (
                            <SelectItem key={color.value} value={color.value}>
                              <div className="flex items-center space-x-2">
                                <div 
                                  className="w-4 h-4 rounded-full border border-gray-300"
                                  style={{ backgroundColor: color.value }}
                                />
                                <span>{color.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Icon</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select icon" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {iconOptions.map((icon) => (
                            <SelectItem key={icon.value} value={icon.value}>
                              <div className="flex items-center space-x-2">
                                <icon.icon className="h-4 w-4" />
                                <span>{icon.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="cardImageUrl"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Membership Card Image</FormLabel>
                    <FormControl>
                      <div className="space-y-2">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              try {
                                const formData = new FormData();
                                formData.append('file', file);
                                formData.append('bucket', 'user-avatars');
                                
                                const response = await fetch('/api/upload', {
                                  method: 'POST',
                                  body: formData,
                                });
                                
                                if (response.ok) {
                                  const data = await response.json();
                                  field.onChange(data.url);
                                } else {
                                  console.error('Upload failed');
                                }
                              } catch (error) {
                                console.error('Error uploading file:', error);
                              }
                            }
                          }}
                          className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 file:cursor-pointer"
                        />
                        {field.value && (
                          <div className="text-xs text-muted-foreground">
                            Current image: {field.value.split('/').pop()}
                          </div>
                        )}
                      </div>
                    </FormControl>
                    <div className="text-sm text-muted-foreground">
                      Upload an image for the membership card that will be displayed in customer accounts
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
                        Make this membership level available to customers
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

              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Benefits</h4>
                  <div className="flex space-x-2">
                    <Input
                      placeholder="Add a benefit"
                      value={newBenefit}
                      onChange={(e) => setNewBenefit(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && (e.preventDefault(), addBenefit())}
                    />
                    <Button type="button" onClick={addBenefit} variant="outline">
                      Add
                    </Button>
                  </div>
                </div>
                
                {benefits.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {benefits.map((benefit, index) => (
                      <Badge key={index} variant="secondary" className="cursor-pointer">
                        {benefit}
                        <X 
                          className="h-3 w-3 ml-1" 
                          onClick={() => removeBenefit(index)}
                        />
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="border rounded-lg p-4 bg-muted/30">
                <h4 className="text-sm font-medium mb-2">Preview</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ 
                        backgroundColor: form.watch("color") + '20', 
                        color: form.watch("color") 
                      }}
                    >
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="font-medium">{form.watch("name") || "Level Name"}</div>
                      <div className="text-sm text-muted-foreground">
                        {form.watch("discountPercentage")}% discount
                      </div>
                    </div>
                  </div>
                  {form.watch("cardImageUrl") && (
                    <div>
                      <div className="text-xs text-muted-foreground mb-2">Membership Card Preview:</div>
                      <div className="relative">
                        <img 
                          src={form.watch("cardImageUrl")} 
                          alt="Membership card preview" 
                          className="w-48 h-30 object-cover rounded-lg border-2 shadow-sm"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display = 'none';
                          }}
                        />
                        <div className="absolute top-2 left-2 bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded">
                          Card Image
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createMutation.isPending || updateMutation.isPending}
                >
                  {level ? "Update" : "Create"} Level
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}