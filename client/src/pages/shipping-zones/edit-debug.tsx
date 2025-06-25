import { useParams } from "wouter";

export default function EditShippingZoneDebug() {
  const { zoneId } = useParams<{ zoneId: string }>();
  console.log("EditShippingZoneDebug component loaded, zoneId:", zoneId);
  
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-2xl font-bold mb-4 text-green-600">✓ DEBUG: Edit Shipping Zone Working!</h1>
      <div className="bg-green-50 p-4 rounded-lg space-y-2">
        <p className="font-medium">Zone ID from URL: <span className="text-blue-600">{zoneId}</span></p>
        <p className="font-medium">Current path: <span className="text-blue-600">{window.location.pathname}</span></p>
        <p className="font-medium text-green-700">✓ Component loaded successfully!</p>
        <p className="text-sm text-gray-600">Route: /admin/shipping-zones/:zoneId/edit</p>
      </div>
    </div>
  );
}