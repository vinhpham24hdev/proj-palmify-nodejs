import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { type PromoBanner } from "@shared/schema";
import PromoBannerForm from "@/components/PromoBannerForm";

export default function EditPromoBanner() {
  const { id } = useParams<{ id: string }>();

  const { data: banner, isLoading } = useQuery({
    queryKey: ["/api/promo-banners", id],
    queryFn: () => apiRequest(`/api/promo-banners/${id}`, "GET") as Promise<PromoBanner>,
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-32">
          <div className="text-lg">Loading promo banner...</div>
        </div>
      </div>
    );
  }

  if (!banner) {
    return (
      <div className="p-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-2">Promo Banner Not Found</h2>
          <p className="text-muted-foreground mb-4">
            The promo banner you're looking for doesn't exist.
          </p>
          <Link href="/admin/promo-banners">
            <Button>Back to Promo Banners</Button>
          </Link>
        </div>
      </div>
    );
  }

  return <PromoBannerForm mode="edit" banner={banner} bannerId={id} />;
}