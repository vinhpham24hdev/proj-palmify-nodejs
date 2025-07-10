import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { insertMenuSchema, Menu } from "@shared/schema";
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  GripVertical, 
  Check,
  Menu as MenuIcon,
  Home,
  Search,
  Tag,
  Package,
  FileText,
  Edit,
  ShoppingCart,
  User,
  ChevronRight
} from "lucide-react";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";

// Menu item interface
interface MenuItem {
  id: string;
  label: string;
  link: string;
}

// Form schema with menu items
const menuFormSchema = insertMenuSchema.extend({
  items: z.array(z.object({
    id: z.string(),
    label: z.string().min(1, "Label is required"),
    link: z.string().min(1, "Link is required"),
  })).default([]),
});

type MenuFormData = z.infer<typeof menuFormSchema>;

interface MenuFormProps {
  menuId?: string;
}

// Link options for the selector
const linkOptions = [
  {
    category: "Online store",
    items: [
      { label: "Home page", value: "/", icon: Home },
      { label: "Search", value: "/search", icon: Search },
      { label: "Collections", value: "/collections", icon: Tag, hasSubmenu: true },
      { label: "Products", value: "/products", icon: Package, hasSubmenu: true },
      { label: "Pages", value: "/pages", icon: FileText, hasSubmenu: true },
      { label: "Blogs", value: "/blogs", icon: Edit, hasSubmenu: true },
      { label: "Blog posts", value: "/blog", icon: Edit, hasSubmenu: true },
      { label: "Policies", value: "/policies", icon: FileText, hasSubmenu: true },
    ]
  },
  {
    category: "Customer accounts",
    items: [
      { label: "Orders", value: "/account/orders", icon: ShoppingCart },
      { label: "Profile", value: "/account/profile", icon: User },
    ]
  }
];

export default function MenuForm({ menuId }: MenuFormProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [openLinkSelector, setOpenLinkSelector] = useState<string | null>(null);
  const isEditing = !!menuId;

  // Generate URL-friendly handle from name
  const generateHandle = (name: string) => {
    return name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  };

  // Generate unique ID for menu items
  const generateItemId = () => {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  };

  // Form setup
  const form = useForm<MenuFormData>({
    resolver: zodResolver(menuFormSchema),
    defaultValues: {
      name: "",
      handle: "",
      description: "",
      position: "main",
      isActive: true,
      items: [],
    },
  });

  // Fetch menu data for editing
  const { data: menu } = useQuery<Menu>({
    queryKey: ["/api/menus", menuId],
    enabled: isEditing,
  });

  // Populate form when editing
  useEffect(() => {
    if (menu && isEditing) {
      form.reset({
        name: menu.name,
        handle: menu.handle,
        description: menu.description || "",
        position: menu.position || "main",
        isActive: menu.isActive,
        items: [],
      });
      // Set menu items if they exist in the menu data
      setMenuItems([]);
    }
  }, [menu, isEditing, form]);

  // Auto-generate handle from name
  const watchedName = form.watch("name");
  useEffect(() => {
    if (watchedName && !isEditing) {
      const handle = generateHandle(watchedName);
      form.setValue("handle", handle);
    }
  }, [watchedName, isEditing, form]);

  // Create/Update mutation
  const saveMutation = useMutation({
    mutationFn: async (data: MenuFormData) => {
      const menuData = {
        name: data.name,
        handle: data.handle,
        description: data.description,
        position: data.position,
        isActive: data.isActive,
      };

      if (isEditing) {
        return apiRequest(`/api/menus/${menuId}`, "PUT", menuData);
      } else {
        return apiRequest("/api/menus", "POST", menuData);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/menus"] });
      toast({
        title: "Success",
        description: `Menu ${isEditing ? "updated" : "created"} successfully`,
      });
      setLocation("/admin/content/menus");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || `Failed to ${isEditing ? "update" : "create"} menu`,
        variant: "destructive",
      });
    },
  });

  // Add menu item
  const addMenuItem = () => {
    const newItem: MenuItem = {
      id: generateItemId(),
      label: "",
      link: "",
    };
    setMenuItems([...menuItems, newItem]);
  };

  // Remove menu item
  const removeMenuItem = (id: string) => {
    setMenuItems(menuItems.filter(item => item.id !== id));
  };

  // Update menu item
  const updateMenuItem = (id: string, field: keyof MenuItem, value: string) => {
    setMenuItems(menuItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  // Submit handler
  const onSubmit = (data: MenuFormData) => {
    const formData = {
      ...data,
      items: menuItems,
    };
    saveMutation.mutate(formData);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => setLocation("/admin/content/menus")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-2">
          <MenuIcon className="h-6 w-6" />
          <h1 className="text-2xl font-semibold">
            {isEditing ? "Edit menu" : "Add menu"}
          </h1>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                {/* Name */}
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. Sidebar menu" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Handle */}
                <FormField
                  control={form.control}
                  name="handle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Handle</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="sidebar-menu"
                          {...field}
                          className="font-mono text-sm"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Description */}
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Brief description of this menu"
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Position */}
                <FormField
                  control={form.control}
                  name="position"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Position</FormLabel>
                      <FormControl>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select menu position" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="main">Main</SelectItem>
                            <SelectItem value="secondary">Secondary</SelectItem>
                            <SelectItem value="footer">Footer</SelectItem>
                            <SelectItem value="top">Top</SelectItem>
                          </SelectContent>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Menu Items */}
          <Card>
            <CardHeader>
              <CardTitle>Menu items</CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="space-y-4">
                {menuItems.map((item, index) => (
                  <div key={item.id} className="flex items-center gap-3 p-4 border rounded-lg">
                    <GripVertical className="h-4 w-4 text-gray-400" />
                    
                    <div className="flex-1 grid grid-cols-2 gap-3">
                      <div>
                        <Label className="text-sm font-medium">Label</Label>
                        <Input
                          placeholder="e.g. About us"
                          value={item.label}
                          onChange={(e) => updateMenuItem(item.id, "label", e.target.value)}
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Link</Label>
                        <Popover 
                          open={openLinkSelector === item.id} 
                          onOpenChange={(open) => setOpenLinkSelector(open ? item.id : null)}
                        >
                          <PopoverTrigger asChild>
                            <Input
                              placeholder="Search or paste link"
                              value={item.link}
                              onChange={(e) => updateMenuItem(item.id, "link", e.target.value)}
                              className="mt-1 cursor-pointer"
                              onFocus={() => setOpenLinkSelector(item.id)}
                            />
                          </PopoverTrigger>
                          <PopoverContent className="w-64 p-0" align="start">
                            <Command>
                              <CommandInput placeholder="Search links..." />
                              <CommandList>
                                <CommandEmpty>No links found.</CommandEmpty>
                                {linkOptions.map((category) => (
                                  <CommandGroup key={category.category} heading={category.category}>
                                    {category.items.map((link) => {
                                      const IconComponent = link.icon;
                                      return (
                                        <CommandItem
                                          key={link.value}
                                          value={link.label}
                                          onSelect={() => {
                                            updateMenuItem(item.id, "link", link.value);
                                            if (!item.label) {
                                              updateMenuItem(item.id, "label", link.label);
                                            }
                                            setOpenLinkSelector(null);
                                          }}
                                          className="flex items-center justify-between"
                                        >
                                          <div className="flex items-center gap-2">
                                            <IconComponent className="h-4 w-4" />
                                            <span>{link.label}</span>
                                          </div>
                                          {link.hasSubmenu && (
                                            <ChevronRight className="h-3 w-3 text-gray-400" />
                                          )}
                                        </CommandItem>
                                      );
                                    })}
                                  </CommandGroup>
                                ))}
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.label && item.link && (
                        <div className="flex items-center justify-center w-6 h-6 bg-green-100 rounded-full">
                          <Check className="h-3 w-3 text-green-600" />
                        </div>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMenuItem(item.id)}
                        className="text-red-600 hover:text-red-800 hover:bg-red-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}

                {/* Add Menu Item Button */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={addMenuItem}
                  className="w-full"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add menu item
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/admin/content/menus")}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={saveMutation.isPending}
              className="bg-gray-900 hover:bg-gray-800 text-white"
            >
              {saveMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}