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
import type { BannerSlide } from "@shared/schema";

export default function BannerSlides() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [slideToDelete, setSlideToDelete] = useState<BannerSlide | null>(null);

  const { data: bannerSlides, isLoading } = useQuery({
    queryKey: ["/api/banner-slides"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await apiRequest("DELETE", `/api/banner-slides/${id}`);
      if (!response.ok) {
        throw new Error("Failed to delete banner slide");
      }
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Banner slide deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides"] });
      setDeleteDialogOpen(false);
      setSlideToDelete(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete banner slide",
        variant: "destructive",
      });
    },
  });

  const handleDeleteClick = (slide: BannerSlide) => {
    setSlideToDelete(slide);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (slideToDelete) {
      deleteMutation.mutate(slideToDelete.id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Banner Slides</h1>
          <p className="text-muted-foreground">
            Manage your homepage banner slides
          </p>
        </div>
        <Link href="/banner-slides/add">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Add Banner Slide
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Banner Slides</CardTitle>
          <CardDescription>
            A list of all your banner slides for the homepage slider
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!bannerSlides || bannerSlides.length === 0 ? (
            <div className="text-center py-12">
              <h3 className="text-lg font-semibold mb-2">No banner slides found</h3>
              <p className="text-muted-foreground mb-4">
                Get started by creating your first banner slide
              </p>
              <Link href="/banner-slides/add">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Banner Slide
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title & Images</TableHead>
                  <TableHead>Banner URL</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Sort Order</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bannerSlides.map((slide: BannerSlide) => (
                  <TableRow key={slide.id}>
                    <TableCell>
                      <div className="flex items-center space-x-4">
                        <div className="flex flex-col space-y-2">
                          <div className="font-medium">{slide.title}</div>
                          <div className="flex items-center space-x-3">
                            <div className="flex flex-col items-center space-y-1">
                              <img
                                src={slide.desktopImageUrl}
                                alt={slide.title}
                                className="w-16 h-10 object-cover rounded border"
                                onError={(e) => {
                                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNDAiIHZpZXdCb3g9IjAgMCA2NCA0MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjQwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yNi42NjY3IDIwSDE5LjMzMzNWMTguNjY2N0gyNi42NjY3VjIwWk0yMi42NjY3IDIzLjMzMzNIMTlWMjJIMjIuNjY2N1YyMy4zMzMzWk0yNi42NjY3IDE2SDE5LjMzMzNWMTQuNjY2N0gyNi42NjY3VjE2WiIgZmlsbD0iIzlDQTNBRiIvPgo8L3N2Zz4K';
                                }}
                              />
                              <span className="text-xs text-muted-foreground">Desktop</span>
                            </div>
                            <div className="flex flex-col items-center space-y-1">
                              <img
                                src={slide.mobileImageUrl}
                                alt={`${slide.title} Mobile`}
                                className="w-12 h-8 object-cover rounded border"
                                onError={(e) => {
                                  e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iMzIiIHZpZXdCb3g9IjAgMCA0OCAzMiIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjQ4IiBoZWlnaHQ9IjMyIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0yMCAxNkgxNFYxNC42NjY3SDIwVjE2Wk0xNy4zMzMzIDE5LjMzMzNIMTRWMThIMTcuMzMzM1YxOS4zMzMzWk0yMCAxMy4zMzMzSDE0VjEySDIwVjEzLjMzMzNaIiBmaWxsPSIjOUNBM0FGIi8+Cjwvc3ZnPgo=';
                                }}
                              />
                              <span className="text-xs text-muted-foreground">Mobile</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {slide.bannerUrl ? (
                        <Button variant="outline" size="sm" asChild>
                          <a href={slide.bannerUrl} target="_blank" rel="noopener noreferrer">
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </a>
                        </Button>
                      ) : (
                        <span className="text-sm text-muted-foreground">No URL</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={slide.isActive ? "default" : "secondary"}>
                        {slide.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm font-medium">{slide.sortOrder || 1}</span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <Link href={`/banner-slides/edit/${slide.id}`}>
                          <Button variant="outline" size="sm">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteClick(slide)}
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
            <DialogTitle>Delete Banner Slide</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{slideToDelete?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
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