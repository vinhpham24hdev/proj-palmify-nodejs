import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const manualMethodSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  instructions: z.string().optional(),
  iconName: z.string().optional(),
  isActive: z.boolean().default(true),
  order: z.number().default(0),
});

type ManualMethodForm = z.infer<typeof manualMethodSchema>;

interface AddManualMethodDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: ManualMethodForm) => void;
  isLoading?: boolean;
}

const iconOptions = [
  { value: "bank-line", label: "Bank Transfer", icon: "bank-line" },
  { value: "money-dollar-box-line", label: "Cash Payment", icon: "money-dollar-box-line" },
  { value: "file-text-line", label: "Check/Cheque", icon: "file-text-line" },
  { value: "gift-line", label: "Store Credit", icon: "gift-line" },
  { value: "bit-coin-line", label: "Cryptocurrency", icon: "bit-coin-line" },
  { value: "smartphone-line", label: "Mobile Payment", icon: "smartphone-line" },
  { value: "wallet-3-line", label: "Digital Wallet", icon: "wallet-3-line" },
  { value: "exchange-line", label: "Money Exchange", icon: "exchange-line" },
  { value: "money-cny-circle-line", label: "Local Currency", icon: "money-cny-circle-line" },
  { value: "coupon-line", label: "Voucher/Coupon", icon: "coupon-line" },
];

export function AddManualMethodDialog({ 
  open, 
  onOpenChange, 
  onSubmit, 
  isLoading = false 
}: AddManualMethodDialogProps) {
  const form = useForm<ManualMethodForm>({
    resolver: zodResolver(manualMethodSchema),
    defaultValues: {
      name: "",
      description: "",
      instructions: "",
      iconName: "wallet-3-line",
      isActive: true,
      order: 0,
    },
  });

  const handleSubmit = (data: ManualMethodForm) => {
    onSubmit(data);
    form.reset();
  };

  const selectedIcon = form.watch("iconName");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Manual Payment Method</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Method Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Bank Transfer, Cash on Delivery" {...field} />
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
                    <Input placeholder="Brief description for customers" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="iconName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Icon</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue>
                          {selectedIcon && (
                            <div className="flex items-center space-x-2">
                              <i className={`ri-${selectedIcon}`}></i>
                              <span>{iconOptions.find(opt => opt.value === selectedIcon)?.label}</span>
                            </div>
                          )}
                        </SelectValue>
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {iconOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className="flex items-center space-x-2">
                            <i className={`ri-${option.icon}`}></i>
                            <span>{option.label}</span>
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
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment Instructions</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Detailed instructions for customers on how to use this payment method..."
                      rows={4}
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="order"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Display Order</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="0" 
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
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Active</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      Enable this payment method for customers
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

            <div className="flex justify-end space-x-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Creating..." : "Create Method"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}