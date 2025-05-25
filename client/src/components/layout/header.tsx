import { Input } from "@/components/ui/input";

interface HeaderProps {
  title: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="hidden md:flex items-center justify-between bg-white dark:bg-gray-800 shadow-sm px-6 py-4">
      <div className="flex items-center">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200">{title}</h2>
      </div>
      <div className="flex items-center space-x-4">
        <div className="relative">
          <Input 
            type="text" 
            placeholder="Search..." 
            className="pl-10 pr-4 py-2 w-64" 
          />
          <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
        </div>
        <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 relative">
          <i className="ri-notification-3-line text-xl dark:text-gray-300"></i>
          <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-red-500"></span>
        </button>
        <div className="h-8 w-8 rounded-full bg-primary-500 text-white flex items-center justify-center">
          <span>JD</span>
        </div>
      </div>
    </header>
  );
}
