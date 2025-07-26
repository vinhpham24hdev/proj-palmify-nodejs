import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Edit, Trash2, Eye } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { PromoBanner } from "@shared/schema";

export default function PromoBanners() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState<PromoBanner | null>(null);

  const { data: promoBanners, isLoading } = useQuery({
    queryKey: ["/api/promo-banners"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/promo-banners/${id}`, "DELETE");
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Promo banner deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/promo-banners"] });
      setDeleteDialogOpen(false);
      setBannerToDelete(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete promo banner",
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (banner: PromoBanner) => {
    setBannerToDelete(banner);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (bannerToDelete) {
      deleteMutation.mutate(bannerToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-32">
          <div className="text-lg">Loading promo banners...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Promo Banners</h1>
          <p className="text-muted-foreground">
            Manage your promotional banners for marketing campaigns
          </p>
        </div>
        <Link href="/admin/promo-banners/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Promo Banner
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Promo Banners</CardTitle>
          <CardDescription>
            A list of all your promotional banners for marketing campaigns
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!promoBanners || !Array.isArray(promoBanners) || promoBanners.length === 0 ? (
            <div className="text-center py-12">
              <h3 className="text-lg font-semibold mb-2">No promo banners found</h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first promotional banner
              </p>
              <Link href="/admin/promo-banners/add">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Promo Banner
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title & Images</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Promo Code</TableHead>
                  <TableHead>Banner URL</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sort Order</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.isArray(promoBanners) && promoBanners.map((banner: PromoBanner) => (
                  <TableRow key={banner.id}>
                    <TableCell>
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          <img
                            src={banner.desktopImageUrl}
                            alt={banner.title}
                            className="h-16 w-24 object-cover rounded border"
                          />
                        </div>
                        <div>
                          <div className="font-medium">{banner.title}</div>
                          <div className="text-sm text-muted-foreground">
                            Desktop & Mobile images configured
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        {banner.description ? (
                          <p className="text-sm truncate">{banner.description}</p>
                        ) : (
                          <span className="text-muted-foreground text-sm">No description</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {banner.promoCode ? (
                        <Badge variant="secondary">{banner.promoCode}</Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">No code</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {banner.bannerUrl ? (
                        <a
                          href={banner.bannerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:text-blue-800 text-sm truncate block max-w-xs"
                        >
                          {banner.bannerUrl}
                        </a>
                      ) : (
                        <span className="text-muted-foreground text-sm">No URL</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={banner.isActive ? "default" : "secondary"}>
                        {banner.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm">{banner.sortOrder || 0}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {banner.bannerUrl && (
                          <Button
                            variant="ghost"
                            size="sm"
                            asChild
                          >
                            <a
                              href={banner.bannerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Eye className="h-4 w-4" />
                            </a>
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          asChild
                        >
                          <Link href={`/admin/promo-banners/${banner.id}/edit`}>
                            <Edit className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteClick(banner)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Promo Banner</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the promo banner "{bannerToDelete?.title}"? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteConfirm}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}