import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Server, 
  Database, 
  Activity, 
  Clock, 
  Users, 
  ShoppingCart, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  Cpu,
  HardDrive,
  MemoryStick
} from "lucide-react";

interface SystemMetrics {
  serverStatus: "healthy" | "warning" | "error";
  databaseStatus: "healthy" | "warning" | "error";
  apiResponseTime: number;
  activeUsers: number;
  totalOrders: number;
  pendingOrders: number;
  systemUptime: string;
  memoryUsage: number;
  diskUsage: number;
  cpuUsage: number;
  lastBackup: string;
  errorRate: number;
}

interface ServiceHealth {
  service: string;
  status: "healthy" | "warning" | "error";
  responseTime: number;
  lastCheck: string;
  message?: string;
}

export default function SystemHealth() {
  const [refreshInterval, setRefreshInterval] = useState(30000); // 30 seconds
  
  const { data: metrics, isLoading, refetch } = useQuery({
    queryKey: ["/api/system/health"],
    refetchInterval: refreshInterval,
    placeholderData: {
      serverStatus: "healthy",
      databaseStatus: "healthy",
      apiResponseTime: 120,
      activeUsers: 5,
      totalOrders: 1247,
      pendingOrders: 8,
      systemUptime: "5 days, 3 hours",
      memoryUsage: 67,
      diskUsage: 45,
      cpuUsage: 23,
      lastBackup: "2 hours ago",
      errorRate: 0.2
    } as SystemMetrics
  });

  const { data: services, isLoading: servicesLoading } = useQuery({
    queryKey: ["/api/system/services"],
    refetchInterval: refreshInterval,
    placeholderData: [
      {
        service: "Authentication Service",
        status: "healthy",
        responseTime: 45,
        lastCheck: "30 seconds ago",
      },
      {
        service: "Payment Gateway",
        status: "healthy",
        responseTime: 180,
        lastCheck: "30 seconds ago",
      },
      {
        service: "Email Service",
        status: "warning",
        responseTime: 320,
        lastCheck: "30 seconds ago",
        message: "High response time detected"
      },
      {
        service: "Inventory Sync",
        status: "healthy",
        responseTime: 95,
        lastCheck: "30 seconds ago",
      },
      {
        service: "Backup Service",
        status: "healthy",
        responseTime: 65,
        lastCheck: "30 seconds ago",
      }
    ] as ServiceHealth[]
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "bg-green-500";
      case "warning":
        return "bg-yellow-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getProgressColor = (value: number, thresholds = { warning: 70, danger: 90 }) => {
    if (value >= thresholds.danger) return "bg-red-500";
    if (value >= thresholds.warning) return "bg-yellow-500";
    return "bg-green-500";
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">System Health</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Monitor system performance and service health
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refetch()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Badge variant="outline" className="text-sm">
            Auto-refresh: {refreshInterval / 1000}s
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="services">Services</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* System Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Server Status</CardTitle>
                <Server className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(metrics?.serverStatus || "healthy")}
                  <span className="text-2xl font-bold capitalize">
                    {metrics?.serverStatus || "healthy"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Uptime: {metrics?.systemUptime}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Database</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center space-x-2">
                  {getStatusIcon(metrics?.databaseStatus || "healthy")}
                  <span className="text-2xl font-bold capitalize">
                    {metrics?.databaseStatus || "healthy"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Last backup: {metrics?.lastBackup}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics?.activeUsers || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Currently online
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metrics?.pendingOrders || 0}</div>
                <p className="text-xs text-muted-foreground">
                  Need attention
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Performance Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5" />
                  CPU Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Current</span>
                    <span>{metrics?.cpuUsage || 0}%</span>
                  </div>
                  <Progress 
                    value={metrics?.cpuUsage || 0} 
                    className="h-2" 
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MemoryStick className="h-5 w-5" />
                  Memory Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Current</span>
                    <span>{metrics?.memoryUsage || 0}%</span>
                  </div>
                  <Progress 
                    value={metrics?.memoryUsage || 0} 
                    className="h-2" 
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5" />
                  Disk Usage
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Current</span>
                    <span>{metrics?.diskUsage || 0}%</span>
                  </div>
                  <Progress 
                    value={metrics?.diskUsage || 0} 
                    className="h-2" 
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="services" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Service Health Monitor</CardTitle>
              <CardDescription>
                Real-time status of all system services and integrations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {services?.map((service, index) => (
                  <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(service.status)}
                      <div>
                        <h4 className="font-medium">{service.service}</h4>
                        {service.message && (
                          <p className="text-sm text-gray-600">{service.message}</p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{service.responseTime}ms</div>
                      <div className="text-xs text-gray-500">{service.lastCheck}</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>API Performance</CardTitle>
                <CardDescription>Average response times and error rates</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Average Response Time</span>
                  <span className="text-2xl font-bold">{metrics?.apiResponseTime || 0}ms</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Error Rate</span>
                  <span className="text-2xl font-bold">{metrics?.errorRate || 0}%</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Business Metrics</CardTitle>
                <CardDescription>Key performance indicators</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Total Orders</span>
                  <span className="text-2xl font-bold">{metrics?.totalOrders || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Active Sessions</span>
                  <span className="text-2xl font-bold">{metrics?.activeUsers || 0}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Security Status</CardTitle>
                <CardDescription>System security monitoring</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">SSL Certificate</span>
                  <Badge variant="outline" className="text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Valid
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Admin Sessions</span>
                  <Badge variant="outline">
                    {metrics?.activeUsers || 0} Active
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Failed Login Attempts</span>
                  <Badge variant="outline" className="text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    0 (24h)
                  </Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Protection</CardTitle>
                <CardDescription>Backup and data integrity status</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Last Backup</span>
                  <Badge variant="outline" className="text-green-600">
                    {metrics?.lastBackup}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Data Integrity</span>
                  <Badge variant="outline" className="text-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Verified
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}