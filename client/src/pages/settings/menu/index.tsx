import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

interface MenuItem {
  id: number;
  menuId: number;
  title: string;
  url: string;
  parentId?: number;
  sortOrder: number;
  isActive: boolean;
  openInNewTab: boolean;
  createdAt: Date;
}

interface Menu {
  id: number;
  name: string;
  handle: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  items: MenuItem[];
}

const menuSchema = z.object({
  name: z.string().min(1, "Menu name is required"),
  handle: z.string().min(1, "Menu handle is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

const menuItemSchema = z.object({
  title: z.string().min(1, "Title is required"),
  url: z.string().min(1, "URL is required"),
  openInNewTab: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

type MenuForm = z.infer<typeof menuSchema>;
type MenuItemForm = z.infer<typeof menuItemSchema>;

export default function MenuSettings() {
  const [isMenuDialogOpen, setIsMenuDialogOpen] = useState(false);
  const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
  const [selectedMenu, setSelectedMenu] = useState<Menu | null>(null);
  const { toast } = useToast();

  const menuForm = useForm<MenuForm>({
    resolver: zodResolver(menuSchema),
    defaultValues: {
      name: "",
      handle: "",
      description: "",
      isActive: true,
    },
  });

  const itemForm = useForm<MenuItemForm>({
    resolver: zodResolver(menuItemSchema),
    defaultValues: {
      title: "",
      url: "",
      openInNewTab: false,
      isActive: true,
    },
  });

  const { data: menus, isLoading } = useQuery<Menu[]>({
    queryKey: ["/api/menus"],
  });

  const createMenuMutation = useMutation({
    mutationFn: async (data: MenuForm) => {
      return apiRequest("POST", "/api/menus", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
      toast({
        title: "Menu created",
        description: "New menu has been created successfully",
      });
      setIsMenuDialogOpen(false);
      menuForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create menu",
        variant: "destructive",
      });
    },
  });

  const createItemMutation = useMutation({
    mutationFn: async (data: MenuItemForm & { menuId: number }) => {
      return apiRequest("POST", `/api/menus/${data.menuId}/items`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
      toast({
        title: "Menu item added",
        description: "New menu item has been added successfully",
      });
      setIsItemDialogOpen(false);
      itemForm.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add menu item",
        variant: "destructive",
      });
    },
  });

  const toggleMenuMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      return apiRequest("PATCH", `/api/menus/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
    },
  });

  const onSubmitMenu = (data: MenuForm) => {
    createMenuMutation.mutate(data);
  };

  const onSubmitItem = (data: MenuItemForm) => {
    if (!selectedMenu) return;
    createItemMutation.mutate({ ...data, menuId: selectedMenu.id });
  };

  const defaultMenus = [
    { name: "Main menu", handle: "main", items: ["Home", "Catalog", "Contact"] },
    { name: "Footer menu", handle: "footer", items: ["Search", "Your privacy choices"] },
    { name: "Customer account main menu", handle: "account", items: ["Shop", "Orders"] },
  ];

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link href="/settings">
            <Button variant="ghost" className="mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Settings
            </Button>
          </Link>
          <div className="flex items-center gap-3 mb-2">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
            <h1 className="text-2xl font-bold">Menus</h1>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Create and manage navigation menus for your store
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline">
            URL redirects
          </Button>
          <Dialog open={isMenuDialogOpen} onOpenChange={setIsMenuDialogOpen}>
            <DialogTrigger asChild>
              <Button>Create menu</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create Menu</DialogTitle>
              </DialogHeader>
              <Form {...menuForm}>
                <form onSubmit={menuForm.handleSubmit(onSubmitMenu)} className="space-y-4">
                  <FormField
                    control={menuForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Menu Name</FormLabel>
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
                  
                  <FormField
                    control={menuForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description (optional)</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Enter description" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={menuForm.control}
                    name="isActive"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                          <FormLabel>Active</FormLabel>
                          <div className="text-sm text-muted-foreground">
                            Enable this menu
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
                      onClick={() => setIsMenuDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createMenuMutation.isPending}>
                      {createMenuMutation.isPending ? "Creating..." : "Create"}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Menu List */}
        <Card>
          <CardHeader>
            <CardTitle>Menu</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {isLoading ? (
                <div className="text-center py-4">Loading menus...</div>
              ) : (
                <>
                  {/* Default menus display */}
                  {defaultMenus.map((menu) => (
                    <div key={menu.handle} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="font-medium">{menu.name}</div>
                        <div className="text-sm text-gray-500">
                          {menu.items.join(", ")}
                        </div>
                      </div>
                      <Button variant="ghost" size="sm">
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 18l6-6-6-6"/>
                        </svg>
                      </Button>
                    </div>
                  ))}
                  
                  {/* Dynamic menus */}
                  {menus?.map((menu) => (
                    <div key={menu.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{menu.name}</span>
                          {!menu.isActive && <Badge variant="secondary">Inactive</Badge>}
                        </div>
                        <div className="text-sm text-gray-500">
                          {menu.items?.map(item => item.title).join(", ") || "No items"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={menu.isActive}
                          onCheckedChange={(checked) => 
                            toggleMenuMutation.mutate({ id: menu.id, isActive: checked })
                          }
                        />
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setSelectedMenu(menu)}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 18l6-6-6-6"/>
                          </svg>
                        </Button>
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>
                {selectedMenu ? `${selectedMenu.name} items` : "Menu items"}
              </CardTitle>
              {selectedMenu && (
                <Dialog open={isItemDialogOpen} onOpenChange={setIsItemDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm">Add item</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Add Menu Item</DialogTitle>
                    </DialogHeader>
                    <Form {...itemForm}>
                      <form onSubmit={itemForm.handleSubmit(onSubmitItem)} className="space-y-4">
                        <FormField
                          control={itemForm.control}
                          name="title"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Title</FormLabel>
                              <FormControl>
                                <Input placeholder="Enter item title" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={itemForm.control}
                          name="url"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>URL</FormLabel>
                              <FormControl>
                                <Input placeholder="/page-url or https://example.com" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={itemForm.control}
                          name="openInNewTab"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                              <div className="space-y-0.5">
                                <FormLabel>Open in new tab</FormLabel>
                                <div className="text-sm text-muted-foreground">
                                  Open link in a new browser tab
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
                            onClick={() => setIsItemDialogOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button type="submit" disabled={createItemMutation.isPending}>
                            {createItemMutation.isPending ? "Adding..." : "Add"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {selectedMenu ? (
              <div className="space-y-2">
                {selectedMenu.items.length > 0 ? (
                  selectedMenu.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2 border rounded">
                      <div>
                        <div className="font-medium">{item.title}</div>
                        <div className="text-sm text-gray-500">{item.url}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.openInNewTab && (
                          <Badge variant="outline" className="text-xs">New tab</Badge>
                        )}
                        <Switch checked={item.isActive} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No menu items yet. Add your first item.
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                Select a menu to view its items
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}