import React from 'react';
import { useParams, useLocation } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductBlogForm } from '@/components/ProductBlogForm';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ProductBlog, InsertProductBlog } from '@shared/schema';
import type { ProductBlogFormData, ProductBlogApiResponse } from '../../../../types/productBlog';

export default function EditProductBlog() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch product blog - use unique query key to avoid cache conflicts
  const { data: blog, isLoading: isLoadingBlog } = useQuery({
    queryKey: ['/api/product-blogs/single', id],
    queryFn: () => apiRequest(`/api/product-blogs/${id}`, 'GET'),
    enabled: !!id,
  });

  // Update product blog mutation
  const updateMutation = useMutation({
    mutationFn: (data: InsertProductBlog) =>
      apiRequest(`/api/product-blogs/${id}`, 'PUT', data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Product blog updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/product-blogs'] });
      queryClient.invalidateQueries({ queryKey: ['/api/product-blogs/single', id] });
      setLocation('/admin/products/blogs');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update product blog",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (data: any) => {
    // Generate slug from title if not provided
    const slug = data.slug || data.title.toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .trim();

    const submitData: InsertProductBlog = {
      ...data,
      slug,
    };

    await updateMutation.mutateAsync(submitData);
  };

  if (isLoadingBlog) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Loading product blog...</p>
        </div>
      </div>
    );
  }

  if (!blog) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Product blog not found</p>
        </div>
      </div>
    );
  }

  // Handle both single object and array responses (defensive programming)
  const blogData = Array.isArray(blog) ? blog.find((b: any) => b.id === parseInt(id!)) : blog;

  if (!blogData) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Product blog not found</p>
        </div>
      </div>
    );
  }

  return (
    <ProductBlogForm
      initialData={{
        title: blogData?.title || '',
        slug: blogData?.slug || '',
        excerpt: blogData?.excerpt || '',
        content: blogData?.content || '',
        productId: blogData?.productId || null,
        status: (blogData?.status as 'draft' | 'published' | 'archived') || 'draft',
        tags: blogData?.tags || [],
        seoTitle: blogData?.seoTitle || null,
        seoDescription: blogData?.seoDescription || null,
        featuredImageUrl: blogData?.featuredImageUrl || null,
      }}
      onSubmit={handleSubmit}
      isSubmitting={updateMutation.isPending}
      mode="edit"
    />
  );
}