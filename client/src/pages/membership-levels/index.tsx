import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Star, Award, Crown, Diamond } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { MembershipLevel } from "@shared/schema";
import { MembershipLevelForm } from "./components/MembershipLevelForm";

const iconMap = {
  Star,
  Award,
  Crown,
  Diamond,
};

export default function MembershipLevelsPage() {
  const [selectedLevel, setSelectedLevel] = useState<MembershipLevel | null>(null);
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: levels = [], isLoading } = useQuery({
    queryKey: ["/api/membership-levels"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/membership-levels/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/membership-levels"] });
      toast({
        title: "Success",
        description: "Membership level deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleEdit = (level: MembershipLevel) => {
    setSelectedLevel(level);
    setShowForm(true);
  };

  const handleDelete = async (level: MembershipLevel) => {
    if (confirm(`Are you sure you want to delete the ${level.name} membership level?`)) {
      deleteMutation.mutate(level.id);
    }
  };

  const handleCloseForm = () => {
    setSelectedLevel(null);
    setShowForm(false);
  };

  const getIconComponent = (iconName: string) => {
    const IconComponent = iconMap[iconName as keyof typeof iconMap] || Star;
    return <IconComponent className="h-6 w-6" />;
  };

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return "No limit";
    return `$${amount.toLocaleString()}`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Membership Levels</h1>
          <p className="text-muted-foreground">
            Manage customer membership tiers and benefits
          </p>
        </div>
        <Button onClick={() => setShowForm(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Level
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {levels.map((level: MembershipLevel) => (
          <Card key={level.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div 
                    className="p-2 rounded-lg"
                    style={{ backgroundColor: level.color + '20', color: level.color }}
                  >
                    {getIconComponent(level.icon || 'Star')}
                  </div>
                  <div>
                    <CardTitle className="text-lg">{level.name}</CardTitle>
                    <Badge variant={level.isActive ? "default" : "secondary"}>
                      {level.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
                <div className="flex space-x-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleEdit(level)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(level)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <CardDescription>{level.description}</CardDescription>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Min Spend:</span>
                  <span className="font-medium">{formatCurrency(level.minSpendAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Max Spend:</span>
                  <span className="font-medium">{formatCurrency(level.maxSpendAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Discount:</span>
                  <span className="font-medium text-green-600">{level.discountPercentage}%</span>
                </div>
              </div>

              {level.benefits && level.benefits.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Benefits:</h4>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {level.benefits.slice(0, 3).map((benefit, index) => (
                      <li key={index} className="flex items-start">
                        <span className="mr-1">•</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                    {level.benefits.length > 3 && (
                      <li className="text-xs italic">
                        +{level.benefits.length - 3} more benefits
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {levels.length === 0 && (
        <div className="text-center py-12">
          <div className="mx-auto w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-4">
            <Star className="h-12 w-12 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-semibold mb-2">No membership levels found</h3>
          <p className="text-muted-foreground mb-4">
            Create your first membership level to get started
          </p>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Level
          </Button>
        </div>
      )}

      {showForm && (
        <MembershipLevelForm
          level={selectedLevel}
          onClose={handleCloseForm}
        />
      )}
    </div>
  );
}