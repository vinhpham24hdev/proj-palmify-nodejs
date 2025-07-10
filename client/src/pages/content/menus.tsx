import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Menu, MenuItem } from "@shared/schema";

// Extended menu type with items
interface MenuWithItems extends Menu {
  items?: MenuItem[];
}
import { TrashIcon, Plus, ExternalLink, Menu as MenuIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function MenusPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  // Fetch menus
  const { data: menus = [], isLoading } = useQuery<MenuWithItems[]>({
    queryKey: ["/api/menus"],
  });

  // Delete menu mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/menus/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
      toast({
        title: "Success",
        description: "Menu deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete menu",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <MenuIcon className="h-6 w-6" />
            <h1 className="text-2xl font-semibold">Menus</h1>
          </div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <MenuIcon className="h-6 w-6" />
          <h1 className="text-2xl font-semibold">Menus</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <ExternalLink className="h-4 w-4 mr-1" />
            URL redirects
          </Button>
          <Button onClick={() => setLocation("/admin/content/menus/create")}>
            Create menu
          </Button>
        </div>
      </div>

      {/* Menu List */}
      <Card>
        <CardContent className="p-0">
          {menus.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <MenuIcon className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2">No menus found</h3>
              <p className="text-sm mb-4">Create your first menu to get started</p>
              <Button onClick={() => setLocation("/admin/content/menus/create")}>
                <Plus className="h-4 w-4 mr-2" />
                Create menu
              </Button>
            </div>
          ) : (
            <div className="divide-y">
              {/* Header */}
              <div className="grid grid-cols-12 gap-4 p-4 text-sm font-medium text-gray-500 bg-gray-50">
                <div className="col-span-4">Menu</div>
                <div className="col-span-6">Menu items</div>
                <div className="col-span-2"></div>
              </div>

              {/* Menu Items */}
              {menus.map((menu) => (
                <div key={menu.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-gray-50">
                  {/* Menu Name */}
                  <div className="col-span-4">
                    <div className="flex flex-col">
                      <Link
                        href={`/admin/content/menus/${menu.id}`}
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        {menu.name}
                      </Link>
                      <div className="text-sm text-gray-500 mt-1">
                        Handle: {menu.handle}
                      </div>
                    </div>
                  </div>

                  {/* Menu Items */}
                  <div className="col-span-6">
                    <div className="text-sm text-gray-600">
                      {menu.items && menu.items.length > 0 ? (
                        <span className="text-gray-900">
                          {menu.items.map(item => item.title).join(", ")}
                        </span>
                      ) : (
                        <span className="text-gray-500 italic">No items configured</span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="col-span-2 flex items-center justify-end gap-2">
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:text-red-800 hover:bg-red-50"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Menu</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{menu.name}"? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(menu.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}