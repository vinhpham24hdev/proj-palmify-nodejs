import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import type { ShippingZone } from "@shared/schema";

export default function SimpleEditShippingZone() {
  const { zoneId } = useParams<{ zoneId: string }>();

  const { data: zone, isLoading } = useQuery<ShippingZone>({
    queryKey: [`/api/shipping-zones/${zoneId}`],
    enabled: !!zoneId,
  });

  if (isLoading) {
    return <div className="container mx-auto py-6">Loading...</div>;
  }

  if (!zone) {
    return <div className="container mx-auto py-6">Zone not found</div>;
  }

  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/shipping-zones">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Shipping Zones
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">Edit Shipping Zone</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Zone Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Zone Name</label>
              <p className="text-lg">{zone.name}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <p>{zone.description || "No description"}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Zone ID</label>
              <p>{zone.id}</p>
            </div>
            <div>
              <label className="text-sm font-medium">Status</label>
              <p>{zone.isActive ? "Active" : "Inactive"}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}