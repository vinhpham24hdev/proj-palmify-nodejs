import React from 'react';
import { useLocation } from 'wouter';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ProductBlogForm } from '@/components/ProductBlogForm';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { InsertProductBlog } from '@shared/schema';
import type { ProductBlogFormData, ProductBlogCreateApiRequest } from '../../../../types/productBlog';

export default function AddProductBlog() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Create product blog mutation
  const createMutation = useMutation({
    mutationFn: (data: InsertProductBlog) =>
      apiRequest('/api/product-blogs', 'POST', data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Product blog created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/product-blogs'] });
      setLocation('/admin/products/blogs');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create product blog",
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

    await createMutation.mutateAsync(submitData);
  };

  return (
    <ProductBlogForm
      onSubmit={handleSubmit}
      isSubmitting={createMutation.isPending}
      mode="create"
    />
  );
}