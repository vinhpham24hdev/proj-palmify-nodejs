import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X, Upload, ArrowUpDown, Grid3X3, ChevronDown, Plus, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/lib/supabase";

interface ImageSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (imageUrls: string[]) => void;
  selectedImages?: string[];
}

interface StorageFile {
  name: string;
  url: string;
  size: number;
  lastModified: string;
}

export function ImageSelector({ open, onOpenChange, onSelect, selectedImages = [] }: ImageSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [fileSize, setFileSize] = useState("all");
  const [usedIn, setUsedIn] = useState("all");
  const [product, setProduct] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedImagesLocal, setSelectedImagesLocal] = useState<string[]>(selectedImages);
  const { toast } = useToast();

  // Sync local state with prop changes
  useEffect(() => {
    setSelectedImagesLocal(selectedImages);
  }, [selectedImages]);

  // Fetch uploaded images from storage
  const { data: images = [], isLoading } = useQuery({
    queryKey: ["/api/storage/images"],
    enabled: open,
  });

  // Filter images based on search and filters
  const filteredImages = (images as StorageFile[])?.filter((image: StorageFile) => {
    if (searchTerm && !image.name.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false;
    }
    return true;
  });

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) {
          toast({
            title: "Invalid file type",
            description: `${file.name} is not an image file`,
            variant: "destructive",
          });
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          toast({
            title: "File too large",
            description: `${file.name} is larger than 5MB`,
            variant: "destructive",
          });
          continue;
        }

        const formData = new FormData();
        formData.append('image', file);

        // Use consistent auth approach from queryClient
        const headers: Record<string, string> = {};
        
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.access_token) {
            headers["Authorization"] = `Bearer ${session.access_token}`;
          }
        } catch (error) {
          console.error('Failed to get Supabase session for upload:', error);
        }

        const response = await fetch('/api/upload/product-image', {
          method: 'POST',
          headers,
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        const result = await response.json();
        const imageUrl = result.url || result.imageUrl;
        
        // Add the new image to selected images for immediate preview
        if (imageUrl) {
          setSelectedImagesLocal(prev => [...prev, imageUrl]);
        }

        // Refresh the images list
        queryClient.invalidateQueries({ queryKey: ["/api/storage/images"] });
      }

      toast({
        title: "Success",
        description: "Images uploaded successfully",
      });
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload images. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleDone = () => {
    if (selectedImagesLocal.length > 0) {
      onSelect(selectedImagesLocal);
    }
    onOpenChange(false);
  };

  const toggleImageSelection = (imageUrl: string) => {
    setSelectedImagesLocal(prev => {
      if (prev.includes(imageUrl)) {
        return prev.filter(url => url !== imageUrl);
      } else {
        return [...prev, imageUrl];
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] p-0 overflow-hidden flex flex-col">
        <DialogHeader className="p-6 pb-4 flex-shrink-0">
          <DialogTitle>Select image</DialogTitle>
        </DialogHeader>

        <div className="px-6 overflow-y-auto flex-1 min-h-0">
          {/* Search and filters */}
          <div className="flex items-center justify-between mb-6 bg-gray-50 rounded-lg p-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search files"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white border-gray-200"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="flex items-center gap-2 px-3 h-9 text-gray-600">
                <ArrowUpDown className="w-4 h-4" />
                <span className="text-sm">Sort</span>
              </Button>
              <Button variant="outline" size="sm" className="flex items-center gap-2 px-3 h-9 text-gray-600">
                <Grid3X3 className="w-4 h-4" />
                <ChevronDown className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Upload area */}
          <div className="border border-dashed border-gray-300 rounded-lg p-8 mb-6 text-center bg-gray-50">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="file-upload"
            />
            <Button
              variant="outline"
              onClick={() => document.getElementById('file-upload')?.click()}
              className="mb-3 text-gray-600 hover:text-gray-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add files
            </Button>
            <p className="text-sm text-gray-500">Drag and drop images</p>
          </div>

          {/* Image grid */}
          <div className="grid grid-cols-5 gap-4 mb-6 max-h-80 overflow-y-auto">
            {isLoading ? (
              // Loading skeletons
              Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="aspect-square bg-gray-200 rounded-lg animate-pulse" />
              ))
            ) : filteredImages.length === 0 ? (
              <div className="col-span-5 text-center py-8 text-muted-foreground">
                No images found
              </div>
            ) : (
              filteredImages.map((image: StorageFile) => {
                const isSelected = selectedImagesLocal.includes(image.url);
                return (
                  <div
                    key={image.url}
                    className={`relative aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                      isSelected
                        ? "border-blue-500 ring-2 ring-blue-200"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => toggleImageSelection(image.url)}
                  >
                    <img
                      src={image.url}
                      alt={image.name}
                      className="w-full h-full object-cover"
                    />
                    <div className={`absolute top-2 right-2 w-5 h-5 rounded-sm flex items-center justify-center ${isSelected ? '' : 'border border-gray-600'}`}>
                      {isSelected ? (
                        <div className="w-full h-full bg-gray-600 rounded-sm flex items-center justify-center">
                          <Check className="w-4 h-4 text-white" />
                        </div>
                      ) : (
                        <div className="w-full h-full bg-white rounded-sm" />
                      )}
                    </div>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent p-2">
                      <p className="text-white text-xs truncate">{image.name}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-6 flex justify-end gap-3 flex-shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleDone} disabled={selectedImagesLocal.length === 0}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}