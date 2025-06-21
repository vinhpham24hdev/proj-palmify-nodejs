import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Menu } from "@shared/schema";

const menuSchema = z.object({
  name: z.string().min(1, "Menu name is required"),
  handle: z.string().min(1, "Handle is required"),
});

type MenuForm = z.infer<typeof menuSchema>;

export default function MenuDetail() {
  const { id } = useParams();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  const { data: menu, isLoading } = useQuery<Menu>({
    queryKey: ["/api/menus", id],
    enabled: !!id,
  });

  const menuForm = useForm<MenuForm>({
    resolver: zodResolver(menuSchema),
    defaultValues: {
      name: menu?.name || "",
      handle: menu?.handle || "",
    },
  });

  // Update form when menu data loads
  useEffect(() => {
    if (menu && !isEditing) {
      menuForm.reset({
        name: menu.name,
        handle: menu.handle,
      });
    }
  }, [menu?.id, isEditing]);

  const updateMenuMutation = useMutation({
    mutationFn: async (data: MenuForm) => {
      const response = await apiRequest("PATCH", `/api/menus/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Menu updated",
        description: "The menu has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
      queryClient.invalidateQueries({ queryKey: ["/api/menus", id] });
      setIsEditing(false);
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const duplicateMenuMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/menus", {
        name: `${menu?.name} (Copy)`,
        handle: `${menu?.handle}-copy`,
        description: menu?.description,
        isActive: false,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Menu duplicated",
        description: "The menu has been duplicated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
    },
    onError: (error) => {
      toast({
        title: "Duplication failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmitMenu = (data: MenuForm) => {
    updateMenuMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-64 mb-6"></div>
          <div className="space-y-4">
            <div className="h-32 bg-gray-200 dark:bg-gray-700 rounded"></div>
            <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!menu) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Menu not found</h1>
          <Link href="/settings/menu">
            <Button>Back to Menus</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link href="/settings/menu">
            <Button variant="ghost" className="mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Menus
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <h1 className="text-2xl font-bold">{menu.name}</h1>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline"
            onClick={() => duplicateMenuMutation.mutate()}
            disabled={duplicateMenuMutation.isPending}
          >
            {duplicateMenuMutation.isPending ? "Duplicating..." : "Duplicate"}
          </Button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Menu Details */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Menu Details</CardTitle>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? "Cancel" : "Edit"}
            </Button>
          </CardHeader>
          <CardContent>
            {isEditing ? (
              <Form {...menuForm}>
                <form onSubmit={menuForm.handleSubmit(onSubmitMenu)} className="space-y-4">
                  <FormField
                    control={menuForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter menu name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={menuForm.control}
                    name="handle"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Handle</FormLabel>
                        <FormControl>
                          <Input placeholder="menu-handle" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="flex justify-end space-x-2 pt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsEditing(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateMenuMutation.isPending}>
                      {updateMenuMutation.isPending ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </form>
              </Form>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Name</label>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{menu.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium">Handle</label>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 font-mono">{menu.handle}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Menu Items Section */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Menu Items</CardTitle>
            <Button size="sm">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2">
                <path d="M5 12h14M12 5v14"/>
              </svg>
              Add menu item
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {/* Example menu items - in a real app these would come from an API */}
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                    <rect width="3" height="3" x="9" y="9" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="3" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="15" rx="0.5"/>
                  </svg>
                  <div>
                    <div className="font-medium">Home</div>
                    <div className="text-sm text-gray-500">Link</div>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </Button>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                    <rect width="3" height="3" x="9" y="9" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="3" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="15" rx="0.5"/>
                  </svg>
                  <div>
                    <div className="font-medium">Catalog</div>
                    <div className="text-sm text-gray-500">Link</div>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </Button>
              </div>

              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-400">
                    <rect width="3" height="3" x="9" y="9" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="3" rx="0.5"/>
                    <rect width="3" height="3" x="9" y="15" rx="0.5"/>
                  </svg>
                  <div>
                    <div className="font-medium">Contact</div>
                    <div className="text-sm text-gray-500">Link</div>
                  </div>
                </div>
                <Button variant="ghost" size="sm">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 18l6-6-6-6"/>
                  </svg>
                </Button>
              </div>

              <button className="flex items-center gap-2 p-3 w-full text-left text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M12 5v14"/>
                </svg>
                Add menu item
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}