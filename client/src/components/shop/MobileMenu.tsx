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
  Coffee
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
    'Supplements': Pill
  };
  
  const IconComponent = iconMap[name] || Tag;
  
  return (
    <Button
      key={name}
      variant="ghost"
      className="flex flex-col items-center p-3 h-auto text-xs"
      onClick={onClick}
    >
      <IconComponent className="h-6 w-6 mb-1 text-gray-600 dark:text-gray-400" />
      <span className="text-center leading-tight">{name}</span>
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
                Sign In / Sign Up
              </SheetTitle>
              <Button variant="ghost" size="sm" className="p-1">
                <X className="h-5 w-5" />
              </Button>
            </div>
          </SheetHeader>

          {/* Menu Items */}
          <div className="flex-1 overflow-hidden">
            <div className="h-full flex">
              {/* Left Side - Main Navigation */}
              <div className="flex-1 py-4 overflow-y-auto">
                <nav className="space-y-1">
                  {/* Quick Access Menu */}
                  <div className="px-4 space-y-1">
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop/brands')}
                    >
                      Brands
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop?sort=best')}
                    >
                      Best
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop?sort=new')}
                    >
                      New
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop?sale=true')}
                    >
                      Sale
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop/events')}
                    >
                      Events
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop/membership')}
                    >
                      Membership
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium text-pink-500"
                      onClick={() => handleNavigation('/shop/affiliate')}
                    >
                      Affiliate Program
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop?filter=vegan')}
                    >
                      Vegan
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      className="w-full justify-start h-12 text-left font-medium"
                      onClick={() => handleNavigation('/shop?filter=clean')}
                    >
                      Clean Beauty
                      <ChevronRight className="h-4 w-4 ml-auto" />
                    </Button>
                  </div>
                  
                  {/* Featured Brand Section */}
                  <div className="px-4 mt-6">
                    <div className="bg-purple-100 dark:bg-purple-900/20 rounded-lg p-4">
                      <div className="w-16 h-16 bg-purple-200 dark:bg-purple-800 rounded-lg mx-auto mb-3 flex items-center justify-center">
                        <Sparkles className="h-8 w-8 text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="font-semibold text-sm text-center text-gray-900 dark:text-white">
                        BIOHEAL BOH
                      </h3>
                      <p className="text-xs text-center text-gray-600 dark:text-gray-400 mt-1">
                        Super Brand Week
                      </p>
                    </div>
                  </div>
                  
                  {/* Bottom Navigation */}
                  <div className="px-4 mt-6 flex justify-around border-t pt-4">
                    <Button variant="ghost" size="sm" className="flex flex-col items-center p-2">
                      <Home className="h-5 w-5 mb-1" />
                      <span className="text-xs">Home</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="flex flex-col items-center p-2">
                      <User className="h-5 w-5 mb-1" />
                      <span className="text-xs">Customer Service</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="flex flex-col items-center p-2" onClick={() => handleNavigation('/shop/cart')}>
                      <ShoppingCart className="h-5 w-5 mb-1" />
                      <span className="text-xs">Track Orders</span>
                    </Button>
                    <Button variant="ghost" size="sm" className="flex flex-col items-center p-2">
                      <ShoppingBag className="h-5 w-5 mb-1" />
                      <span className="text-xs">Download App</span>
                    </Button>
                  </div>
                </nav>
              </div>

              
              {/* Right Side - Categories with Icons */}
              <div className="w-32 bg-green-50 dark:bg-green-900/10 border-l">
                <div className="py-4 space-y-1 overflow-y-auto h-full">
                  {getCategoryIcon('Skincare', () => handleNavigation('/shop?category=1'))}
                  {getCategoryIcon('Makeup', () => handleNavigation('/shop?category=2'))}
                  {getCategoryIcon('Bath & Body', () => handleNavigation('/shop?category=3'))}
                  {getCategoryIcon('Hair', () => handleNavigation('/shop?category=4'))}
                  {getCategoryIcon('Face Masks', () => handleNavigation('/shop?category=5'))}
                  {getCategoryIcon('Suncare', () => handleNavigation('/shop?category=6'))}
                  {getCategoryIcon('K-Pop', () => handleNavigation('/shop?category=7'))}
                  {getCategoryIcon('Makeup Brush & Tools', () => handleNavigation('/shop?category=8'))}
                  {getCategoryIcon('Accessories', () => handleNavigation('/shop?category=9'))}
                  {getCategoryIcon('Wellness', () => handleNavigation('/shop?category=10'))}
                  {getCategoryIcon('Men\'s Care', () => handleNavigation('/shop?category=11'))}
                  {getCategoryIcon('Supplements', () => handleNavigation('/shop?category=12'))}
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