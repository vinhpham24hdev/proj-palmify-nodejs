import { ChangeEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ImageSelectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImageSelected: (imageUrl: string) => void;
  existingImages: string[];
  title?: string;
}

export function ImageSelectorDialog({
  open,
  onOpenChange,
  onImageSelected,
  existingImages,
  title = "Select Image"
}: ImageSelectorDialogProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    
    setIsUploading(true);
    const file = e.target.files[0];
    
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const imageUrl = event.target.result.toString();
        setSelectedImage(imageUrl);
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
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
    const file = e.dataTransfer.files[0];
    
    // Only accept image files
    if (!file.type.startsWith('image/')) {
      setIsUploading(false);
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        const imageUrl = event.target.result.toString();
        setSelectedImage(imageUrl);
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };
  
  const handleConfirm = () => {
    if (selectedImage) {
      onImageSelected(selectedImage);
      onOpenChange(false);
    }
  };
  
  const handleCancel = () => {
    setSelectedImage(null);
    onOpenChange(false);
  };
  
  const selectExistingImage = (imageUrl: string) => {
    setSelectedImage(imageUrl);
  };
  
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="existing" className="mt-4">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="existing">Existing Images</TabsTrigger>
            <TabsTrigger value="upload">Upload New</TabsTrigger>
          </TabsList>
          
          <TabsContent value="existing" className="space-y-4">
            {existingImages.length > 0 ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
                {existingImages.map((image, index) => (
                  <div 
                    key={index} 
                    className={`relative border rounded-md overflow-hidden aspect-square cursor-pointer ${selectedImage === image ? 'ring-2 ring-primary' : ''}`}
                    onClick={() => selectExistingImage(image)}
                  >
                    <img 
                      src={image} 
                      alt={`Image ${index + 1}`} 
                      className="w-full h-full object-cover"
                    />
                    {selectedImage === image && (
                      <div className="absolute top-2 right-2 bg-primary text-white rounded-full p-1 shadow-md">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground">
                <p>No images have been uploaded yet.</p>
                <p className="text-sm mt-2">Switch to the Upload tab to add images.</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="upload" className="space-y-4">
            <div 
              className={`border-2 border-dashed rounded-md p-8 transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-gray-300 dark:border-gray-700'}`}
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
                    onChange={handleFileChange}
                  />
                  <span className="text-sm text-muted-foreground"> or drag and drop</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, GIF up to 10MB
                </p>
              </div>
            </div>
            
            {selectedImage && (
              <div className="mt-4">
                <p className="text-sm font-medium mb-2">Preview:</p>
                <div className="relative border rounded-md overflow-hidden w-32 h-32 mx-auto">
                  <img 
                    src={selectedImage} 
                    alt="Selected" 
                    className="w-full h-full object-contain"
                  />
                </div>
              </div>
            )}
            
            {isUploading && (
              <div className="flex items-center justify-center text-sm text-primary">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Uploading...
              </div>
            )}
          </TabsContent>
        </Tabs>
        
        <DialogFooter>
          <Button variant="outline" onClick={handleCancel}>Cancel</Button>
          <Button onClick={handleConfirm} disabled={!selectedImage}>
            Confirm Selection
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}