import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Bell, Plus } from "lucide-react";

export default function PushNotifications() {
  const [, setLocation] = useLocation();
  
  // Debug logging to confirm component is being loaded
  console.log('PushNotifications component loaded successfully');

  // Fetch push notifications
  const { data: notifications, isLoading } = useQuery({
    queryKey: ['/api/push-notifications'],
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "sent":
        return <Badge className="bg-green-100 text-green-800">SENT</Badge>;
      case "scheduled":
        return <Badge className="bg-yellow-100 text-yellow-800">SCHEDULED</Badge>;
      case "draft":
        return <Badge className="bg-red-100 text-red-800">DRAFT</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  // Mock data for demonstration matching your screenshot
  const mockNotifications = [
    {
      id: 1,
      title: "OKINI Owner-2025年4月租金報告延遲",
      status: "sent",
      scheduledDate: "2025-04-30",
      scheduledTime: "17:25"
    },
    {
      id: 2,
      title: "1",
      status: "scheduled",
      scheduledDate: "2200-01-01",
      scheduledTime: "00:00"
    },
    {
      id: 3,
      title: "OKINI Owner-2024年12月租金報告已發送[Archive]",
      status: "draft",
      scheduledDate: "2025-01-30",
      scheduledTime: "11:00"
    },
    {
      id: 4,
      title: "OKINI Owner-2024年12月租金報告延遲",
      status: "scheduled",
      scheduledDate: "2025-01-16",
      scheduledTime: "11:30"
    },
    {
      id: 5,
      title: "OKINI Owner",
      status: "scheduled",
      scheduledDate: "2025-01-06",
      scheduledTime: "12:30"
    }
  ];

  return (
    <div className="p-6 max-w-6xl">
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Bell className="h-5 w-5" />
              <h1 className="text-2xl font-semibold">Push Notification</h1>
            </div>
            <p className="text-sm text-muted-foreground">Push Notification</p>
          </div>
          
          <Button 
            className="bg-slate-800 hover:bg-slate-700 text-white"
            onClick={() => setLocation('/admin/settings/push-notifications/add')}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add New
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockNotifications.map((notification) => (
                <TableRow key={notification.id}>
                  <TableCell className="font-medium">
                    {notification.title}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(notification.status)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {notification.scheduledDate} {notification.scheduledTime}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Rows per page: 5 ▼
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-muted-foreground">1-5 of 7</span>
              <Button variant="outline" size="sm" disabled>
                ◀
              </Button>
              <Button variant="outline" size="sm">
                ▶
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}