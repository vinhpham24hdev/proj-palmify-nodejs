import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { 
  Menu, 
  Home, 
  ShoppingBag, 
  Heart, 
  User, 
  LogOut, 
  ShoppingCart,
  Search,
  Globe,
  Info,
  Users,
  Compass,
  Tag,
  Grid3X3,
  ChevronRight,
  ChevronDown
} from 'lucide-react';
import { useLocation } from 'wouter';
import { useQuery } from '@tanstack/react-query';
import { Category } from '@shared/schema';

interface MobileMenuProps {
  customer?: any;
  cartCount?: number;
  onLogout?: () => void;
}

// Helper function to organize categories into tree structure
const organizeCategoriesTree = (categories: Category[]) => {
  const categoryMap = new Map<number, Category & { children: Category[] }>();
  const rootCategories: (Category & { children: Category[] })[] = [];

  // Initialize all categories with empty children array
  categories.forEach(category => {
    categoryMap.set(category.id, { ...category, children: [] });
  });

  // Build tree structure
  categories.forEach(category => {
    const categoryWithChildren = categoryMap.get(category.id)!;
    
    if (category.parentId === null) {
      rootCategories.push(categoryWithChildren);
    } else {
      const parent = categoryMap.get(category.parentId);
      if (parent) {
        parent.children.push(categoryWithChildren);
      }
    }
  });

  return rootCategories;
};

// Component for rendering category tree node
const CategoryTreeNode = ({ 
  category, 
  level = 0, 
  onNavigate 
}: { 
  category: Category & { children: Category[] }; 
  level?: number; 
  onNavigate: (path: string) => void; 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = category.children.length > 0;
  const paddingLeft = level * 12; // Indent for nested levels

  return (
    <div>
      {hasChildren ? (
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start h-10 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-800"
              style={{ paddingLeft: `${16 + paddingLeft}px` }}
            >
              <Tag className="h-4 w-4 mr-3 flex-shrink-0" />
              <span className="truncate flex-1">{category.name}</span>
              {isOpen ? (
                <ChevronDown className="h-4 w-4 ml-2 flex-shrink-0" />
              ) : (
                <ChevronRight className="h-4 w-4 ml-2 flex-shrink-0" />
              )}
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="space-y-1">
              {/* Parent category link */}
              <Button
                variant="ghost"
                className="w-full justify-start h-9 text-left text-xs text-gray-600 dark:text-gray-400"
                style={{ paddingLeft: `${28 + paddingLeft}px` }}
                onClick={() => onNavigate(`/shop?category=${category.id}`)}
              >
                All {category.name}
              </Button>
              {/* Child categories */}
              {category.children.map((child) => (
                <CategoryTreeNode
                  key={child.id}
                  category={child}
                  level={level + 1}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </CollapsibleContent>
        </Collapsible>
      ) : (
        <Button
          variant="ghost"
          className="w-full justify-start h-10 text-left text-sm"
          style={{ paddingLeft: `${16 + paddingLeft}px` }}
          onClick={() => onNavigate(`/shop?category=${category.id}`)}
        >
          <Tag className="h-4 w-4 mr-3 flex-shrink-0" />
          <span className="truncate">{category.name}</span>
        </Button>
      )}
    </div>
  );
};

export default function MobileMenu({ customer, cartCount = 0, onLogout }: MobileMenuProps) {
  const [, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  // Fetch categories and collections
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/shop/categories'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: collections = [] } = useQuery({
    queryKey: ['/api/collections'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Organize categories into tree structure
  const categoryTree = organizeCategoriesTree(categories);

  // Close menu when navigating
  useEffect(() => {
    setIsOpen(false);
  }, []);

  const handleNavigation = (path: string) => {
    setLocation(path);
    setIsOpen(false);
  };

  const handleLogout = () => {
    setIsOpen(false);
    if (onLogout) {
      onLogout();
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="md:hidden">
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 p-0">
        <div className="flex flex-col h-full">
          {/* Header */}
          <SheetHeader className="px-6 py-4 border-b bg-gradient-to-r from-blue-600 to-purple-600 text-white">
            <SheetTitle className="text-white text-left">
              {customer ? (
                <div>
                  <div className="font-semibold">Welcome back!</div>
                  <div className="text-sm opacity-90">{customer.name}</div>
                </div>
              ) : (
                <div className="font-semibold">OLIVE YOUNG</div>
              )}
            </SheetTitle>
            <SheetDescription className="text-white/80 text-left">
              Navigate through our shop and manage your account
            </SheetDescription>
          </SheetHeader>

          {/* Menu Items */}
          <div className="flex-1 py-4">
            <nav className="space-y-1">
              {/* Main Navigation */}
              <div className="px-6 mb-4">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  Shop
                </h3>
                <div className="space-y-1">
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-11 text-left"
                    onClick={() => handleNavigation('/shop')}
                  >
                    <Home className="h-5 w-5 mr-3" />
                    Home
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-11 text-left"
                    onClick={() => handleNavigation('/shop')}
                  >
                    <ShoppingBag className="h-5 w-5 mr-3" />
                    All Products
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-11 text-left relative"
                    onClick={() => handleNavigation('/shop/cart')}
                  >
                    <ShoppingCart className="h-5 w-5 mr-3" />
                    Shopping Cart
                    {cartCount > 0 && (
                      <span className="absolute right-4 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {cartCount}
                      </span>
                    )}
                  </Button>
                  {customer && (
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-11 text-left"
                      onClick={() => handleNavigation('/shop/wishlist')}
                    >
                      <Heart className="h-5 w-5 mr-3" />
                      Wishlist
                    </Button>
                  )}
                </div>
              </div>

              {/* Categories Tree */}
              {categoryTree.length > 0 && (
                <div className="px-6 mb-4">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                    Categories
                  </h3>
                  <div className="space-y-1 max-h-64 overflow-y-auto">
                    {categoryTree.map((category) => (
                      <CategoryTreeNode
                        key={category.id}
                        category={category}
                        onNavigate={handleNavigation}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Collections */}
              {collections.length > 0 && (
                <div className="px-6 mb-4">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                    Collections
                  </h3>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {collections.slice(0, 5).map((collection: any) => (
                      <Button
                        key={collection.id}
                        variant="ghost"
                        className="w-full justify-start h-10 text-left text-sm"
                        onClick={() => handleNavigation(`/shop?collection=${collection.id}`)}
                      >
                        <Grid3X3 className="h-4 w-4 mr-3 flex-shrink-0" />
                        <span className="truncate">{collection.name}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {/* Explore */}
              <div className="px-6 mb-4">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  Explore
                </h3>
                <div className="space-y-1">
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-10 text-left text-sm"
                    onClick={() => handleNavigation('/shop')}
                  >
                    <Compass className="h-4 w-4 mr-3" />
                    Discover
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-10 text-left text-sm"
                    onClick={() => handleNavigation('/shop')}
                  >
                    <Info className="h-4 w-4 mr-3" />
                    Our Values
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full justify-start h-10 text-left text-sm"
                    onClick={() => handleNavigation('/shop')}
                  >
                    <Users className="h-4 w-4 mr-3" />
                    Community
                  </Button>
                </div>
              </div>

              {/* Account Section */}
              <div className="px-6">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-3">
                  Account
                </h3>
                <div className="space-y-1">
                  {customer ? (
                    <>
                      <Button
                        variant="ghost"
                        className="w-full justify-start h-11 text-left"
                        onClick={() => handleNavigation('/shop/account')}
                      >
                        <User className="h-5 w-5 mr-3" />
                        My Account
                      </Button>
                      <Button
                        variant="ghost"
                        className="w-full justify-start h-11 text-left text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                        onClick={handleLogout}
                      >
                        <LogOut className="h-5 w-5 mr-3" />
                        Logout
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="ghost"
                        className="w-full justify-start h-11 text-left"
                        onClick={() => handleNavigation('/shop/login')}
                      >
                        <User className="h-5 w-5 mr-3" />
                        Login
                      </Button>
                      <Button
                        variant="default"
                        className="w-full justify-start h-11 text-left mt-2"
                        onClick={() => handleNavigation('/shop/register')}
                      >
                        <User className="h-5 w-5 mr-3" />
                        Register
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </nav>
          </div>

          {/* Footer */}
          <div className="border-t p-6 bg-gray-50 dark:bg-gray-800">
            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
              <Globe className="h-4 w-4" />
              <span>Language: English</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}