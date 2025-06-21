import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Menu, MenuItem, Collection } from "@shared/schema";
import { Home, Search, Package, FileText, Mail, ShoppingBag, User, Plus, GripVertical, ChevronRight, Trash2 } from "lucide-react";

const menuSchema = z.object({
  name: z.string().min(1, "Menu name is required"),
  handle: z.string().min(1, "Handle is required"),
});

const menuItemSchema = z.object({
  title: z.string().min(1, "Title is required"),
  url: z.string().min(1, "URL is required"),
  sortOrder: z.number().default(0),
  openInNewTab: z.boolean().default(false),
});

type MenuForm = z.infer<typeof menuSchema>;
type MenuItemForm = z.infer<typeof menuItemSchema>;

const linkOptions = [
  { group: "Online store", items: [
    { value: "/", label: "Home page", icon: Home },
    { value: "/search", label: "Search", icon: Search },
    { value: "/collections", label: "Collections", icon: Package },
    { value: "/products", label: "Products", icon: ShoppingBag },
    { value: "/pages", label: "Pages", icon: FileText },
    { value: "/blogs", label: "Blogs", icon: FileText },
    { value: "/policies", label: "Policies", icon: FileText },
  ]},
  { group: "Customer accounts", items: [
    { value: "/account/orders", label: "Orders", icon: Package },
    { value: "/account/profile", label: "Profile", icon: User },
  ]},
];

export default function MenuDetail() {
  const { id } = useParams();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  const { data: menu, isLoading } = useQuery<Menu>({
    queryKey: ["/api/menus", id],
    enabled: !!id,
  });

  const { data: menuItems = [], isLoading: itemsLoading } = useQuery<MenuItem[]>({
    queryKey: [`/api/menus/${id}/items`],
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

  const addMenuItemMutation = useMutation({
    mutationFn: async (data: MenuItemForm) => {
      const response = await apiRequest("POST", `/api/menus/${id}/items`, {
        ...data,
        menuId: Number(id),
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Menu item added",
        description: "The menu item has been added successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/menus/${id}/items`] });
      setShowAddForm(false);
    },
    onError: (error) => {
      toast({
        title: "Failed to add menu item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMenuItemMutation = useMutation({
    mutationFn: async ({ itemId, data }: { itemId: number; data: MenuItemForm }) => {
      const response = await apiRequest("PATCH", `/api/menu-items/${itemId}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Menu item updated",
        description: "The menu item has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/menus/${id}/items`] });
      setEditingItemId(null);
    },
    onError: (error) => {
      toast({
        title: "Failed to update menu item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMenuItemMutation = useMutation({
    mutationFn: async (itemId: number) => {
      await apiRequest("DELETE", `/api/menu-items/${itemId}`);
    },
    onSuccess: () => {
      toast({
        title: "Menu item deleted",
        description: "The menu item has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/menus/${id}/items`] });
    },
    onError: (error) => {
      toast({
        title: "Failed to delete menu item",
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
            <Button size="sm" onClick={() => setShowAddForm(true)} disabled={showAddForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add menu item
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {itemsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <>
                  {menuItems.map((item, index) => (
                    <MenuItemRow
                      key={item.id}
                      item={item}
                      isEditing={editingItemId === item.id}
                      onEdit={() => setEditingItemId(item.id)}
                      onSave={(data) => updateMenuItemMutation.mutate({ itemId: item.id, data })}
                      onCancel={() => setEditingItemId(null)}
                      onDelete={() => deleteMenuItemMutation.mutate(item.id)}
                      isPending={updateMenuItemMutation.isPending || deleteMenuItemMutation.isPending}
                    />
                  ))}
                  
                  {showAddForm && (
                    <AddMenuItemForm
                      onSave={(data) => addMenuItemMutation.mutate(data)}
                      onCancel={() => setShowAddForm(false)}
                      isPending={addMenuItemMutation.isPending}
                      sortOrder={menuItems.length}
                    />
                  )}
                  
                  {!showAddForm && (
                    <button 
                      onClick={() => setShowAddForm(true)}
                      className="flex items-center gap-2 p-3 w-full text-left text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg"
                    >
                      <Plus className="h-4 w-4" />
                      Add menu item
                    </button>
                  )}
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// MenuItemRow component for displaying and editing menu items
interface MenuItemRowProps {
  item: MenuItem;
  isEditing: boolean;
  onEdit: () => void;
  onSave: (data: MenuItemForm) => void;
  onCancel: () => void;
  onDelete: () => void;
  isPending: boolean;
}

function MenuItemRow({ item, isEditing, onEdit, onSave, onCancel, onDelete, isPending }: MenuItemRowProps) {
  const form = useForm<MenuItemForm>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      title: item.title,
      url: item.url,
      sortOrder: item.sortOrder,
      openInNewTab: item.openInNewTab,
    },
  });

  const onSubmit = (data: MenuItemForm) => {
    onSave(data);
  };

  if (isEditing) {
    return (
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg bg-gray-50 dark:bg-gray-800">
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter label" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Link</FormLabel>
                  <FormControl>
                    <LinkSelector value={field.value} onChange={field.onChange} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Form>
    );
  }

  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center gap-3">
        <GripVertical className="h-4 w-4 text-gray-400" />
        <div>
          <div className="font-medium">{item.title}</div>
          <div className="text-sm text-gray-500">Link</div>
        </div>
      </div>
      <div className="flex items-center space-x-1">
        <Button variant="ghost" size="sm" onClick={onEdit} disabled={isPending}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={isPending}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete menu item</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete "{item.title}"? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction 
                onClick={onDelete}
                className="bg-red-600 hover:bg-red-700 focus:ring-red-600"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

// AddMenuItemForm component for adding new menu items
interface AddMenuItemFormProps {
  onSave: (data: MenuItemForm) => void;
  onCancel: () => void;
  isPending: boolean;
  sortOrder: number;
}

function AddMenuItemForm({ onSave, onCancel, isPending, sortOrder }: AddMenuItemFormProps) {
  const form = useForm<MenuItemForm>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      title: "",
      url: "",
      sortOrder,
      openInNewTab: false,
    },
  });

  const onSubmit = (data: MenuItemForm) => {
    onSave(data);
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 p-4 border rounded-lg bg-blue-50 dark:bg-blue-900/20">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Label</FormLabel>
                <FormControl>
                  <Input placeholder="Enter label" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          
          <FormField
            control={form.control}
            name="url"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Link</FormLabel>
                <FormControl>
                  <LinkSelector value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" disabled={isPending}>
            {isPending ? "Adding..." : "Add menu item"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

// LinkSelector component with dropdown interface
interface LinkSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

function LinkSelector({ value, onChange }: LinkSelectorProps) {
  const { data: collections = [] } = useQuery<Collection[]>({
    queryKey: ["/api/collections"],
  });

  // Create dynamic link options with actual collections data
  const dynamicLinkOptions = [
    { 
      group: "Online store", 
      items: [
        { value: "/", label: "Home page", icon: Home },
        { value: "/search", label: "Search", icon: Search },
        { value: "/products", label: "Products", icon: ShoppingBag },
        { value: "/pages", label: "Pages", icon: FileText },
        { value: "/blogs", label: "Blogs", icon: FileText },
        { value: "/policies", label: "Policies", icon: FileText },
      ]
    },
    ...(collections.length > 0 ? [{
      group: "Collections",
      items: collections.map(collection => ({
        value: `/collections/${collection.id}`,
        label: collection.name,
        icon: Package
      }))
    }] : []),
    { 
      group: "Customer accounts", 
      items: [
        { value: "/account/orders", label: "Orders", icon: Package },
        { value: "/account/profile", label: "Profile", icon: User },
      ]
    },
  ];

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder="Select a link" />
      </SelectTrigger>
      <SelectContent>
        {dynamicLinkOptions.map((group) => (
          <div key={group.group}>
            <div className="px-2 py-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100 bg-gray-100 dark:bg-gray-800">
              {group.group}
            </div>
            {group.items.map((item) => (
              <SelectItem key={item.value} value={item.value} className="pl-8">
                <div className="flex items-center gap-2">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </div>
              </SelectItem>
            ))}
          </div>
        ))}
      </SelectContent>
    </Select>
  );
}