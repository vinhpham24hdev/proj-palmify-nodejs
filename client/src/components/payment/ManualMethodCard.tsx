import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import type { PaymentMethod } from "@/types";

interface ManualMethodCardProps {
  method: PaymentMethod;
  onEdit: (method: PaymentMethod) => void;
  onToggleStatus: (id: number, isActive: boolean) => void;
  onDelete: (method: PaymentMethod) => void;
  isUpdating?: boolean;
}

export function ManualMethodCard({ 
  method, 
  onEdit, 
  onToggleStatus, 
  onDelete, 
  isUpdating = false 
}: ManualMethodCardProps) {
  const getMethodIcon = (iconName: string | null, methodName: string) => {
    if (iconName) return iconName;
    
    // Fallback icon logic based on method name
    const nameLower = methodName.toLowerCase();
    if (nameLower.includes("bank") || nameLower.includes("transfer")) return "bank-line";
    if (nameLower.includes("cash")) return "money-dollar-box-line";
    if (nameLower.includes("check") || nameLower.includes("cheque")) return "file-text-line";
    if (nameLower.includes("credit") || nameLower.includes("store")) return "gift-line";
    if (nameLower.includes("crypto")) return "bit-coin-line";
    if (nameLower.includes("mobile") || nameLower.includes("app")) return "smartphone-line";
    return "wallet-3-line";
  };

  const truncateInstructions = (instructions: string | null, maxLength: number = 100) => {
    if (!instructions) return "No instructions provided";
    if (instructions.length <= maxLength) return instructions;
    return instructions.substring(0, maxLength) + "...";
  };

  return (
    <Card className="group hover:shadow-md transition-all duration-200">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              method.isActive 
                ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' 
                : 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
            }`}>
              <i className={`ri-${getMethodIcon(method.iconName, method.name)} text-lg`}></i>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 dark:text-gray-100 truncate">
                {method.name}
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 truncate">
                {method.description || "Custom payment method"}
              </p>
            </div>
          </div>
          <Badge variant={method.isActive ? "default" : "secondary"} className="text-xs">
            {method.isActive ? "Active" : "Inactive"}
          </Badge>
        </div>

        {method.instructions && (
          <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium">Instructions: </span>
              {truncateInstructions(method.instructions)}
            </p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Switch
              checked={method.isActive}
              onCheckedChange={(checked) => onToggleStatus(method.id, checked)}
              disabled={isUpdating}
            />
            <span className="text-sm text-gray-600 dark:text-gray-400">
              {method.isActive ? "Enabled" : "Disabled"}
            </span>
          </div>
          
          <div className="flex space-x-2">
            <Button 
              size="sm" 
              variant="outline"
              onClick={() => onEdit(method)}
            >
              <i className="ri-edit-line mr-1"></i>
              Edit
            </Button>
            <Button 
              size="sm" 
              variant="destructive"
              onClick={() => onDelete(method)}
            >
              <i className="ri-delete-bin-line mr-1"></i>
              Delete
            </Button>
          </div>
        </div>

        {method.order !== undefined && (
          <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div className="flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
              <span>Checkout Order:</span>
              <span>#{method.order}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}