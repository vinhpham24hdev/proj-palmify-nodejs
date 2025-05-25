import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import type { NavSection, SidebarNavItem } from "@/types";
import { useTheme } from "@/lib/theme-provider";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

// MobileNavItem component for navigation links
function MobileNavItem({ href, icon, title, onClick }: { 
  href: string; 
  icon: string; 
  title: string; 
  onClick: () => void;
}) {
  const [location] = useLocation();
  const isActive = location === href;
  
  return (
    <Link 
      href={href}
      onClick={onClick}
      className={cn(
        "flex items-center px-6 py-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700",
        isActive && "bg-primary-50 text-primary-700 border-l-3 border-primary-500 font-medium dark:bg-gray-700 dark:text-primary-400"
      )}
    >
      <i className={`ri-${icon} mr-3 text-xl`}></i>
      <span>{title}</span>
    </Link>
  );
}

// Component for a navigation item with children (mobile)
function MobileNavItemWithChildren({ item, onClick }: { 
  item: SidebarNavItem; 
  onClick: () => void;
}) {
  const [location, navigate] = useLocation();
  const [isExpanded, setIsExpanded] = useState(location.startsWith(item.href));
  const hasActiveChild = item.children?.some(child => location === child.href);
  
  const handleItemClick = () => {
    // Navigate to the item's route directly
    navigate(item.href);
    // Close the mobile menu
    onClick();
  };
  
  return (
    <div>
      <div className="flex">
        <button 
          onClick={handleItemClick}
          className={cn(
            "flex-grow flex items-center px-6 py-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 text-left",
            location === item.href && "bg-primary-50 text-primary-700 border-l-3 border-primary-500 font-medium dark:bg-gray-700 dark:text-primary-400"
          )}
        >
          <i className={`ri-${item.icon} mr-3 text-xl`}></i>
          <span>{item.title}</span>
        </button>
        <button
          onClick={(e) => {
            e.preventDefault();
            setIsExpanded(!isExpanded);
          }}
          className={cn(
            "px-3 flex items-center justify-center text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700",
            (hasActiveChild || location === item.href) && "bg-primary-50 text-primary-700 dark:bg-gray-700 dark:text-primary-400"
          )}
        >
          <i className={`ri-arrow-${isExpanded ? 'down' : 'right'}-s-line`}></i>
        </button>
      </div>
      
      {isExpanded && item.children && (
        <div className="pl-4 border-l border-gray-200 dark:border-gray-700 ml-6">
          {item.children.map((child, index) => (
            <MobileNavItem
              key={index}
              href={child.href}
              icon={child.icon}
              title={child.title}
              onClick={onClick}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface MobileSidebarProps {
  sections: NavSection[];
}

export function MobileSidebar({ sections }: MobileSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  // Close sidebar when screen size changes to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden bg-white dark:bg-gray-800 px-4 py-3 flex items-center justify-between shadow">
        <div className="flex items-center">
          <button 
            onClick={() => setIsOpen(true)}
            className="mr-2"
            aria-label="Open menu"
          >
            <i className="ri-menu-line text-2xl dark:text-gray-200"></i>
          </button>
          <h1 className="text-xl font-semibold dark:text-gray-200">E-commerce Admin</h1>
        </div>
        <div className="flex items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="Toggle theme"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" />
            ) : (
              <Sun className="h-4 w-4" />
            )}
          </Button>
          <div className="ml-2 h-8 w-8 rounded-full bg-primary-500 text-white flex items-center justify-center">
            <span>JD</span>
          </div>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setIsOpen(false)}
        ></div>
      )}

      {/* Mobile Sidebar */}
      <div 
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-200 ease-in-out md:hidden",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Admin Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-800 dark:text-gray-200">E-commerce Admin</h1>
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Close menu"
          >
            <i className="ri-close-line text-xl dark:text-gray-200"></i>
          </button>
        </div>
        
        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-4">
          {sections.map((section, index) => (
            <div key={index}>
              <div className="px-4 mb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
                {section.title}
              </div>
              {section.items.map((item, itemIndex) => (
                item.children ? (
                  <MobileNavItemWithChildren 
                    key={itemIndex} 
                    item={item} 
                    onClick={() => setIsOpen(false)} 
                  />
                ) : (
                  <MobileNavItem
                    key={itemIndex}
                    href={item.href}
                    icon={item.icon}
                    title={item.title}
                    onClick={() => setIsOpen(false)}
                  />
                )
              ))}
            </div>
          ))}
        </nav>
        
        {/* User Profile Section */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center">
            <div className="h-10 w-10 rounded-full bg-primary-500 text-white flex items-center justify-center">
              <span>JD</span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">John Doe</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Admin</p>
            </div>
            <button className="ml-auto p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
              <i className="ri-logout-box-r-line text-lg text-gray-500 dark:text-gray-400"></i>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}