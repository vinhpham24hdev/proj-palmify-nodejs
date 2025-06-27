import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Percent, Receipt, Truck, Gift, ChevronRight, X } from "lucide-react";

interface DiscountTypeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface DiscountTypeOption {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  route: string;
}

const discountTypes: DiscountTypeOption[] = [
  {
    id: "amount_off_products",
    title: "Amount off products",
    description: "Discount specific products or collections of products",
    icon: Percent,
    route: "/admin/discounts/add?type=amount_off_products",
  },
  {
    id: "buy_x_get_y", 
    title: "Buy X get Y",
    description: "Discount specific products when customers buy others",
    icon: Gift,
    route: "/admin/discounts/add?type=buy_x_get_y",
  },
  {
    id: "amount_off_order",
    title: "Amount off order", 
    description: "Discount the total order amount",
    icon: Receipt,
    route: "/admin/discounts/add?type=amount_off_order",
  },
  {
    id: "free_shipping",
    title: "Free shipping",
    description: "Offer free shipping on an order",
    icon: Truck,
    route: "/admin/discounts/add?type=free_shipping",
  },
];

export default function DiscountTypeModal({ open, onOpenChange }: DiscountTypeModalProps) {
  const [, setLocation] = useLocation();

  const handleSelectType = (type: DiscountTypeOption) => {
    onOpenChange(false);
    setLocation(type.route);
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onOpenChange(false);
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="bg-white dark:bg-gray-900 rounded-lg p-6 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            Select discount type
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-6 w-6 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        
        <div className="space-y-2">
          {discountTypes.map((type) => (
            <button
              key={type.id}
              onClick={() => handleSelectType(type)}
              className="w-full flex items-center justify-between p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors group"
            >
              <div className="flex items-center space-x-3">
                <div className="flex-shrink-0">
                  <type.icon className="h-5 w-5 text-gray-600 dark:text-gray-300" />
                </div>
                <div className="text-left">
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {type.title}
                  </h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {type.description}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-300" />
            </button>
          ))}
        </div>
        
        <div className="flex justify-end pt-6">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}