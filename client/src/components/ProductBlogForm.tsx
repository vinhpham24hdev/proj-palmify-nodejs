import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { BlogEditor } from '@/components/BlogEditor';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';

interface ProductBlogFormData {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  productId: number | null;
  status: 'draft' | 'published' | 'archived';
  featuredImageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  tags: string[];
}

interface ProductBlogFormProps {
  initialData?: Partial<ProductBlogFormData>;
  onSubmit: (data: ProductBlogFormData) => Promise<void>;
  isSubmitting: boolean;
  mode: 'create' | 'edit';
}

export function ProductBlogForm({ initialData, onSubmit, isSubmitting, mode }: ProductBlogFormProps) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [tagInput, setTagInput] = useState('');
  const contentRef = useRef<string>('');
  
  const [formData, setFormData] = useState<ProductBlogFormData>({
    title: initialData?.title || '',
    slug: initialData?.slug || '',
    excerpt: initialData?.excerpt || '',
    content: initialData?.content || '',
    productId: initialData?.productId || null,
    status: initialData?.status || 'draft',
    featuredImageUrl: initialData?.featuredImageUrl || null,
    seoTitle: initialData?.seoTitle || null,
    seoDescription: initialData?.seoDescription || null,
    tags: initialData?.tags || [],
  });

  // Update form data when initialData changes (for edit mode)
  React.useEffect(() => {
    if (initialData && Object.keys(initialData).length > 0) {
      console.log('ProductBlogForm - initialData received:', initialData);
      // Clean the initial content to remove Replit metadata
      const cleanedContent = initialData?.content ? cleanHtmlContent(initialData.content) : '';
      console.log('ProductBlogForm - cleaned content:', cleanedContent.substring(0, 100));
      
      setFormData({
        title: initialData?.title || '',
        slug: initialData?.slug || '',
        excerpt: initialData?.excerpt || '',
        content: cleanedContent,
        productId: initialData?.productId || null,
        status: initialData?.status || 'draft',
        featuredImageUrl: initialData?.featuredImageUrl || null,
        seoTitle: initialData?.seoTitle || null,
        seoDescription: initialData?.seoDescription || null,
        tags: initialData?.tags || [],
      });
      contentRef.current = cleanedContent;
    }
  }, [initialData]);

  const { data: productsData } = useQuery({
    queryKey: ['/api/products'],
  });
  
  const products = (productsData as any)?.products || [];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast({
        title: "Error",
        description: "Title is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.content.trim()) {
      toast({
        title: "Error",
        description: "Content is required",
        variant: "destructive",
      });
      return;
    }

    if (!formData.productId) {
      toast({
        title: "Error",
        description: "Product selection is required",
        variant: "destructive",
      });
      return;
    }

    try {
      await onSubmit(formData);
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to ${mode} product blog`,
        variant: "destructive",
      });
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const cleanHtmlContent = (html: string): string => {
    // Remove Replit metadata attributes
    let cleaned = html.replace(/\s*data-replit-metadata="[^"]*"/g, '');
    cleaned = cleaned.replace(/\s*data-component-name="[^"]*"/g, '');
    
    // Remove excessive inline styles but keep essential image styles
    cleaned = cleaned.replace(/style="[^"]*"/g, (match) => {
      if (match.includes('max-width') && match.includes('height: auto')) {
        // Keep essential image styles
        return 'style="max-width: 100%; height: auto; display: block; margin: 10px 0; border-radius: 8px;"';
      }
      return '';
    });
    
    // Remove class attributes that aren't essential
    cleaned = cleaned.replace(/\s*class="[^"]*"/g, '');
    
    return cleaned.trim();
  };

  const handleContentChange = (content: string) => {
    // Clean the content when it changes to remove Replit metadata
    const cleanedContent = cleanHtmlContent(content);
    
    // Store content in ref to prevent unnecessary re-renders that cause cursor jumping
    contentRef.current = cleanedContent;
    
    // Only update state if content actually changed to prevent cursor jumping
    if (formData.content !== cleanedContent) {
      setFormData(prev => ({
        ...prev,
        content: cleanedContent
      }));
    }
  };

  const handleFeaturedImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const formDataUpload = new FormData();
      formDataUpload.append('image', file);

      const session = JSON.parse(localStorage.getItem('sb-xcveowawyurxedgyfpni-auth-token') || '{}');
      const accessToken = session?.access_token;

      const response = await fetch('/api/uploads/blog-featured', {
        method: 'POST',
        body: formDataUpload,
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setFormData(prev => ({
        ...prev,
        featuredImageUrl: result.url
      }));

      toast({
        title: "Success",
        description: "Featured image uploaded successfully",
      });

    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to upload featured image",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {mode === 'create' ? 'Create Product Blog' : 'Edit Product Blog'}
          </h1>
          <p className="text-muted-foreground">
            {mode === 'create' 
              ? 'Create a new blog post for a specific product' 
              : 'Update your product blog content and settings'
            }
          </p>
        </div>
        <Button variant="outline" onClick={() => setLocation('/admin/products/blogs')}>
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <BlogEditor
              key={`blog-editor-${mode}-${initialData?.title || 'new'}`}
              title={formData.title}
              excerpt={formData.excerpt}
              content={formData.content}
              onTitleChange={(title) => setFormData(prev => ({ ...prev, title }))}
              onExcerptChange={(excerpt) => setFormData(prev => ({ ...prev, excerpt }))}
              onContentChange={handleContentChange}
            />

            {/* SEO Section */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-base font-medium mb-4">SEO Settings</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="seoTitle">SEO Title</Label>
                  <Input
                    id="seoTitle"
                    value={formData.seoTitle || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, seoTitle: e.target.value }))}
                    placeholder="Custom title for search engines..."
                  />
                </div>
                <div>
                  <Label htmlFor="seoDescription">SEO Description</Label>
                  <Input
                    id="seoDescription"
                    value={formData.seoDescription || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, seoDescription: e.target.value }))}
                    placeholder="Meta description for search engines..."
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Publication Settings */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-base font-medium mb-4">Publication</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as 'draft' | 'published' | 'archived' }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="product">Product</Label>
                  <Select
                    value={formData.productId?.toString()}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, productId: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product: any) => (
                        <SelectItem key={product.id} value={product.id.toString()}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Featured Image */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-base font-medium mb-4">Featured Image</h3>
              {formData.featuredImageUrl && (
                <div className="mb-4">
                  <img
                    src={formData.featuredImageUrl}
                    alt="Featured"
                    className="w-full h-32 object-cover rounded"
                  />
                </div>
              )}
              <Input
                type="file"
                accept="image/*"
                onChange={handleFeaturedImageUpload}
              />
            </div>

            {/* Tags */}
            <div className="bg-card border rounded-lg p-6">
              <h3 className="text-base font-medium mb-4">Tags</h3>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    placeholder="Add tag..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  />
                  <Button type="button" onClick={addTag} size="sm">
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-secondary text-secondary-foreground px-2 py-1 rounded-sm text-sm flex items-center gap-1"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 text-xs hover:text-destructive"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full"
              disabled={isSubmitting}
            >
              {isSubmitting 
                ? (mode === 'create' ? 'Creating...' : 'Updating...') 
                : (mode === 'create' ? 'Create Product Blog' : 'Update Product Blog')
              }
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}