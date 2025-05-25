import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  change?: {
    value: string | number;
    isPositive: boolean;
  };
  note?: string;
  className?: string;
  iconColor?: string;
}

export function StatsCard({
  title,
  value,
  icon,
  change,
  note = "vs last month",
  className,
  iconColor = "text-primary-500",
}: StatsCardProps) {
  return (
    <div className={cn("bg-white dark:bg-gray-800 rounded-lg shadow p-6", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{title}</h3>
        <div className={cn("bg-primary-50 p-2 rounded-lg", iconColor)}>
          <i className={`ri-${icon} text-xl`}></i>
        </div>
      </div>
      <p className="text-2xl font-bold dark:text-gray-200">{value}</p>
      {change && (
        <div className="flex items-center mt-2">
          <span
            className={cn(
              "text-sm flex items-center",
              change.isPositive ? "text-green-500" : "text-red-500"
            )}
          >
            <i className={`ri-arrow-${change.isPositive ? "up" : "down"}-s-line`}></i>{" "}
            {change.value}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">{note}</span>
        </div>
      )}
    </div>
  );
}
