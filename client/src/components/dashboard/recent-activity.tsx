import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import type { Activity } from "@/types";

export function RecentActivity() {
  const { data: activities, isLoading } = useQuery<Activity[]>({
    queryKey: ["/api/activities"],
  });

  const getActivityIcon = (type: string) => {
    switch (type) {
      case "order_created":
        return "shopping-bag-line";
      case "customer_created":
        return "user-add-line";
      case "order_status_updated":
        return "truck-line";
      case "refund_requested":
        return "refund-2-line";
      case "low_stock_alert":
        return "alert-line";
      default:
        return "file-list-3-line";
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case "order_created":
        return "bg-primary-100 text-primary-600";
      case "customer_created":
        return "bg-green-100 text-green-600";
      case "order_status_updated":
        return "bg-purple-100 text-purple-600";
      case "refund_requested":
        return "bg-yellow-100 text-yellow-600";
      case "low_stock_alert":
        return "bg-red-100 text-red-600";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const activityDate = new Date(date);
    const diffMs = now.getTime() - activityDate.getTime();
    const diffMins = Math.round(diffMs / 60000);
    const diffHours = Math.round(diffMs / 3600000);
    const diffDays = Math.round(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 h-full">
      <h3 className="text-lg font-medium mb-6 dark:text-gray-200">Recent Activity</h3>
      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-start">
              <Skeleton className="h-8 w-8 rounded-full mr-3" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : activities && activities.length > 0 ? (
        <div className="space-y-4">
          {activities.map((activity) => (
            <div key={activity.id} className="flex items-start">
              <div className={`h-8 w-8 rounded-full ${getActivityColor(activity.type)} flex items-center justify-center mr-3`}>
                <i className={`ri-${getActivityIcon(activity.type)}`}></i>
              </div>
              <div>
                <p className="text-sm font-medium dark:text-gray-300">{activity.description}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatTime(activity.createdAt)}</p>
              </div>
            </div>
          ))}
          <button className="w-full mt-4 text-primary-600 text-sm font-medium">
            View all activity
          </button>
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">No recent activity</p>
        </div>
      )}
    </div>
  );
}
