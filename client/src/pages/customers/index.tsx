import { useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { UserAvatar } from "@/components/layout/user-avatar";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Download, Upload, MoreVertical, ArrowUpDown, ArrowUp, ArrowDown, Crown } from "lucide-react";
import type { Customer, MembershipLevel } from "@shared/schema";

export default function Customers() {
  const [search, setSearch] = useState("");
  const [isImporting, setIsImporting] = useState(false);
  const [sortBy, setSortBy] = useState<string>("lastUpdate");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const { data: customers, isLoading } = useQuery<Customer[]>({
    queryKey: ["/api/customers"],
  });

  // Get membership levels for display
  const { data: membershipLevels = [] } = useQuery<MembershipLevel[]>({
    queryKey: ["/api/membership-levels"],
  });

  // Function to get customer membership level based on total spending
  const getCustomerMembershipLevel = (totalSpent: number): MembershipLevel | null => {
    if (!membershipLevels.length) return null;
    
    // Sort membership levels by minimum spend amount (descending)
    const sortedLevels = [...membershipLevels]
      .filter(level => level.isActive)
      .sort((a, b) => b.minSpendAmount - a.minSpendAmount);
    
    // Find the highest level the customer qualifies for
    return sortedLevels.find(level => totalSpent >= level.minSpendAmount) || null;
  };

  const filteredCustomers = customers?.filter(customer => 
    customer.name.toLowerCase().includes(search.toLowerCase()) ||
    customer.email.toLowerCase().includes(search.toLowerCase())
  );
  
  // Get real customer order data from the API
  const { data: orders = [] } = useQuery({
    queryKey: ["/api/orders"],
  });

  const getCustomerOrderData = (customerId: number) => {
    // Filter orders for this specific customer
    const customerOrders = orders.filter((order: any) => order.customerId === customerId);
    
    const orderCount = customerOrders.length;
    const totalSpent = customerOrders.reduce((sum: number, order: any) => sum + (order.totalAmount || 0), 0);
    
    // Get actual first and last order dates
    const orderDates = customerOrders
      .map((order: any) => new Date(order.createdAt))
      .sort((a: Date, b: Date) => a.getTime() - b.getTime());
    
    const firstOrderDate = orderDates.length > 0 ? orderDates[0] : null;
    const lastOrderDate = orderDates.length > 0 ? orderDates[orderDates.length - 1] : null;
    
    return {
      orderCount,
      totalSpent,
      lastOrderDate,
      firstOrderDate,
      isSubscribed: false // Default to false, would need marketing consent data
    };
  };
  
  // Sort customers based on selected option
  const sortedCustomers = filteredCustomers ? [...filteredCustomers].sort((a, b) => {
    const direction = sortDirection === "asc" ? 1 : -1;
    
    // Get customer order data for sorting
    const aOrderData = getCustomerOrderData(a.id);
    const bOrderData = getCustomerOrderData(b.id);
    
    switch(sortBy) {
      case "lastUpdate":
        return direction * (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case "amountSpent":
        return direction * (bOrderData.totalSpent - aOrderData.totalSpent);
      case "totalOrders":
        return direction * (bOrderData.orderCount - aOrderData.orderCount);
      case "lastOrderDate":
        return direction * (bOrderData.lastOrderDate.getTime() - aOrderData.lastOrderDate.getTime());
      case "firstOrderDate":
        return direction * (bOrderData.firstOrderDate.getTime() - aOrderData.firstOrderDate.getTime());
      case "dateAdded":
        return direction * (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      default:
        return direction * (new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }) : [];
  
  // Toggle sort direction
  const toggleSortDirection = () => {
    setSortDirection(sortDirection === "asc" ? "desc" : "asc");
  };
  
  // Export customers to CSV
  const exportCustomers = () => {
    if (!customers || customers.length === 0) {
      toast({
        title: "No customers to export",
        description: "There are no customers available to export.",
        variant: "destructive",
      });
      return;
    }
    
    // Create CSV header
    const headers = ["Name", "Email", "Phone", "City", "State", "Country", "Created At"];
    
    // Format customer data for CSV
    const csvData = customers.map(customer => [
      customer.name,
      customer.email,
      customer.phone || "",
      customer.city || "",
      customer.state || "",
      customer.country || "",
      new Date(customer.createdAt).toISOString()
    ]);
    
    // Combine headers and data
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `customers-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "Export successful",
      description: `${customers.length} customers exported to CSV.`,
    });
  };
  
  // Trigger file input click
  const handleImportClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  // Handle file import
  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setIsImporting(true);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const csvText = e.target?.result as string;
        const lines = csvText.split('\n');
        
        // Parse CSV header
        const headers = lines[0].split(',').map(header => 
          header.replace(/"/g, '').trim().toLowerCase()
        );
        
        // Check required headers
        const requiredHeaders = ["name", "email"];
        const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
        
        if (missingHeaders.length > 0) {
          throw new Error(`CSV is missing required headers: ${missingHeaders.join(', ')}`);
        }
        
        // Display preview message
        toast({
          title: "CSV parsed successfully",
          description: `Found ${lines.length - 1} customers to import. Note: This is a preview only, actual import functionality will be implemented in a future update.`,
        });
        
        // Reset file input
        if (event.target) {
          event.target.value = '';
        }
      } catch (error) {
        toast({
          title: "Import failed",
          description: error instanceof Error ? error.message : "Failed to parse CSV file",
          variant: "destructive",
        });
      } finally {
        setIsImporting(false);
      }
    };
    
    reader.onerror = () => {
      toast({
        title: "Import failed",
        description: "Failed to read the file",
        variant: "destructive",
      });
      setIsImporting(false);
    };
    
    reader.readAsText(file);
  };

  const formatDate = (dateString: string | Date) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  };

  return (
    <>
      <Header title="Customers" />

      <main className="p-6">
        <Card className="mb-6">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle>Customers</CardTitle>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={exportCustomers}
                disabled={isLoading || !customers || customers.length === 0}
              >
                Export
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleImportClick}
                disabled={isImporting}
              >
                Import
              </Button>
              <Link href="/customers/add">
                <Button size="sm">
                  Add customer
                </Button>
              </Link>
              {/* Hidden file input for import */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileImport}
              />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row justify-between gap-4 mb-6">
              <div className="relative flex-1">
                <Input
                  type="text"
                  placeholder="Search customers..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
                <i className="ri-search-line absolute left-3 top-2.5 text-gray-400"></i>
              </div>
              
              <div className="flex items-center">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="flex items-center gap-1 min-w-[120px]">
                      <span>Sort by</span>
                      {sortDirection === "asc" ? (
                        <ArrowUp className="h-4 w-4" />
                      ) : (
                        <ArrowDown className="h-4 w-4" />
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-56 p-0" align="end">
                    <div className="p-2">
                      <div className="mb-4">
                        <p className="font-medium text-sm mb-2">Sort by</p>
                        <RadioGroup value={sortBy} onValueChange={setSortBy}>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="lastUpdate" id="lastUpdate" />
                            <Label htmlFor="lastUpdate">Last update</Label>
                          </div>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="amountSpent" id="amountSpent" />
                            <Label htmlFor="amountSpent">Amount spent</Label>
                          </div>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="totalOrders" id="totalOrders" />
                            <Label htmlFor="totalOrders">Total orders</Label>
                          </div>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="lastOrderDate" id="lastOrderDate" />
                            <Label htmlFor="lastOrderDate">Last order date</Label>
                          </div>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="firstOrderDate" id="firstOrderDate" />
                            <Label htmlFor="firstOrderDate">First order date</Label>
                          </div>
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="dateAdded" id="dateAdded" />
                            <Label htmlFor="dateAdded">Date added as customer</Label>
                          </div>

                        </RadioGroup>
                      </div>
                      <div>
                        <p className="font-medium text-sm mb-2">Direction</p>
                        <RadioGroup 
                          value={sortDirection} 
                          onValueChange={(value) => setSortDirection(value as "asc" | "desc")}
                        >
                          <div className="flex items-center space-x-2 mb-2">
                            <RadioGroupItem value="desc" id="desc" />
                            <Label htmlFor="desc">Newest to oldest</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="asc" id="asc" />
                            <Label htmlFor="asc">Oldest to newest</Label>
                          </div>
                        </RadioGroup>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-800">
                  <tr>
                    <th scope="col" className="pl-4 pr-6 py-3 text-left">
                      <div className="flex items-center gap-2">
                        <input type="checkbox" className="rounded border-gray-300 dark:border-gray-600" />
                        <span className="text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                          Customer name
                        </span>
                      </div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Email subscription</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Location</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Membership Level</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Orders</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">Amount spent</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                  {isLoading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index}>
                        <td className="pl-4 pr-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <Skeleton className="h-4 w-4 rounded" />
                            <Skeleton className="h-5 w-32" />
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-28" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-32" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-20" />
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Skeleton className="h-5 w-24" />
                        </td>
                      </tr>
                    ))
                  ) : sortedCustomers && sortedCustomers.length > 0 ? (
                    sortedCustomers.map((customer) => (
                      <tr key={customer.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="pl-4 pr-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <input type="checkbox" className="rounded border-gray-300 dark:border-gray-600" />
                            <Link href={`/customers/${customer.id}`}>
                              <span className="text-sm font-medium text-gray-900 dark:text-gray-200 hover:text-primary hover:underline cursor-pointer">{customer.name}</span>
                            </Link>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getCustomerOrderData(customer.id).isSubscribed ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
                              Subscribed
                            </span>
                          ) : (
                            <span className="text-sm text-gray-500 dark:text-gray-400">Not subscribed</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900 dark:text-gray-200">
                            {customer.city || customer.state || customer.country || "—"}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {(() => {
                            const membershipLevel = getCustomerMembershipLevel(getCustomerOrderData(customer.id).totalSpent);
                            return membershipLevel ? (
                              <div className="flex items-center gap-2">
                                <span className="text-yellow-500">
                                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                  </svg>
                                </span>
                                <span 
                                  className="text-sm font-medium"
                                  style={{ color: membershipLevel.levelColor || '#6B7280' }}
                                >
                                  {membershipLevel.levelName}
                                </span>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-500 dark:text-gray-400">No Level</span>
                            );
                          })()}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900 dark:text-gray-200">
                            {getCustomerOrderData(customer.id).orderCount} orders
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-sm text-gray-900 dark:text-gray-200">
                            HK${getCustomerOrderData(customer.id).totalSpent.toFixed(2)}
                          </p>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-gray-500 dark:text-gray-400">
                        {search ? "No customers found matching your search" : "No customers found"}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </main>
    </>
  );
}
