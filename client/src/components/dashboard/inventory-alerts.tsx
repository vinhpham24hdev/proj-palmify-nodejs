import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Product } from "@shared/schema";

export function InventoryAlerts() {
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["/api/dashboard/low-stock"],
  });

  const getProductIcon = (category?: string) => {
    switch (category?.toLowerCase()) {
      case "clothing":
        return "t-shirt-line";
      case "electronics":
        return "smartphone-line";
      case "accessories":
        return "watch-line";
      case "home":
        return "home-line";
      default:
        return "shopping-bag-line";
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <CardTitle className="text-lg font-medium">Inventory Alerts</CardTitle>
        <Link href="/products">
          <Button variant="ghost" size="sm" className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">
            View All
          </Button>
        </Link>
      </CardHeader>
      <CardContent className="p-6">
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <li key={index} className="py-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <Skeleton className="h-10 w-10 rounded-md mr-3" />
                    <div>
                      <Skeleton className="h-4 w-32 mb-1" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                  </div>
                  <div className="text-right">
                    <Skeleton className="h-4 w-12 mb-1" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              </li>
            ))
          ) : products && products.length > 0 ? (
            products.map((product) => (
              <li key={product.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`h-10 w-10 rounded-md ${product.stockAvailable <= 5 ? 'bg-red-100 text-red-600 dark:bg-red-900 dark:text-red-400' : 'bg-orange-100 text-orange-600 dark:bg-orange-900 dark:text-orange-400'} flex items-center justify-center mr-3`}>
                    <i className={`ri-${product.stockAvailable <= 5 ? 'error-warning-line' : 'alert-line'} text-xl`}></i>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-200">{product.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">SKU: {product.sku}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-medium ${product.stockAvailable <= 5 ? 'text-red-600 dark:text-red-400' : 'text-orange-600 dark:text-orange-400'}`}>
                    {product.stockAvailable} left
                  </p>
                  <Button variant="link" size="sm" className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 p-0 h-auto">
                    Restock
                  </Button>
                </div>
              </li>
            ))
          ) : (
            <li className="py-6 text-center">
              <p className="text-gray-500 dark:text-gray-400">No inventory alerts</p>
            </li>
          )}
        </ul>
      </CardContent>
    </Card>
  );
}
