import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { IntegrationMethodCard } from "@/components/payment/IntegrationMethodCard";
import { ManualMethodCard } from "@/components/payment/ManualMethodCard";
import { AddManualMethodDialog } from "@/components/payment/AddManualMethodDialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PaymentMethod } from "@/types";

// Available integration providers
const integrationProviders = [
  {
    id: "stripe",
    name: "Stripe",
    description: "Accept credit cards, debit cards, and digital wallets",
    icon: "bank-card-line",
    logoUrl: "https://images.unsplash.com/photo-1556742393-d75f468bfcb0?w=40&h=40&fit=crop&crop=center",
    isAvailable: true,
  },
  {
    id: "paypal",
    name: "PayPal",
    description: "PayPal, Pay Later, and alternative payment methods",
    icon: "paypal-line",
    logoUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=40&h=40&fit=crop&crop=center",
    isAvailable: true,
  },
  {
    id: "apple_pay",
    name: "Apple Pay",
    description: "Fast and secure payments with Apple Pay",
    icon: "apple-line",
    logoUrl: "https://images.unsplash.com/photo-1605792657660-596af9009665?w=40&h=40&fit=crop&crop=center",
    isAvailable: false,
  },
  {
    id: "google_pay",
    name: "Google Pay",
    description: "Quick checkout with Google Pay",
    icon: "google-line", 
    logoUrl: "https://images.unsplash.com/photo-1573804633927-bfcbcd909acd?w=40&h=40&fit=crop&crop=center",
    isAvailable: false,
  },
];

export default function PaymentMethodsNew() {
  const [activeTab, setActiveTab] = useState("integration");
  const [search, setSearch] = useState("");
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const { toast } = useToast();

  const { data: paymentMethods, isLoading } = useQuery<PaymentMethod[]>({
    queryKey: ["/api/payment-methods"],
  });

  const createManualMethodMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/payment-methods", "POST", {
        ...data,
        type: "manual",
        iconType: "custom",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Payment method created",
        description: "Manual payment method has been created successfully",
      });
      setIsManualDialogOpen(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create payment method",
        variant: "destructive",
      });
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number, isActive: boolean }) => {
      return apiRequest(`/api/payment-methods/${id}`, "PATCH", { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Status updated",
        description: "Payment method status has been updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/payment-methods/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/payment-methods"] });
      toast({
        title: "Payment method deleted",
        description: "Payment method has been deleted successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete payment method",
        variant: "destructive",
      });
    },
  });

  // Separate integration and manual methods
  const integrationMethods = paymentMethods?.filter(m => m.type === "integration") || [];
  const manualMethods = paymentMethods?.filter(m => m.type === "manual") || [];

  // Filter manual methods by search
  const filteredManualMethods = manualMethods.filter(method => 
    method.name.toLowerCase().includes(search.toLowerCase()) ||
    (method.description && method.description.toLowerCase().includes(search.toLowerCase()))
  );

  const handleConfigureIntegration = (provider: string) => {
    toast({
      title: "Configure Integration",
      description: `Opening ${provider} configuration...`,
    });
    // TODO: Open integration configuration modal/page
  };

  const handleTestIntegration = (method: PaymentMethod) => {
    toast({
      title: "Test Payment",
      description: `Testing ${method.name} integration...`,
    });
    // TODO: Implement test payment
  };

  const handleDisconnectIntegration = (method: PaymentMethod) => {
    if (window.confirm(`Are you sure you want to disconnect ${method.name}? This will disable the payment method for customers.`)) {
      toggleStatusMutation.mutate({ id: method.id, isActive: false });
    }
  };

  const handleEditManualMethod = (method: PaymentMethod) => {
    toast({
      title: "Edit Method",
      description: `Opening editor for ${method.name}...`,
    });
    // TODO: Open edit dialog
  };

  const handleDeleteManualMethod = (method: PaymentMethod) => {
    if (window.confirm(`Are you sure you want to delete "${method.name}"? This action cannot be undone.`)) {
      deleteMutation.mutate(method.id);
    }
  };

  const activeMethodsCount = paymentMethods?.filter(m => m.isActive).length || 0;
  const totalMethodsCount = paymentMethods?.length || 0;

  return (
    <>
      <Header title="Payment Methods" />

      <main className="p-6">
        <div className="mb-6">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Payment Methods</h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage integration-based and manual payment methods for your store
              </p>
            </div>
            <div className="flex space-x-2">
              <Badge variant="outline" className="text-sm">
                {activeMethodsCount} Active
              </Badge>
              <Badge variant="secondary" className="text-sm">
                {totalMethodsCount} Total
              </Badge>
            </div>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex justify-between items-center">
            <TabsList className="grid w-fit grid-cols-2">
              <TabsTrigger value="integration" className="flex items-center space-x-2">
                <i className="ri-links-line"></i>
                <span>Integration Methods</span>
              </TabsTrigger>
              <TabsTrigger value="manual" className="flex items-center space-x-2">
                <i className="ri-hand-coin-line"></i>
                <span>Manual Methods</span>
              </TabsTrigger>
            </TabsList>

            {activeTab === "manual" && (
              <Button onClick={() => setIsManualDialogOpen(true)}>
                <i className="ri-add-line mr-2"></i>
                Add Manual Method
              </Button>
            )}
          </div>

          <TabsContent value="integration" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <i className="ri-plug-line"></i>
                  <span>Payment Integrations</span>
                </CardTitle>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Connect with popular payment processors to accept online payments
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {integrationProviders.map((provider) => {
                    const existingMethod = integrationMethods.find(m => m.provider === provider.id);
                    return (
                      <IntegrationMethodCard
                        key={provider.id}
                        method={existingMethod}
                        provider={provider}
                        onConfigure={handleConfigureIntegration}
                        onTest={handleTestIntegration}
                        onDisconnect={handleDisconnectIntegration}
                      />
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manual" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <i className="ri-settings-3-line"></i>
                    <span>Manual Payment Methods</span>
                  </div>
                  <Badge variant="outline">
                    {filteredManualMethods.length} methods
                  </Badge>
                </CardTitle>
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative flex-1">
                    <Input
                      type="text"
                      placeholder="Search manual methods..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10"
                    />
                    <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardContent className="p-6">
                          <div className="h-24 bg-gray-200 dark:bg-gray-700 rounded"></div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : filteredManualMethods.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredManualMethods.map((method) => (
                      <ManualMethodCard
                        key={method.id}
                        method={method}
                        onEdit={handleEditManualMethod}
                        onToggleStatus={(id, isActive) => toggleStatusMutation.mutate({ id, isActive })}
                        onDelete={handleDeleteManualMethod}
                        isUpdating={toggleStatusMutation.isPending}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
                      <i className="ri-hand-coin-line text-2xl text-gray-400"></i>
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
                      {search ? "No methods found" : "No manual methods yet"}
                    </h3>
                    <p className="text-gray-600 dark:text-gray-400 mb-4">
                      {search 
                        ? "Try adjusting your search terms" 
                        : "Create your first manual payment method to get started"
                      }
                    </p>
                    {!search && (
                      <Button onClick={() => setIsManualDialogOpen(true)}>
                        <i className="ri-add-line mr-2"></i>
                        Add Manual Method
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <AddManualMethodDialog
          open={isManualDialogOpen}
          onOpenChange={setIsManualDialogOpen}
          onSubmit={(data) => createManualMethodMutation.mutate(data)}
          isLoading={createManualMethodMutation.isPending}
        />
      </main>
    </>
  );
}

