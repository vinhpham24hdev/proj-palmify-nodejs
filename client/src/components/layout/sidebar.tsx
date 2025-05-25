import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import type { NavSection, SidebarNavItem } from "@/types";
import { useTheme } from "@/lib/theme-provider";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";

// Custom NavLink component for desktop sidebar
function CustomNavLink({ href, icon, title }: { href: string; icon: string; title: string }) {
  const [location] = useLocation();
  const isActive = location === href;
  
  return (
    <Link 
      href={href}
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

// Component for a navigation item with children
function NavItemWithChildren({ item }: { item: SidebarNavItem }) {
  const [location, navigate] = useLocation();
  const [isExpanded, setIsExpanded] = useState(location.startsWith(item.href));
  const hasActiveChild = item.children?.some(child => location === child.href);
  
  const handleItemClick = () => {
    // Navigate to the products page directly
    navigate(item.href);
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
          onClick={() => setIsExpanded(!isExpanded)}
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
            <CustomNavLink
              key={index}
              href={child.href}
              icon={child.icon}
              title={child.title}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface SidebarProps {
  sections: NavSection[];
}

export function Sidebar({ sections }: SidebarProps) {
  const { theme, setTheme } = useTheme();

  return (
    <div className="hidden md:flex flex-col w-64 bg-white shadow-lg dark:bg-gray-800 dark:border-r dark:border-gray-700">
      {/* Admin Header */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-xl font-bold text-gray-800 dark:text-gray-200">E-commerce Admin</h1>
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
                <NavItemWithChildren key={itemIndex} item={item} />
              ) : (
                <CustomNavLink
                  key={itemIndex}
                  href={item.href}
                  icon={item.icon}
                  title={item.title}
                />
              )
            ))}
          </div>
        ))}
      </nav>
      
      {/* User Profile Section */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="h-10 w-10 rounded-full bg-primary-500 text-white flex items-center justify-center">
              <span>JD</span>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-800 dark:text-gray-200">John Doe</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">Admin</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              className="h-8 w-8"
              aria-label="Toggle theme"
            >
              {theme === "light" ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </Button>
            <button className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700">
              <i className="ri-logout-box-r-line text-lg text-gray-500 dark:text-gray-400"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}