import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PaymentMethod } from "@/types";

interface IntegrationMethodCardProps {
  method?: PaymentMethod;
  provider: {
    id: string;
    name: string;
    description: string;
    icon: string;
    logoUrl?: string;
    isAvailable: boolean;
  };
  onConfigure: (provider: string) => void;
  onTest?: (method: PaymentMethod) => void;
  onDisconnect?: (method: PaymentMethod) => void;
}

export function IntegrationMethodCard({ 
  method, 
  provider, 
  onConfigure, 
  onTest, 
  onDisconnect 
}: IntegrationMethodCardProps) {
  const getStatusConfig = () => {
    if (!method) {
      return {
        status: "Configure",
        badge: "Not Connected",
        badgeVariant: "secondary" as const,
        color: "text-blue-600",
        bgColor: "bg-blue-50 dark:bg-blue-900/20",
        icon: "⚙️"
      };
    }
    
    if (!method.isActive) {
      return {
        status: "Disconnected",
        badge: "Disconnected",
        badgeVariant: "destructive" as const,
        color: "text-red-600",
        bgColor: "bg-red-50 dark:bg-red-900/20",
        icon: "❌"
      };
    }
    
    const isTestMode = method.config && 
      typeof method.config === 'object' && 
      'testMode' in method.config && 
      method.config.testMode;
    
    if (isTestMode) {
      return {
        status: "Testing",
        badge: "Test Mode",
        badgeVariant: "secondary" as const,
        color: "text-yellow-600",
        bgColor: "bg-yellow-50 dark:bg-yellow-900/20",
        icon: "🔄"
      };
    }
    
    return {
      status: "Connected",
      badge: "Live",
      badgeVariant: "default" as const,
      color: "text-green-600",
      bgColor: "bg-green-50 dark:bg-green-900/20",
      icon: "✅"
    };
  };

  const statusConfig = getStatusConfig();

  return (
    <Card className="group hover:shadow-md transition-all duration-200 border-2 hover:border-primary/20">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            {provider.logoUrl ? (
              <img 
                src={provider.logoUrl} 
                alt={`${provider.name} logo`}
                className="w-10 h-10 object-contain"
              />
            ) : (
              <div className={`w-10 h-10 rounded-lg ${statusConfig.bgColor} flex items-center justify-center`}>
                <i className={`ri-${provider.icon} text-lg ${statusConfig.color}`}></i>
              </div>
            )}
            <div>
              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{provider.name}</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">{provider.description}</p>
            </div>
          </div>
          <Badge variant={statusConfig.badgeVariant} className="text-xs">
            {statusConfig.icon} {statusConfig.badge}
          </Badge>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600 dark:text-gray-400">
            Status: <span className={statusConfig.color}>{statusConfig.status}</span>
          </div>
          
          <div className="flex space-x-2">
            {!method ? (
              <Button 
                size="sm" 
                onClick={() => onConfigure(provider.id)}
                disabled={!provider.isAvailable}
              >
                <i className="ri-settings-line mr-1"></i>
                Configure
              </Button>
            ) : (
              <>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => onConfigure(provider.id)}
                >
                  <i className="ri-settings-line mr-1"></i>
                  Settings
                </Button>
                {onTest && method.isActive && (
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => onTest(method)}
                  >
                    <i className="ri-test-tube-line mr-1"></i>
                    Test
                  </Button>
                )}
                {onDisconnect && (
                  <Button 
                    size="sm" 
                    variant="destructive"
                    onClick={() => onDisconnect(method)}
                  >
                    <i className="ri-link-unlink mr-1"></i>
                    Disconnect
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {method && method.config && typeof method.config === 'object' && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {Object.entries(method.config).map(([key, value]) => (
                <div key={key} className="flex justify-between">
                  <span className="capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</span>
                  <span className="font-mono">
                    {key.toLowerCase().includes('secret') || key.toLowerCase().includes('key') 
                      ? '••••••••' 
                      : String(value)
                    }
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}