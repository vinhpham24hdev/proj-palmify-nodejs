import { Sidebar } from "./sidebar";
import { MobileSidebar } from "./mobile-sidebar";
import { navigationConfig } from "@/lib/navigation";

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200">
      {/* Mobile Sidebar */}
      <MobileSidebar sections={navigationConfig} />
      
      {/* Desktop Sidebar */}
      <Sidebar sections={navigationConfig} />
      
      {/* Main Content Area */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto">
        {children}
      </div>
    </div>
  );
}
