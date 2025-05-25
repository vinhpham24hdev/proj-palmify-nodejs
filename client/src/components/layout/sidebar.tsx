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
  const isActive = location === href || location.startsWith(`${href}/`);
  
  return (
    <Link 
      href={href}
      className={cn(
        "flex items-center px-4 py-2 mx-2 my-0.5 rounded text-gray-700 hover:bg-gray-100 text-sm font-medium dark:text-gray-300 dark:hover:bg-gray-700 transition-colors duration-150",
        isActive && "bg-gray-100 text-primary dark:bg-gray-700 dark:text-primary-400"
      )}
    >
      <i className={`ri-${icon} mr-3 text-lg`}></i>
      <span>{title}</span>
    </Link>
  );
}

// Component for a navigation item with children
function NavItemWithChildren({ item }: { item: SidebarNavItem }) {
  const [location] = useLocation();
  const [isExpanded, setIsExpanded] = useState(location.startsWith(item.href));
  const hasActiveChild = item.children?.some(child => location === child.href);
  
  return (
    <div>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          "w-full flex items-center justify-between px-6 py-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700",
          (hasActiveChild || location === item.href) && "bg-primary-50 text-primary-700 font-medium dark:bg-gray-700 dark:text-primary-400"
        )}
      >
        <div className="flex items-center">
          <i className={`ri-${item.icon} mr-3 text-xl`}></i>
          <span>{item.title}</span>
        </div>
        <i className={`ri-arrow-${isExpanded ? 'down' : 'right'}-s-line`}></i>
      </button>
      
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
    <div className="hidden md:flex flex-col w-64 bg-gray-50 border-r border-gray-200 dark:bg-gray-900 dark:border-gray-800">
      {/* Admin Header */}
      <div className="px-4 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center">
        <h1 className="text-lg font-semibold text-primary dark:text-gray-100">E-commerce Admin</h1>
      </div>
      
      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-4">
        {sections.map((section, index) => (
          <div key={index} className="mb-6">
            <div className="px-6 mb-2 text-xs font-medium text-gray-500 dark:text-gray-400">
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
        
        {/* Bottom Settings Link */}
        <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-800">
          <div className="px-6 mb-2 text-xs font-medium text-gray-500 dark:text-gray-400">
            System
          </div>
          <CustomNavLink 
            href="/settings" 
            icon="settings-line" 
            title="Settings" 
          />
          
          {/* Theme Toggle */}
          <div className="px-4 mt-4 flex justify-center">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="w-full"
            >
              {theme === "dark" ? (
                <div className="flex items-center">
                  <Sun className="h-4 w-4 mr-2" />
                  <span>Light Mode</span>
                </div>
              ) : (
                <div className="flex items-center">
                  <Moon className="h-4 w-4 mr-2" />
                  <span>Dark Mode</span>
                </div>
              )}
            </Button>
          </div>
        </div>
      </nav>
    </div>
  );
}