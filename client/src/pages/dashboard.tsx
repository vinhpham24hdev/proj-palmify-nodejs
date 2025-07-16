import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Header } from "@/components/layout/header";
import { StatsCard } from "@/components/dashboard/stats-card";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { SalesChart } from "@/components/dashboard/sales-chart";
import { RecentOrders } from "@/components/dashboard/recent-orders";
import { TopProducts } from "@/components/dashboard/top-products";
import { InventoryAlerts } from "@/components/dashboard/inventory-alerts";
import type { DashboardStats } from "@/types";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });

  console.log("Dashboard rendering - isLoading:", isLoading, "stats:", stats);

  return (
    <>
      <Header title="Dashboard Overview" />

      <main className="p-6">
        {/* Stats Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center justify-between mb-4">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-10 w-10 rounded-lg" />
                </div>
                <Skeleton className="h-7 w-32 mb-2" />
                <div className="flex items-center mt-2">
                  <Skeleton className="h-4 w-20" />
                </div>
              </div>
            ))
          ) : stats ? (
            <>
              <StatsCard
                title="Total Sales"
                value={new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(stats.totalSales)}
                icon="money-dollar-circle-line"
                change={{ value: "12.5%", isPositive: true }}
              />
              <StatsCard
                title="Orders"
                value={stats.ordersCount}
                icon="shopping-cart-2-line"
                change={{ value: "8.2%", isPositive: true }}
              />
              <StatsCard
                title="Customers"
                value={stats.customersCount}
                icon="user-line"
                change={{ value: "5.3%", isPositive: true }}
              />
              <StatsCard
                title="Low Stock Items"
                value={stats.lowStockCount}
                icon="alert-line"
                change={{ value: `${stats.lowStockCount} items`, isPositive: false }}
                note="need attention"
                iconColor="text-warning-500"
              />
            </>
          ) : null}
        </div>

        {/* Recent Orders and Sales Chart Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2">
            <SalesChart />
          </div>
          <div>
            <RecentActivity />
          </div>
        </div>

        {/* Recent Orders Table Section */}
        <div className="mb-6">
          <RecentOrders />
        </div>

        {/* Top Products and Inventory Alerts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TopProducts />
          <InventoryAlerts />
        </div>
      </main>
    </>
  );
}
