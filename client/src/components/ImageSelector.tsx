import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X, Upload, ArrowUpDown, Grid3X3 } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface ImageSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (imageUrl: string) => void;
  selectedImage?: string;
}

interface StorageFile {
  name: string;
  url: string;
  size: number;
  lastModified: string;
}

export function ImageSelector({ open, onOpenChange, onSelect, selectedImage }: ImageSelectorProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [fileSize, setFileSize] = useState("all");
  const [usedIn, setUsedIn] = useState("all");
  const [product, setProduct] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [selectedImageLocal, setSelectedImageLocal] = useState<string | undefined>(selectedImage);
  const { toast } = useToast();

  // Fetch uploaded images from storage
  const { data: images = [], isLoading } = useQuery({
    queryKey: ["/api/storage/images"],
    enabled: open,
  });

  // Filter images based on search and filters
  const filteredImages = images.filter((image: StorageFile) => {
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

        const response = await fetch('/api/upload/product-image', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) {
          throw new Error(`Failed to upload ${file.name}`);
        }

        // Refresh the images list
        // This will be handled by react-query refetch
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
    if (selectedImageLocal) {
      onSelect(selectedImageLocal);
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle>Select image</DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="px-6">
          {/* Search and filters */}
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search files"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">Sort</span>
            </div>
            <Grid3X3 className="w-4 h-4 text-muted-foreground" />
          </div>

          {/* Filter dropdowns */}
          <div className="flex gap-4 mb-6">
            <Select value={fileSize} onValueChange={setFileSize}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="File size" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">File size</SelectItem>
                <SelectItem value="small">Small (&lt; 1MB)</SelectItem>
                <SelectItem value="medium">Medium (1-5MB)</SelectItem>
                <SelectItem value="large">Large (&gt; 5MB)</SelectItem>
              </SelectContent>
            </Select>

            <Select value={usedIn} onValueChange={setUsedIn}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Used in" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Used in</SelectItem>
                <SelectItem value="products">Products</SelectItem>
                <SelectItem value="collections">Collections</SelectItem>
                <SelectItem value="unused">Unused</SelectItem>
              </SelectContent>
            </Select>

            <Select value={product} onValueChange={setProduct}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Product" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Product</SelectItem>
                <SelectItem value="electronics">Electronics</SelectItem>
                <SelectItem value="beauty">Beauty</SelectItem>
                <SelectItem value="accessories">Accessories</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Upload area */}
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 mb-6 text-center">
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              style={{ display: 'none' }}
              id="file-upload"
            />
            <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            <Button
              variant="ghost"
              onClick={() => document.getElementById('file-upload')?.click()}
              className="mb-2"
            >
              Add files
            </Button>
            <p className="text-sm text-muted-foreground">Drag and drop images</p>
          </div>

          {/* Image grid */}
          <div className="grid grid-cols-5 gap-4 mb-6 max-h-96 overflow-y-auto">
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
              filteredImages.map((image: StorageFile) => (
                <div
                  key={image.url}
                  className={`aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                    selectedImageLocal === image.url
                      ? "border-blue-500 ring-2 ring-blue-200"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                  onClick={() => setSelectedImageLocal(image.url)}
                >
                  <img
                    src={image.url}
                    alt={image.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="p-2 bg-white">
                    <p className="text-xs text-gray-600 truncate">{image.name}</p>
                    <p className="text-xs text-gray-400">JPG</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t p-6 flex justify-end gap-3">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleDone} disabled={!selectedImageLocal}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}