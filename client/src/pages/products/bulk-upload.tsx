import { useState, useRef, ChangeEvent } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";

interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  status: 'pending' | 'uploading' | 'success' | 'error';
  progress: number;
  errorMessage?: string;
  productName?: string;
}

export default function BulkUpload() {
  const { toast } = useToast();
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [activeTab, setActiveTab] = useState<string>("upload");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Simulate uploading images to server
  const uploadMutation = useMutation({
    mutationFn: async (image: UploadedImage) => {
      // In a real application, you would use FormData to upload the actual file
      // For this example, we'll simulate a successful upload after a delay
      
      // Start by updating status to uploading
      setImages(prev => 
        prev.map(img => 
          img.id === image.id 
            ? { ...img, status: 'uploading', progress: 0 } 
            : img
        )
      );
      
      // Simulate progress updates
      let progress = 0;
      const interval = setInterval(() => {
        progress += 10;
        setImages(prev => 
          prev.map(img => 
            img.id === image.id 
              ? { ...img, progress: Math.min(progress, 100) } 
              : img
          )
        );
        
        if (progress >= 100) {
          clearInterval(interval);
          // Set status to success when done
          setImages(prev => 
            prev.map(img => 
              img.id === image.id 
                ? { ...img, status: 'success' } 
                : img
            )
          );
        }
      }, 300);
      
      // Simulate network request
      return new Promise<void>((resolve) => {
        setTimeout(() => {
          clearInterval(interval);
          resolve();
        }, 3000);
      });
    },
    onError: (error, image) => {
      setImages(prev => 
        prev.map(img => 
          img.id === image.id 
            ? { ...img, status: 'error', errorMessage: error.message } 
            : img
        )
      );
      
      toast({
        title: "Upload failed",
        description: `Failed to upload ${image.file.name}: ${error.message}`,
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      
      toast({
        title: "Images uploaded",
        description: "Product images have been uploaded successfully",
      });
    },
  });
  
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };
  
  const handleDragLeave = () => {
    setIsDragging(false);
  };
  
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };
  
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  };
  
  const handleFiles = (fileList: FileList) => {
    const newImages: UploadedImage[] = [];
    
    Array.from(fileList).forEach(file => {
      // Accept only image files
      if (!file.type.match('image.*')) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not an image file`,
          variant: "destructive",
        });
        return;
      }
      
      // Create a new image object
      const newImage: UploadedImage = {
        id: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
        status: 'pending',
        progress: 0,
        productName: file.name.replace(/\.[^/.]+$/, "") // Remove file extension for default product name
      };
      
      newImages.push(newImage);
    });
    
    // Add the new images to state
    setImages(prev => [...prev, ...newImages]);
    
    // Clear the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    // Switch to the images tab if we have uploads
    if (newImages.length > 0) {
      setActiveTab("images");
    }
  };
  
  const uploadAllImages = () => {
    // Find all pending images
    const pendingImages = images.filter(img => img.status === 'pending');
    
    // Upload each pending image
    pendingImages.forEach(image => {
      uploadMutation.mutate(image);
    });
  };
  
  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
  };
  
  const clearAllImages = () => {
    // Clean up object URLs to prevent memory leaks
    images.forEach(img => URL.revokeObjectURL(img.preview));
    setImages([]);
  };
  
  const retryUpload = (id: string) => {
    const image = images.find(img => img.id === id);
    if (image) {
      setImages(prev => 
        prev.map(img => 
          img.id === id 
            ? { ...img, status: 'pending', progress: 0, errorMessage: undefined } 
            : img
        )
      );
      uploadMutation.mutate({ ...image, status: 'pending', progress: 0, errorMessage: undefined });
    }
  };
  
  return (
    <>
      <Header title="Bulk Image Upload" />
      
      <main className="p-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Bulk Image Upload</h1>
          <Link href="/products">
            <Button variant="outline">
              <i className="ri-arrow-left-line mr-2"></i>
              Back to Products
            </Button>
          </Link>
        </div>
        
        <Tabs defaultValue="upload" value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-4">
            <TabsTrigger value="upload">Upload</TabsTrigger>
            <TabsTrigger value="images" disabled={images.length === 0}>
              Images ({images.length})
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="upload">
            <Card>
              <CardHeader>
                <CardTitle>Upload Product Images</CardTitle>
              </CardHeader>
              <CardContent>
                <div 
                  className={`border-2 border-dashed rounded-lg p-12 text-center ${
                    isDragging ? 'border-primary bg-primary/5' : 'border-gray-200 dark:border-gray-700'
                  }`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  <div className="flex flex-col items-center">
                    <i className="ri-upload-cloud-2-line text-5xl mb-4 text-gray-400"></i>
                    <h3 className="text-lg font-medium mb-2">Drag and drop your images here</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                      Support for JPG, PNG and GIF files. Max file size 5MB.
                    </p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      multiple
                      accept="image/*"
                      className="hidden"
                    />
                    <Button onClick={() => fileInputRef.current?.click()}>
                      <i className="ri-image-add-line mr-2"></i>
                      Select Files
                    </Button>
                  </div>
                </div>
                
                <div className="mt-6">
                  <h3 className="text-lg font-medium mb-4">Upload Instructions</h3>
                  <ul className="list-disc pl-5 space-y-2 text-sm text-gray-600 dark:text-gray-400">
                    <li>You can upload multiple images at once</li>
                    <li>The file name will be used as the default product name</li>
                    <li>After uploading, you can link each image to a product</li>
                    <li>For best results, use high-quality images with dimensions of at least 800x800 pixels</li>
                    <li>All images should have a white or transparent background</li>
                  </ul>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="images">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Selected Images</CardTitle>
                <div className="flex space-x-2">
                  <Button 
                    variant="outline" 
                    onClick={clearAllImages}
                    disabled={images.length === 0}
                  >
                    <i className="ri-delete-bin-line mr-2"></i>
                    Clear All
                  </Button>
                  <Button 
                    onClick={uploadAllImages}
                    disabled={images.filter(img => img.status === 'pending').length === 0}
                  >
                    <i className="ri-upload-2-line mr-2"></i>
                    Upload All
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {images.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <i className="ri-image-line text-4xl mb-2"></i>
                    <p>No images selected yet. Go to the Upload tab to add images.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {images.map(image => (
                      <div key={image.id} className="border rounded-lg overflow-hidden">
                        <div className="aspect-square overflow-hidden bg-gray-100 dark:bg-gray-800 relative">
                          <img 
                            src={image.preview} 
                            alt={image.file.name}
                            className="w-full h-full object-contain"
                          />
                          <button 
                            onClick={() => removeImage(image.id)}
                            className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5"
                            title="Remove image"
                          >
                            <i className="ri-close-line"></i>
                          </button>
                        </div>
                        <div className="p-3">
                          <p className="font-medium truncate">{image.file.name}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
                            {(image.file.size / 1024).toFixed(1)} KB
                          </p>
                          
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs">
                              {image.status === 'pending' && 'Ready to upload'}
                              {image.status === 'uploading' && 'Uploading...'}
                              {image.status === 'success' && 'Upload complete'}
                              {image.status === 'error' && 'Upload failed'}
                            </span>
                            <span className="text-xs">
                              {image.status === 'uploading' && `${image.progress}%`}
                            </span>
                          </div>
                          
                          {image.status === 'uploading' && (
                            <Progress value={image.progress} className="h-1.5 mb-2" />
                          )}
                          
                          <div className="flex space-x-2 mt-2">
                            {image.status === 'pending' && (
                              <Button 
                                size="sm" 
                                onClick={() => uploadMutation.mutate(image)}
                                className="w-full"
                              >
                                <i className="ri-upload-line mr-1"></i>
                                Upload
                              </Button>
                            )}
                            
                            {image.status === 'error' && (
                              <Button 
                                size="sm"
                                variant="outline"
                                onClick={() => retryUpload(image.id)}
                                className="w-full"
                              >
                                <i className="ri-refresh-line mr-1"></i>
                                Retry
                              </Button>
                            )}
                            
                            {image.status === 'success' && (
                              <Button 
                                size="sm"
                                variant="outline" 
                                className="w-full"
                                disabled
                              >
                                <i className="ri-check-line mr-1"></i>
                                Uploaded
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </>
  );
}