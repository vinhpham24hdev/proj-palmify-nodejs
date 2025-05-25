import { ChangeEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  onImagesSelected: (images: string[]) => void;
  multiple?: boolean;
  className?: string;
}

export function ImageUploader({ onImagesSelected, multiple = true, className }: ImageUploaderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [recentUploads, setRecentUploads] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mock function to simulate fetching recent uploads
  const loadRecentUploads = () => {
    // In a real application, this would fetch from an API
    const mockRecentUploads: string[] = [];
    setRecentUploads(mockRecentUploads);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    const files = Array.from(e.target.files);
    const newImages: string[] = [];
    
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          newImages.push(event.target.result.toString());
          
          if (newImages.length === files.length) {
            setSelectedImages(prev => multiple ? [...prev, ...newImages] : newImages);
            setIsUploading(false);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
    
    setIsUploading(true);
    const files = Array.from(e.dataTransfer.files).filter(file => file.type.startsWith('image/'));
    const newImages: string[] = [];
    
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          newImages.push(event.target.result.toString());
          
          if (newImages.length === files.length) {
            setSelectedImages(prev => multiple ? [...prev, ...newImages] : newImages);
            setIsUploading(false);
          }
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const selectFromRecent = (image: string) => {
    if (multiple) {
      setSelectedImages(prev => [...prev, image]);
    } else {
      setSelectedImages([image]);
    }
  };

  const handleConfirm = () => {
    onImagesSelected(selectedImages);
    setIsOpen(false);
  };

  const handleCancel = () => {
    setSelectedImages([]);
    setIsOpen(false);
  };

  const openDialog = () => {
    setSelectedImages([]);
    loadRecentUploads();
    setIsOpen(true);
  };

  return (
    <>
      <div 
        className={cn(
          "cursor-pointer border-2 border-dashed rounded-md p-4 hover:border-primary/50 transition-colors", 
          className
        )}
        onClick={openDialog}
      >
        <div className="flex flex-col items-center justify-center text-center p-4 space-y-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm font-medium">Click to select images</p>
          <p className="text-xs text-muted-foreground">PNG, JPG, GIF up to 10MB</p>
        </div>
      </div>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="sm:max-w-[725px]">
          <DialogHeader>
            <DialogTitle>Select image</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex space-x-2">
              <Input 
                type="text" 
                placeholder="Search files" 
                className="max-w-sm"
              />
              <div className="flex items-center space-x-2">
                <span className="text-sm text-muted-foreground">Sort</span>
                <Button variant="outline" size="sm">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                  </svg>
                  Date
                </Button>
              </div>
            </div>

            <div className="flex space-x-4">
              <Button variant="outline" size="sm">File size</Button>
              <Button variant="outline" size="sm">Used in</Button>
              <Button variant="outline" size="sm">Product</Button>
            </div>

            <div 
              className={cn(
                "border-2 border-dashed rounded-md p-8 transition-colors",
                isDragging ? "border-primary bg-primary/5" : "border-gray-300 dark:border-gray-700"
              )}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <div className="flex flex-col items-center justify-center text-center space-y-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <div>
                  <Button 
                    variant="ghost" 
                    className="text-primary hover:text-primary/80 hover:bg-transparent p-0 font-semibold"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Add files
                  </Button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    multiple={multiple}
                    onChange={handleFileChange}
                  />
                  <span className="text-sm text-muted-foreground"> or drag and drop</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, GIF up to 10MB
                </p>
              </div>
            </div>

            {selectedImages.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Selected images ({selectedImages.length})</h3>
                <div className="grid grid-cols-4 gap-4">
                  {selectedImages.map((image, index) => (
                    <div key={index} className="relative aspect-square rounded-md overflow-hidden border group">
                      <img src={image} alt={`Selected ${index + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        className="absolute top-2 right-2 bg-white/80 rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recentUploads.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-medium">Recent uploads</h3>
                <div className="grid grid-cols-4 gap-4">
                  {recentUploads.map((image, index) => (
                    <div 
                      key={index} 
                      className="relative aspect-square rounded-md overflow-hidden border group cursor-pointer"
                      onClick={() => selectFromRecent(image)}
                    >
                      <img src={image} alt={`Recent ${index + 1}`} className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCancel}>Cancel</Button>
            <Button onClick={handleConfirm} disabled={selectedImages.length === 0}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}