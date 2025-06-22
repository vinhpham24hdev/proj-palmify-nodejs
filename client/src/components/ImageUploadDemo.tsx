import { useState } from 'react';
import { ImageUpload } from '@/components/ImageUpload';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export function ImageUploadDemo() {
  const [productImage, setProductImage] = useState('');
  const [categoryImage, setCategoryImage] = useState('');
  const [brandLogo, setBrandLogo] = useState('');
  const [bannerImage, setBannerImage] = useState('');

  const [formData, setFormData] = useState({
    productName: '',
    categoryName: '',
    brandName: '',
    bannerTitle: ''
  });

  const handleSubmit = (type: string) => {
    const data = {
      product: { name: formData.productName, imageUrl: productImage },
      category: { name: formData.categoryName, imageUrl: categoryImage },
      brand: { name: formData.brandName, logoUrl: brandLogo },
      banner: { title: formData.bannerTitle, imageUrl: bannerImage }
    };

    console.log(`${type} data:`, data[type as keyof typeof data]);
    alert(`${type} would be created with uploaded image!`);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Product Upload Demo */}
      <Card>
        <CardHeader>
          <CardTitle>Product Image Upload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="product-name">Product Name</Label>
            <Input
              id="product-name"
              value={formData.productName}
              onChange={(e) => setFormData(prev => ({ ...prev, productName: e.target.value }))}
              placeholder="Enter product name"
            />
          </div>
          
          <div>
            <Label>Product Image</Label>
            <ImageUpload
              uploadEndpoint="/api/upload/product-image"
              currentImage={productImage}
              onImageUploaded={setProductImage}
              placeholder="Upload product image"
            />
          </div>
          
          <Button 
            onClick={() => handleSubmit('product')}
            disabled={!formData.productName || !productImage}
            className="w-full"
          >
            Create Product
          </Button>
        </CardContent>
      </Card>

      {/* Category Upload Demo */}
      <Card>
        <CardHeader>
          <CardTitle>Category Image Upload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="category-name">Category Name</Label>
            <Input
              id="category-name"
              value={formData.categoryName}
              onChange={(e) => setFormData(prev => ({ ...prev, categoryName: e.target.value }))}
              placeholder="Enter category name"
            />
          </div>
          
          <div>
            <Label>Category Banner</Label>
            <ImageUpload
              uploadEndpoint="/api/upload/category-image"
              currentImage={categoryImage}
              onImageUploaded={setCategoryImage}
              placeholder="Upload category banner"
            />
          </div>
          
          <Button 
            onClick={() => handleSubmit('category')}
            disabled={!formData.categoryName || !categoryImage}
            className="w-full"
          >
            Create Category
          </Button>
        </CardContent>
      </Card>

      {/* Brand Upload Demo */}
      <Card>
        <CardHeader>
          <CardTitle>Brand Logo Upload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="brand-name">Brand Name</Label>
            <Input
              id="brand-name"
              value={formData.brandName}
              onChange={(e) => setFormData(prev => ({ ...prev, brandName: e.target.value }))}
              placeholder="Enter brand name"
            />
          </div>
          
          <div>
            <Label>Brand Logo</Label>
            <ImageUpload
              uploadEndpoint="/api/upload/brand-logo"
              currentImage={brandLogo}
              onImageUploaded={setBrandLogo}
              placeholder="Upload brand logo"
            />
          </div>
          
          <Button 
            onClick={() => handleSubmit('brand')}
            disabled={!formData.brandName || !brandLogo}
            className="w-full"
          >
            Create Brand
          </Button>
        </CardContent>
      </Card>

      {/* Banner Upload Demo */}
      <Card>
        <CardHeader>
          <CardTitle>Banner Image Upload</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="banner-title">Banner Title</Label>
            <Input
              id="banner-title"
              value={formData.bannerTitle}
              onChange={(e) => setFormData(prev => ({ ...prev, bannerTitle: e.target.value }))}
              placeholder="Enter banner title"
            />
          </div>
          
          <div>
            <Label>Banner Image</Label>
            <ImageUpload
              uploadEndpoint="/api/upload/banner-image"
              currentImage={bannerImage}
              onImageUploaded={setBannerImage}
              placeholder="Upload banner image"
            />
          </div>
          
          <Button 
            onClick={() => handleSubmit('banner')}
            disabled={!formData.bannerTitle || !bannerImage}
            className="w-full"
          >
            Create Banner
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}