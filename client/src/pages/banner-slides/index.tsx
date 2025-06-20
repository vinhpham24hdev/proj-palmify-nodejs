import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Plus, Edit, Trash2, Image, Eye, EyeOff, ArrowUp, ArrowDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { BannerSlide } from "@shared/schema";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function BannerSlidesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: slides = [], isLoading } = useQuery<BannerSlide[]>({
    queryKey: ["/api/banner-slides"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/banner-slides/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides"] });
      toast({
        title: "Success",
        description: "Banner slide deleted successfully",
      });
      setDeleteId(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete banner slide",
        variant: "destructive",
      });
    },
  });

  const updateSortOrderMutation = useMutation({
    mutationFn: async ({ id, sortOrder }: { id: number; sortOrder: number }) => {
      await apiRequest("PATCH", `/api/banner-slides/${id}`, { sortOrder });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/banner-slides"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update slide order",
        variant: "destructive",
      });
    },
  });

  const handleDelete = (id: number) => {
    setDeleteId(id);
  };

  const confirmDelete = () => {
    if (deleteId) {
      deleteMutation.mutate(deleteId);
    }
  };

  const moveSildeUp = (slide: BannerSlide, index: number) => {
    if (index === 0) return;
    const prevSlide = slides[index - 1];
    updateSortOrderMutation.mutate({ id: slide.id, sortOrder: prevSlide.sortOrder });
    updateSortOrderMutation.mutate({ id: prevSlide.id, sortOrder: slide.sortOrder });
  };

  const moveSlideDown = (slide: BannerSlide, index: number) => {
    if (index === slides.length - 1) return;
    const nextSlide = slides[index + 1];
    updateSortOrderMutation.mutate({ id: slide.id, sortOrder: nextSlide.sortOrder });
    updateSortOrderMutation.mutate({ id: nextSlide.id, sortOrder: slide.sortOrder });
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Banner Slides</h1>
          <p className="text-muted-foreground">
            Manage banner slides for your shop homepage
          </p>
        </div>
        <Link href="/banner-slides/add">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add Banner Slide
          </Button>
        </Link>
      </div>

      {slides.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Image className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No banner slides</h3>
            <p className="text-muted-foreground text-center mb-4">
              Get started by creating your first banner slide
            </p>
            <Link href="/banner-slides/add">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Add Banner Slide
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {slides.map((slide, index) => (
            <Card key={slide.id}>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  {slide.imageUrl && (
                    <div className="flex-shrink-0">
                      <img
                        src={slide.imageUrl}
                        alt={slide.title}
                        className="w-24 h-16 object-cover rounded-md"
                      />
                    </div>
                  )}
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold truncate">
                          {slide.title}
                        </h3>
                        {slide.subtitle && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {slide.subtitle}
                          </p>
                        )}
                        {slide.description && (
                          <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                            {slide.description}
                          </p>
                        )}
                        
                        <div className="flex items-center gap-2 mt-3">
                          <Badge variant={slide.isActive ? "default" : "secondary"}>
                            {slide.isActive ? (
                              <>
                                <Eye className="w-3 h-3 mr-1" />
                                Active
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3 h-3 mr-1" />
                                Inactive
                              </>
                            )}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Order: {slide.sortOrder}
                          </span>
                          {slide.buttonText && slide.buttonUrl && (
                            <Badge variant="outline">
                              Has Button
                            </Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <div className="flex flex-col gap-1">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => moveSildeUp(slide, index)}
                            disabled={index === 0 || updateSortOrderMutation.isPending}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => moveSlideDown(slide, index)}
                            disabled={index === slides.length - 1 || updateSortOrderMutation.isPending}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        <Link href={`/banner-slides/edit/${slide.id}`}>
                          <Button variant="outline" size="sm">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </Link>
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleDelete(slide.id)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Banner Slide</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete "{slide.title}"? This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={confirmDelete}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                disabled={deleteMutation.isPending}
                              >
                                {deleteMutation.isPending ? "Deleting..." : "Delete"}
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}