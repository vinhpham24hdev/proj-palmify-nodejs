import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Plus, Search, Edit2, Trash2, Tag, Percent, Gift, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface Discount {
  id: number;
  name: string;
  code: string;
  description?: string;
  type: "amount_off_products" | "buy_x_get_y" | "amount_off_order" | "free_shipping";
  value?: number;
  isPercentage: boolean;
  usageLimit?: number;
  usedCount: number;
  startsAt?: string;
  endsAt?: string;
  isActive: boolean;
  createdAt: string;
}

export default function Discounts() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: discounts = [], isLoading } = useQuery<Discount[]>({
    queryKey: ["/api/discounts"],
  });

  const deleteDiscountMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/discounts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/discounts"] });
      toast({
        title: "Discount deleted",
        description: "Discount has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete discount.",
        variant: "destructive",
      });
    },
  });

  const filteredDiscounts = discounts.filter(discount =>
    discount.name.toLowerCase().includes(search.toLowerCase()) ||
    discount.code.toLowerCase().includes(search.toLowerCase())
  );

  const getDiscountTypeIcon = (type: string) => {
    switch (type) {
      case "amount_off_products":
        return <Tag className="h-4 w-4" />;
      case "buy_x_get_y":
        return <Gift className="h-4 w-4" />;
      case "amount_off_order":
        return <Percent className="h-4 w-4" />;
      case "free_shipping":
        return <Truck className="h-4 w-4" />;
      default:
        return <Tag className="h-4 w-4" />;
    }
  };

  const getDiscountTypeName = (type: string) => {
    switch (type) {
      case "amount_off_products":
        return "Amount off products";
      case "buy_x_get_y":
        return "Buy X get Y";
      case "amount_off_order":
        return "Amount off order";
      case "free_shipping":
        return "Free shipping";
      default:
        return type;
    }
  };

  const getDiscountValue = (discount: Discount) => {
    if (discount.type === "free_shipping") {
      return "Free shipping";
    }
    if (discount.type === "buy_x_get_y") {
      return "Buy X get Y";
    }
    if (discount.value) {
      return discount.isPercentage ? `${discount.value}%` : `$${discount.value.toFixed(2)}`;
    }
    return "—";
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusBadge = (discount: Discount) => {
    const now = new Date();
    const startDate = discount.startsAt ? new Date(discount.startsAt) : null;
    const endDate = discount.endsAt ? new Date(discount.endsAt) : null;

    if (!discount.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }

    if (startDate && startDate > now) {
      return <Badge variant="outline">Scheduled</Badge>;
    }

    if (endDate && endDate < now) {
      return <Badge variant="destructive">Expired</Badge>;
    }

    if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
      return <Badge variant="destructive">Used up</Badge>;
    }

    return <Badge variant="default">Active</Badge>;
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Discounts</h1>
          <p className="text-gray-500 dark:text-gray-400">
            Manage discount codes and promotional offers
          </p>
        </div>
        <Button onClick={() => setLocation("/discounts/add")}>
          <Plus className="h-4 w-4 mr-2" />
          Create discount
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search discounts..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Type</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Code</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Value</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Usage</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Valid</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-500 dark:text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                    </td>
                  </tr>
                ) : filteredDiscounts.length > 0 ? (
                  filteredDiscounts.map((discount) => (
                    <tr key={discount.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2">
                          <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                            {getDiscountTypeIcon(discount.type)}
                          </div>
                          <div>
                            <p className="font-medium">{discount.name}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              {getDiscountTypeName(discount.type)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-sm font-mono">
                          {discount.code}
                        </code>
                      </td>
                      <td className="py-3 px-4 font-medium">
                        {getDiscountValue(discount)}
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm">
                          {discount.usedCount}
                          {discount.usageLimit ? ` / ${discount.usageLimit}` : ''}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {getStatusBadge(discount)}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                        {formatDate(discount.startsAt)} — {formatDate(discount.endsAt)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end space-x-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setLocation(`/discounts/${discount.id}/edit`)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteDiscountMutation.mutate(discount.id)}
                            disabled={deleteDiscountMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-gray-500 dark:text-gray-400">
                      {search ? "No discounts found matching your search" : "No discounts created yet"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}