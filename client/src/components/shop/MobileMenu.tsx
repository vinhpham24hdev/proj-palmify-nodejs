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
  Tag,
  Grid3X3,
  ChevronRight,
  ChevronDown,
  Award,
  X,
  Zap,
  Star,
  Calendar,
  Users,
  Leaf,
  Sparkles,
  Sun,
  Palette,
  Shirt,
  Scissors,
  Shield,
  Music,
  Dumbbell,
  UserCheck,
  Pill,
  Coffee,
  Package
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

// Helper function to get category icon buttons
const getCategoryIcon = (name: string, onClick: () => void) => {
  const iconMap: Record<string, any> = {
    'Skincare': Sparkles,
    'Makeup': Palette,
    'Bath & Body': Heart,
    'Hair': Scissors,
    'Face Masks': Shield,
    'Suncare': Sun,
    'K-Pop': Music,
    'Makeup Brush & Tools': Tag,
    'Accessories': Award,
    'Wellness': Dumbbell,
    'Men\'s Care': UserCheck,
    'Supplements': Pill,
    'Food & Drink': Coffee,
    'Special Value Sets': Package
  };
  
  const IconComponent = iconMap[name] || Tag;
  
  return (
    <Button
      key={name}
      variant="ghost"
      className="flex flex-col items-center p-2 h-auto text-xs w-full hover:bg-green-100 dark:hover:bg-green-800/20"
      onClick={onClick}
    >
      <IconComponent className="h-5 w-5 mb-1 text-gray-600 dark:text-gray-400" />
      <span className="text-center leading-tight text-[10px] font-medium">{name}</span>
    </Button>
  );
};

export default function MobileMenu({ customer, cartCount = 0, onLogout }: MobileMenuProps) {
  const [, setLocation] = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  // Fetch categories, collections, and brands
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['/api/shop/categories'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: collections = [] } = useQuery({
    queryKey: ['/api/collections'],
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const { data: brands = [] } = useQuery({
    queryKey: ['/api/brands'],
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
          <SheetHeader className="px-6 py-4 border-b bg-white dark:bg-gray-900">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-gray-900 dark:text-white text-left font-semibold text-lg">
                {customer ? `Hello, ${customer.firstName || 'Customer'}` : 'Sign In / Sign Up'}
              </SheetTitle>
              <Button variant="ghost" size="sm" className="p-1" onClick={() => setIsOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <SheetDescription className="sr-only">
              Navigate through the mobile menu to access categories, brands, collections, and account features.
            </SheetDescription>
          </SheetHeader>

          {/* Menu Items */}
          <div className="flex-1 overflow-hidden">
            <div className="h-full flex">
              {/* Left Side - Main Navigation */}
              <div className="flex-1 py-4 overflow-y-auto bg-white dark:bg-gray-900">
                <nav className="space-y-1">
                  {/* Quick Navigation */}
                  <div className="px-4 space-y-1">
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop')}
                    >
                      <Home className="h-5 w-5 mr-3" />
                      Home
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium relative"
                      onClick={() => handleNavigation('/shop/cart')}
                    >
                      <ShoppingCart className="h-5 w-5 mr-3" />
                      Cart
                      {cartCount > 0 && (
                        <span className="absolute right-8 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {cartCount}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    {customer && (
                      <Button
                        variant="ghost"
                        className="w-full justify-start h-12 text-left font-medium"
                        onClick={() => handleNavigation('/shop/wishlist')}
                      >
                        <Heart className="h-5 w-5 mr-3" />
                        Wishlist
                        <ChevronRight className="h-4 w-4 ml-auto" />
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop/membership')}
                    >
                      <Award className="h-5 w-5 mr-3" />
                      Membership
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                  </div>
                  
                  {/* Categories with Subcategories */}
                  {categoryTree.length > 0 && (
                    <div className="px-4 mt-6">
                      <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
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

                  {/* All Collections */}
                  {collections.length > 0 && (
                    <div className="px-4 mt-4">
                      <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                        Collections ({collections.length})
                      </h3>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {collections.slice(0, 3).map((collection: any) => (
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
                        {collections.length > 3 && (
                          <Button
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm text-blue-600 dark:text-blue-400"
                            onClick={() => handleNavigation('/shop/collections')}
                          >
                            <Grid3X3 className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">View All Collections ({collections.length})</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Top Brands */}
                  {brands.length > 0 && (
                    <div className="px-4 mt-4">
                      <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                        Brands ({brands.filter((brand: any) => brand.isActive).length})
                      </h3>
                      <div className="space-y-1 max-h-32 overflow-y-auto">
                        {brands.filter((brand: any) => brand.isActive).slice(0, 5).map((brand: any) => (
                          <Button
                            key={brand.id}
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm"
                            onClick={() => handleNavigation(`/shop?brand=${brand.id}`)}
                          >
                            <Award className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">{brand.name}</span>
                          </Button>
                        ))}
                        {brands.filter((brand: any) => brand.isActive).length > 5 && (
                          <Button
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm text-blue-600 dark:text-blue-400"
                            onClick={() => handleNavigation('/shop/brands')}
                          >
                            <Grid3X3 className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">View All Brands ({brands.filter((brand: any) => brand.isActive).length})</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Account Section */}
                  <div className="px-4 mt-6 border-t pt-4">
                    <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                      Account
                    </h3>
                    <div className="space-y-1">
                      {customer ? (
                        <>
                          <Button
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm"
                            onClick={() => handleNavigation('/shop/account')}
                          >
                            <User className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">My Account</span>
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm text-red-600 dark:text-red-400"
                            onClick={handleLogout}
                          >
                            <LogOut className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">Sign Out</span>
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            className="w-full justify-start h-10 text-left text-sm"
                            onClick={() => handleNavigation('/login')}
                          >
                            <User className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">Sign In</span>
                          </Button>
                          <Button
                            variant="default"
                            className="w-full justify-start h-10 text-left text-sm"
                            onClick={() => handleNavigation('/register')}
                          >
                            <UserCheck className="h-4 w-4 mr-3 flex-shrink-0" />
                            <span className="truncate">Sign Up</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </nav>
              </div>

              
              {/* Right Side - All Categories with Icons */}
              <div className="w-36 bg-green-50 dark:bg-green-900/10 border-l">
                <div className="py-2 px-1">
                  <h4 className="text-xs font-semibold text-gray-600 dark:text-gray-400 text-center mb-2 uppercase tracking-wide">
                    Browse
                  </h4>
                </div>
                <div className="px-1 space-y-1 overflow-y-auto h-full">
                  {categories.map((category) => 
                    getCategoryIcon(category.name, () => handleNavigation(`/shop?category=${category.id}`))
                  )}
                </div>
              </div>


            </div>
          </div>

          {/* Footer */}
          <div className="border-t p-3 bg-gray-50 dark:bg-gray-800">
            <div className="flex items-center justify-center text-xs text-gray-500 dark:text-gray-400">
              <span>© 2025 OLIVE YOUNG</span>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}