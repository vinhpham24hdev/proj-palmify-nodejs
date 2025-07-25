import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Star, Award, Crown, Diamond, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { MembershipLevel } from "@shared/schema";
import { MembershipLevelForm } from "./components/MembershipLevelForm";
import { MembershipSettingsDialog } from "./components/MembershipSettingsDialog";

const iconMap = {
  Star,
  Award,
  Crown,
  Diamond,
};

export default function MembershipLevelsPage() {
  const [selectedLevel, setSelectedLevel] = useState<MembershipLevel | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: levels = [], isLoading } = useQuery({
    queryKey: ["/api/membership-levels"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest(`/api/membership-levels/${id}`, "DELETE");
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
      <div className="p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <Skeleton className="h-8 w-64 mb-2" />
            <Skeleton className="h-4 w-96" />
          </div>
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-24" />
          </div>
        </div>
        
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-40 mb-2" />
            <Skeleton className="h-4 w-80" />
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Level</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Spending Range</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sort Order</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 4 }).map((_, index) => (
                    <TableRow key={index}>
                      <TableCell><Skeleton className="h-16 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-8" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Membership Levels</h1>
          <p className="text-muted-foreground">
            Manage customer membership tiers and benefits
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowSettings(true)}>
            <Settings className="mr-2 h-4 w-4" />
            Settings
          </Button>
          <Button onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Add Level
          </Button>
        </div>
      </div>

      {levels.length === 0 ? (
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
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Membership Levels</CardTitle>
            <CardDescription>
              Manage your customer membership tiers and their benefits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Level</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Spending Range</TableHead>
                    <TableHead>Discount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Sort Order</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {levels.map((level: MembershipLevel) => (
                    <TableRow key={level.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            <div 
                              className="p-2 rounded-lg"
                              style={{ backgroundColor: level.color + '20', color: level.color }}
                            >
                              {getIconComponent(level.icon || 'Star')}
                            </div>
                            <div className="space-y-2">
                              {level.cardImageUrl ? (
                                <img 
                                  src={level.cardImageUrl} 
                                  alt={`${level.name} membership card`}
                                  className="w-20 h-12 object-cover rounded-md border border-gray-200 dark:border-gray-700"
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.style.display = 'none';
                                    target.nextElementSibling?.classList.remove('hidden');
                                  }}
                                />
                              ) : (
                                <div className="flex items-center justify-center w-20 h-12 bg-gray-100 dark:bg-gray-800 rounded-md border border-gray-200 dark:border-gray-700 text-xs text-gray-500">
                                  No card image
                                </div>
                              )}
                              <div className="font-medium">{level.name}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <p className="text-sm text-gray-700 dark:text-gray-300">
                              {level.description}
                            </p>
                            {level.benefits && level.benefits.length > 0 && (
                              <div className="mt-2">
                                <p className="text-xs text-gray-500 font-medium">Benefits:</p>
                                <ul className="text-xs text-gray-500 mt-1">
                                  {level.benefits.slice(0, 2).map((benefit, index) => (
                                    <li key={index} className="flex items-start">
                                      <span className="mr-1">•</span>
                                      <span>{benefit}</span>
                                    </li>
                                  ))}
                                  {level.benefits.length > 2 && (
                                    <li className="text-xs italic">
                                      +{level.benefits.length - 2} more
                                    </li>
                                  )}
                                </ul>
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{formatCurrency(level.minSpendAmount)}</div>
                            <div className="text-gray-500">to {formatCurrency(level.maxSpendAmount)}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-green-600 font-medium">
                            {level.discountPercentage}%
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={level.isActive ? "default" : "secondary"}>
                            {level.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-500">
                            {level.sortOrder}
                          </span>
                        </TableCell>
                        <TableCell>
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
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <MembershipLevelForm
          level={selectedLevel}
          onClose={handleCloseForm}
        />
      )}

      {showSettings && (
        <MembershipSettingsDialog
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}