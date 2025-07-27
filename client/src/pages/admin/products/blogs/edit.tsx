import React from 'react';
import { useParams, useLocation } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ProductBlogForm } from '@/components/ProductBlogForm';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { ProductBlog, InsertProductBlog } from '@shared/schema';

export default function EditProductBlog() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch product blog
  const { data: blog, isLoading: isLoadingBlog } = useQuery({
    queryKey: ['/api/product-blogs', id],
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
      queryClient.invalidateQueries({ queryKey: ['/api/product-blogs', id] });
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

  return (
    <ProductBlogForm
      initialData={{
        title: (blog as any)?.title || '',
        slug: (blog as any)?.slug || '',
        excerpt: (blog as any)?.excerpt || '',
        content: (blog as any)?.content || '',
        productId: (blog as any)?.productId || null,
        status: ((blog as any)?.status as 'draft' | 'published' | 'archived') || 'draft',
        tags: (blog as any)?.tags || [],
        seoTitle: (blog as any)?.seoTitle || null,
        seoDescription: (blog as any)?.seoDescription || null,
        featuredImageUrl: (blog as any)?.featuredImageUrl || null,
      }}
      onSubmit={handleSubmit}
      isSubmitting={updateMutation.isPending}
      mode="edit"
    />
  );
}