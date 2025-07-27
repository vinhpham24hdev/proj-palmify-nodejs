import React, { useState, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BlogEditor } from "@/components/BlogEditor";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { InsertBlogPost, BlogCategory, BlogPost } from "@shared/schema";

export default function EditBlogPost() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState<Partial<InsertBlogPost>>({
    title: '',
    excerpt: '',
    content: '',
    categoryId: undefined,
    status: 'draft',
    tags: [],
    seoTitle: '',
    seoDescription: '',
    featuredImageUrl: '',
  });

  const [tagInput, setTagInput] = useState('');

  // Fetch blog post
  const { data: post, isLoading: isLoadingPost } = useQuery<BlogPost>({
    queryKey: ['/api/blog/posts', id],
    queryFn: () => apiRequest(`/api/blog/posts/${id}`),
    enabled: !!id,
  });

  // Fetch blog categories
  const { data: categories = [] } = useQuery<BlogCategory[]>({
    queryKey: ['/api/blog/categories'],
  });

  // Populate form when post data loads
  useEffect(() => {
    if (post) {
      setFormData({
        title: post.title,
        excerpt: post.excerpt || '',
        content: post.content,
        categoryId: post.categoryId || undefined,
        status: post.status,
        tags: post.tags || [],
        seoTitle: post.seoTitle || '',
        seoDescription: post.seoDescription || '',
        featuredImageUrl: post.featuredImageUrl || '',
      });
    }
  }, [post]);

  // Update blog post mutation
  const updateMutation = useMutation({
    mutationFn: (data: InsertBlogPost) =>
      apiRequest(`/api/blog/posts/${id}`, 'PUT', data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Blog post updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts', id] });
      setLocation('/admin/blog');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update blog post",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title || !formData.content) {
      toast({
        title: "Validation Error",
        description: "Title and content are required",
        variant: "destructive",
      });
      return;
    }

    updateMutation.mutate({
      ...formData,
      title: formData.title!,
      content: formData.content!,
    } as InsertBlogPost);
  };

  const addTag = () => {
    if (tagInput.trim() && !formData.tags?.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...(prev.tags || []), tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove) || []
    }));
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

    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload featured image",
        variant: "destructive",
      });
    }
  };

  if (isLoadingPost) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Loading blog post...</p>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Blog post not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Edit Blog Post</h1>
          <p className="text-muted-foreground">Update your blog post content and settings</p>
        </div>
        <Button variant="outline" onClick={() => setLocation('/admin/blog')}>
          Cancel
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <BlogEditor
              title={formData.title || ''}
              excerpt={formData.excerpt || ''}
              content={formData.content || ''}
              onTitleChange={(title) => setFormData(prev => ({ ...prev, title }))}
              onExcerptChange={(excerpt) => setFormData(prev => ({ ...prev, excerpt }))}
              onContentChange={(content) => setFormData(prev => ({ ...prev, content }))}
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
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={formData.categoryId?.toString()}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, categoryId: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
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
                  {formData.tags?.map((tag) => (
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
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? 'Updating...' : 'Update Blog Post'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}