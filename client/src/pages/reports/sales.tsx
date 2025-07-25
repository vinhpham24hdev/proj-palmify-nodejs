import { Header } from "@/components/layout/header";
import { SalesChart } from "@/components/dashboard/sales-chart";

export default function SalesReports() {
  return (
    <>
      <Header title="Sales Reports" />
      <main className="p-6">
        {/* Sales Overview Chart - Full Width */}
        <div className="mb-6">
          <SalesChart />
        </div>
        
        {/* Additional sales report sections can be added here */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Placeholder for additional reports */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-medium mb-4">Sales by Category</h3>
            <p className="text-gray-600 dark:text-gray-400">Coming soon...</p>
          </div>
          
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h3 className="text-lg font-medium mb-4">Top Performing Products</h3>
            <p className="text-gray-600 dark:text-gray-400">Coming soon...</p>
          </div>
        </div>
      </main>
    </>
  );
}