import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import type { NavSection, SidebarNavItem } from "@/types";
import { useTheme } from "@/lib/theme-provider";
import { useAuth } from "@/components/AuthProvider";
import { Moon, Sun, LogOut, User } from "lucide-react";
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

// Logout button component
function LogoutButton() {
  const { logout, user } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      console.log('Starting logout process');
      
      // Clear all possible storage locations
      localStorage.clear();
      sessionStorage.clear();
      
      // Clear Supabase auth
      await logout();
      
      console.log('Logout completed, forcing full reload');
      // Force complete browser reload to clear all state
      window.location.replace('/');
    } catch (error) {
      console.error('Logout error:', error);
      // Still clear storage and reload even if logout fails
      localStorage.clear();
      sessionStorage.clear();
      window.location.replace('/');
    }
  };

  return (
    <button
      onClick={handleLogout}
      disabled={isLoggingOut}
      className="w-full flex items-center px-6 py-3 text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50"
    >
      <LogOut className="mr-3 h-5 w-5" />
      <span>{isLoggingOut ? 'Signing Out...' : 'Sign Out'}</span>
    </button>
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
        
        {/* Bottom Settings Link */}
        <div className="mt-auto pt-6 border-t border-gray-200 dark:border-gray-700">
          <div className="px-4 mb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider dark:text-gray-400">
            System
          </div>
          <CustomNavLink 
            href="/admin/system-health" 
            icon="activity-line" 
            title="System Health" 
          />
          <CustomNavLink 
            href="/admin/settings" 
            icon="settings-line" 
            title="Settings" 
          />
          <LogoutButton />
        </div>
      </nav>
    </div>
  );
}