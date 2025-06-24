import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Plus, X, HelpCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const COUNTRY_LIST = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
  "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia",
  "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi",
  "Cambodia", "Cameroon", "Canada", "Cape Verde", "Central African Republic", "Chad", "Chile", "China", "Colombia",
  "Comoros", "Congo", "Costa Rica", "Croatia", "Cuba", "Cyprus", "Czech Republic",
  "Denmark", "Djibouti", "Dominica", "Dominican Republic",
  "East Timor", "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Ethiopia",
  "Fiji", "Finland", "France",
  "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana",
  "Haiti", "Honduras", "Hong Kong", "Hungary",
  "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy",
  "Jamaica", "Japan", "Jordan",
  "Kazakhstan", "Kenya", "Kiribati", "North Korea", "South Korea", "Kuwait", "Kyrgyzstan",
  "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg",
  "Macedonia", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania",
  "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar",
  "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "Norway",
  "Oman",
  "Pakistan", "Palau", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar",
  "Romania", "Russia", "Rwanda",
  "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Saudi Arabia",
  "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia",
  "South Africa", "Spain", "Sri Lanka", "Sudan", "Suriname", "Swaziland", "Sweden", "Switzerland", "Syria",
  "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey",
  "Turkmenistan", "Tuvalu",
  "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan",
  "Vanuatu", "Vatican City", "Venezuela", "Vietnam",
  "Yemen",
  "Zambia", "Zimbabwe"
];

const zoneSchema = z.object({
  name: z.string().min(1, "Zone name is required"),
  description: z.string().optional(),
});

type ZoneForm = z.infer<typeof zoneSchema>;

export default function AddShippingZone() {
  const [, setLocation] = useLocation();
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [shippingMethods, setShippingMethods] = useState<Array<{
    id: string;
    name: string;
    price: number;
    enabled: boolean;
    description: string;
  }>>([]);
  const [showMethodDialog, setShowMethodDialog] = useState(false);
  const [showMethodForm, setShowMethodForm] = useState<{
    type: 'free' | 'flat' | 'pickup' | null;
    data: any;
    editingId?: string;
  }>({ type: null, data: {} });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<ZoneForm>({
    resolver: zodResolver(zoneSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: ZoneForm) => {
      console.log("Creating zone with data:", data);
      
      // First create the zone
      const zone = await apiRequest("POST", "/api/shipping-zones", {
        name: data.name,
        description: data.description || `Shipping zone for ${data.regions.join(", ")}`,
        isActive: true,
      });

      console.log("Zone created:", zone);

      // Then create regions for the zone
      for (const regionName of data.regions) {
        const region = await apiRequest("POST", `/api/shipping-zones/${zone.id}/regions`, {
          zoneId: zone.id,
          name: regionName,
          countries: [regionName],
          currency: "USD",
          isActive: true,
        });
        console.log("Region created:", region);
      }

      // Finally create shipping methods
      for (const method of data.shippingMethods) {
        const shippingMethod = await apiRequest("POST", `/api/shipping-zones/${zone.id}/methods`, {
          zoneId: zone.id,
          name: method.name,
          description: method.description,
          price: method.price,
          estimatedDeliveryDays: 5,
          isActive: method.enabled,
        });
        console.log("Shipping method created:", shippingMethod);
      }

      return zone;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shipping-zones"] });
      toast({
        title: "Zone created",
        description: "New shipping zone has been created successfully",
      });
      setLocation("/admin/shipping-zones");
    },
    onError: (error) => {
      console.error("Zone creation failed:", error);
      toast({
        title: "Error",
        description: "Failed to create shipping zone. Check console for details.",
        variant: "destructive",
      });
    },
  });

  const addRegion = (region: string) => {
    if (!selectedRegions.includes(region)) {
      setSelectedRegions([...selectedRegions, region]);
    }
  };

  const removeRegion = (region: string) => {
    setSelectedRegions(selectedRegions.filter(r => r !== region));
  };

  const selectShippingMethodType = (type: 'free' | 'flat' | 'pickup') => {
    setShowMethodDialog(false);
    
    const defaultData = {
      free: { 
        name: "Free shipping", 
        requirement: "no_requirement",
        minimumAmount: 0,
        applyBeforeDiscount: false
      },
      flat: { name: "Flat rate", price: 9.99 },
      pickup: { name: "Local pickup" }
    };

    setShowMethodForm({ 
      type, 
      data: defaultData[type] 
    });
  };

  const saveShippingMethod = () => {
    if (showMethodForm.editingId) {
      // Edit existing method
      const updatedMethod = {
        id: showMethodForm.editingId,
        name: showMethodForm.data.name || "",
        price: showMethodForm.data.price || 0,
        enabled: true,
        description: generateMethodDescription(),
      };

      setShippingMethods(methods => 
        methods.map(method => 
          method.id === showMethodForm.editingId ? updatedMethod : method
        )
      );
      
      toast({
        title: "Shipping method updated",
        description: `${updatedMethod.name} has been updated`,
      });
    } else {
      // Add new method
      const newMethod = {
        id: Date.now().toString(),
        name: showMethodForm.data.name || "",
        price: showMethodForm.data.price || 0,
        enabled: true,
        description: generateMethodDescription(),
      };

      setShippingMethods([...shippingMethods, newMethod]);
      
      toast({
        title: "Shipping method added",
        description: `${newMethod.name} has been added to this zone`,
      });
    }

    setShowMethodForm({ type: null, data: {} });
  };

  const generateMethodDescription = () => {
    const { type, data } = showMethodForm;
    
    if (type === 'free') {
      if (data.requirement === 'no_requirement') {
        return "Free shipping for all orders";
      } else if (data.requirement === 'minimum_amount') {
        return `Free shipping on orders over $${data.minimumAmount || 0}`;
      } else if (data.requirement === 'coupon') {
        return "Free shipping with valid coupon";
      } else if (data.requirement === 'minimum_amount_or_coupon') {
        return `Free shipping on orders over $${data.minimumAmount || 0} or with coupon`;
      } else if (data.requirement === 'minimum_amount_and_coupon') {
        return `Free shipping on orders over $${data.minimumAmount || 0} with coupon`;
      }
    } else if (type === 'flat') {
      return `Fixed rate shipping - $${data.price || 0}`;
    } else if (type === 'pickup') {
      return data.instructions || "Customer pickup at store location";
    }
    
    return data.description || "";
  };

  const updateShippingMethod = (id: string, updates: Partial<typeof shippingMethods[0]>) => {
    setShippingMethods(methods => 
      methods.map(method => 
        method.id === id ? { ...method, ...updates } : method
      )
    );
  };

  const editShippingMethod = (id: string) => {
    const method = shippingMethods.find(m => m.id === id);
    if (!method) return;

    // Determine method type based on properties
    let type: 'free' | 'flat' | 'pickup' = 'free';
    if (method.price > 0) {
      type = 'flat';
    } else if (method.description?.includes('pickup')) {
      type = 'pickup';
    }

    // Parse existing data
    const data: any = {
      name: method.name,
      price: method.price,
      enabled: method.enabled,
    };

    // Parse flat rate tax status from description
    if (type === 'flat') {
      data.taxStatus = method.description?.includes('(taxable)') ? 'taxable' : 'none';
    }

    // Parse free shipping requirements from description
    if (type === 'free') {
      if (method.description?.includes('over $')) {
        data.requirement = 'minimum_amount';
        const match = method.description.match(/over \$(\d+(?:\.\d+)?)/);
        data.minimumAmount = match ? parseFloat(match[1]) : 0;
        data.applyBeforeDiscount = false;
      } else if (method.description?.includes('coupon')) {
        data.requirement = 'coupon';
      } else {
        data.requirement = 'no_requirement';
      }
    }

    // Parse pickup instructions
    if (type === 'pickup') {
      data.instructions = method.description;
    }

    setShowMethodForm({ 
      type, 
      data,
      editingId: id
    });
  };

  const removeShippingMethod = (id: string) => {
    setShippingMethods(methods => methods.filter(method => method.id !== id));
    toast({
      title: "Shipping method removed",
      description: "The shipping method has been deleted",
    });
  };

  const onSubmit = (data: ZoneForm) => {
    console.log("Form submit called with:", data);
    console.log("Selected regions:", selectedRegions);
    console.log("Shipping methods:", shippingMethods);
    
    if (selectedRegions.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one region",
        variant: "destructive",
      });
      return;
    }
    
    const submissionData = {
      ...data,
      regions: selectedRegions,
      shippingMethods: shippingMethods.filter(method => method.name.trim()),
    };
    
    console.log("Final submission data:", submissionData);
    createMutation.mutate(submissionData);
  };



  return (
    <div className="container mx-auto py-6 max-w-4xl">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/shipping-zones">
          <Button variant="ghost" size="sm" className="text-blue-600 hover:text-blue-800">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Shipping zones
          </Button>
        </Link>
        <span className="text-gray-400">&gt;</span>
        <span className="font-medium">Zone</span>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* Zone Name Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Zone name</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Give your zone a name! E.g. Local, or Worldwide.
            </p>
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Input 
                      placeholder="Zone name"
                      className="max-w-md"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Zone Regions Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Zone regions</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              List the regions you'd like to include in your shipping zone. Customers will be matched against these regions.
            </p>
            
            <div className="space-y-4">
              <div className="max-w-md">
                <Select onValueChange={(value) => addRegion(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a country or region" />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {COUNTRY_LIST.filter(country => !selectedRegions.includes(country)).map(country => (
                      <SelectItem key={country} value={country}>
                        {country}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <Button 
                type="button" 
                variant="link" 
                className="text-blue-600 hover:text-blue-800 p-0"
              >
                Limit to specific ZIP/postcodes
              </Button>

              {/* Selected regions */}
              {selectedRegions.length > 0 && (
                <div className="space-y-2">
                  <h3 className="font-medium text-sm">Selected regions:</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedRegions.map(region => (
                      <div
                        key={region}
                        className="flex items-center gap-2 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-3 py-1 rounded-full text-sm"
                      >
                        {region}
                        <button
                          type="button"
                          onClick={() => removeRegion(region)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Methods Section */}
          <div className="bg-white dark:bg-gray-800 border rounded-lg p-6">
            <h2 className="text-lg font-medium mb-4">Shipping methods</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              Add the shipping methods you'd like to make available to customers in this zone.
            </p>

            {shippingMethods.length === 0 ? (
              <div className="bg-gray-50 dark:bg-gray-700 border rounded-lg p-8 text-center">
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  You can add multiple shipping methods within this zone. Only customers within the zone will see them.
                </p>
              </div>
            ) : (
              <div className="space-y-4 mb-4">
                <div className="grid grid-cols-4 gap-4 text-sm font-medium text-gray-500 dark:text-gray-400 border-b pb-2">
                  <div>Title</div>
                  <div>Enabled</div>
                  <div>Description</div>
                  <div>Price</div>
                </div>
                {shippingMethods.map(method => (
                  <div key={method.id} className="grid grid-cols-4 gap-4 items-center border-b pb-4">
                    <div className="flex items-center gap-2">
                      <div className="flex-shrink-0 h-6 w-6 flex items-center justify-center cursor-move">
                        <span className="text-gray-400">⋮⋮</span>
                      </div>
                      <div>
                        <div className="font-medium">{method.name}</div>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <Switch
                        checked={method.enabled}
                        onCheckedChange={(enabled) => updateShippingMethod(method.id, { enabled })}
                      />
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {method.description}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editShippingMethod(method.id)}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </Button>
                      <span className="text-gray-300">|</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeShippingMethod(method.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button
              type="button"
              onClick={() => setShowMethodDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Add shipping method
            </Button>
          </div>

          {/* Save Button */}
          <div className="flex justify-start">
            <Button
              type="submit"
              disabled={createMutation.isPending || selectedRegions.length === 0 || !form.watch('name')?.trim()}
              className="bg-blue-600 hover:bg-blue-700"
              onClick={(e) => {
                e.preventDefault();
                console.log("Save zone button clicked - triggering form submission");
                console.log("Form values:", form.getValues());
                console.log("Selected regions:", selectedRegions);
                console.log("Shipping methods:", shippingMethods);
                console.log("Form validation errors:", form.formState.errors);
                form.handleSubmit(onSubmit)();
              }}
            >
              {createMutation.isPending ? "Saving..." : "Save zone"}
            </Button>
          </div>
        </form>
      </Form>

      {/* Shipping Method Type Selection Dialog */}
      {showMethodDialog && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold">Create shipping method</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMethodDialog(false)}
                className="h-6 w-6 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-6 space-y-4">
              <button
                onClick={() => selectShippingMethodType('free')}
                className="w-full p-4 text-left border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="font-medium">Free shipping</div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Offer free shipping to customers
                </div>
              </button>
              
              <button
                onClick={() => selectShippingMethodType('flat')}
                className="w-full p-4 text-left border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="font-medium">Flat rate</div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Charge a fixed rate for shipping
                </div>
              </button>
              
              <button
                onClick={() => selectShippingMethodType('pickup')}
                className="w-full p-4 text-left border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="font-medium">Local pickup</div>
                <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Customers can pick up orders at your location
                </div>
              </button>
            </div>
            
            <div className="flex items-center justify-between p-6 border-t bg-gray-50 dark:bg-gray-700">
              <span className="text-sm text-gray-500 dark:text-gray-400">STEP 1 OF 2</span>
              <Button
                variant="outline"
                onClick={() => setShowMethodDialog(false)}
              >
                Continue
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Shipping Method Configuration Form */}
      {showMethodForm.type && (
        <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b">
              <h2 className="text-xl font-semibold">
                {showMethodForm.editingId ? 'Edit shipping method' : (
                  <>
                    {showMethodForm.type === 'free' && 'Set up free shipping'}
                    {showMethodForm.type === 'flat' && 'Set up flat rate'}
                    {showMethodForm.type === 'pickup' && 'Set up local pickup'}
                  </>
                )}
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowMethodForm({ type: null, data: {} })}
                className="h-6 w-6 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Name Field */}
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <Input
                  value={showMethodForm.data.name || ""}
                  onChange={(e) => setShowMethodForm(prev => ({
                    ...prev,
                    data: { ...prev.data, name: e.target.value }
                  }))}
                  placeholder="Enter method name"
                />
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Your customers will see the name of this shipping method during checkout.
                </p>
              </div>

              {/* Free Shipping Requirements */}
              {showMethodForm.type === 'free' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Free shipping requires</label>
                    <Select 
                      value={showMethodForm.data.requirement || "no_requirement"}
                      onValueChange={(value) => setShowMethodForm(prev => ({
                        ...prev,
                        data: { ...prev.data, requirement: value }
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no_requirement">✓ No requirement</SelectItem>
                        <SelectItem value="coupon">A valid free shipping coupon</SelectItem>
                        <SelectItem value="minimum_amount">A minimum order amount</SelectItem>
                        <SelectItem value="minimum_amount_or_coupon">A minimum order amount OR coupon</SelectItem>
                        <SelectItem value="minimum_amount_and_coupon">A minimum order amount AND coupon</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Minimum Order Amount Field */}
                  {(showMethodForm.data.requirement === 'minimum_amount' || 
                    showMethodForm.data.requirement === 'minimum_amount_or_coupon' ||
                    showMethodForm.data.requirement === 'minimum_amount_and_coupon') && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium mb-2">Minimum order amount</label>
                        <div className="flex items-center">
                          <span className="mr-2">$</span>
                          <Input
                            type="number"
                            step="0.01"
                            value={showMethodForm.data.minimumAmount || ""}
                            onChange={(e) => setShowMethodForm(prev => ({
                              ...prev,
                              data: { ...prev.data, minimumAmount: parseFloat(e.target.value) || 0 }
                            }))}
                            placeholder="0.00"
                            className="max-w-xs"
                          />
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                          Customers will need to spend this amount to get free shipping.
                        </p>
                      </div>

                      {/* Apply Before Discount Checkbox */}
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="apply-before-discount"
                          checked={showMethodForm.data.applyBeforeDiscount || false}
                          onCheckedChange={(checked) => setShowMethodForm(prev => ({
                            ...prev,
                            data: { ...prev.data, applyBeforeDiscount: checked }
                          }))}
                        />
                        <label 
                          htmlFor="apply-before-discount" 
                          className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                          Apply minimum order rule before coupon discount
                        </label>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <HelpCircle className="h-4 w-4 text-gray-400 cursor-help" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p className="max-w-xs">
                                If checked, free shipping will be based on pre-discount order amount
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Flat Rate Configuration */}
              {showMethodForm.type === 'flat' && (
                <div className="space-y-6">
                  {/* Tax Status */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Tax status</label>
                    <Select 
                      value={showMethodForm.data.taxStatus || "taxable"}
                      onValueChange={(value) => setShowMethodForm(prev => ({
                        ...prev,
                        data: { ...prev.data, taxStatus: value }
                      }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="taxable">✓ Taxable</SelectItem>
                        <SelectItem value="none">None</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Cost */}
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <label className="block text-sm font-medium">Cost</label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <HelpCircle className="h-4 w-4 text-gray-400 cursor-help" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="max-w-xs">
                              Enter the shipping cost that will be charged to customers
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <div className="flex items-center">
                      <span className="mr-2">$</span>
                      <Input
                        type="number"
                        step="0.01"
                        value={showMethodForm.data.price || ""}
                        onChange={(e) => setShowMethodForm(prev => ({
                          ...prev,
                          data: { ...prev.data, price: parseFloat(e.target.value) || 0 }
                        }))}
                        placeholder="0"
                        className="max-w-xs"
                      />
                    </div>
                  </div>

                  {/* Add shipping class costs */}
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowMethodForm(prev => ({
                        ...prev,
                        data: { 
                          ...prev.data, 
                          showShippingClasses: !prev.data.showShippingClasses 
                        }
                      }))}
                      className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                    >
                      Add shipping class costs
                    </button>
                    {showMethodForm.data.showShippingClasses && (
                      <div className="mt-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                          Set different shipping rates for products in specific shipping classes.
                        </p>
                        <div className="space-y-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="block text-sm font-medium mb-1">Shipping Class</label>
                              <Select defaultValue="default">
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="default">Default</SelectItem>
                                  <SelectItem value="heavy">Heavy Items</SelectItem>
                                  <SelectItem value="fragile">Fragile Items</SelectItem>
                                  <SelectItem value="oversized">Oversized</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <label className="block text-sm font-medium mb-1">Cost</label>
                              <div className="flex items-center">
                                <span className="mr-2">$</span>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="0.00"
                                  className="w-full"
                                />
                              </div>
                            </div>
                          </div>
                          <Button 
                            type="button" 
                            variant="outline" 
                            size="sm"
                            className="w-full"
                          >
                            Add Another Class
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Pickup Instructions */}
              {showMethodForm.type === 'pickup' && (
                <div>
                  <label className="block text-sm font-medium mb-2">Pickup instructions</label>
                  <Input
                    value={showMethodForm.data.instructions || ""}
                    onChange={(e) => setShowMethodForm(prev => ({
                      ...prev,
                      data: { ...prev.data, instructions: e.target.value }
                    }))}
                    placeholder="e.g., Call when you arrive"
                  />
                </div>
              )}
            </div>
            
            <div className="flex items-center justify-between p-6 border-t bg-gray-50 dark:bg-gray-700">
              <span className="text-sm text-gray-500 dark:text-gray-400">STEP 2 OF 2</span>
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    if (showMethodForm.editingId) {
                      setShowMethodForm({ type: null, data: {} });
                    } else {
                      setShowMethodForm({ type: null, data: {} });
                      setShowMethodDialog(true);
                    }
                  }}
                >
                  {showMethodForm.editingId ? 'Cancel' : 'Back'}
                </Button>
                <Button
                  onClick={() => {
                    console.log("Save button clicked", showMethodForm);
                    saveShippingMethod();
                  }}
                  className="bg-blue-600 hover:bg-blue-700"
                  disabled={!showMethodForm.data.name}
                >
                  {showMethodForm.editingId ? 'Update method' : 'Create and save'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}