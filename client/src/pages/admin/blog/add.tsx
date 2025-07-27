import React from 'react';
import { useLocation } from 'wouter';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BlogForm } from '@/components/BlogForm';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { InsertBlogPost } from '@shared/schema';

export default function AddBlogPost() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Create blog post mutation
  const createMutation = useMutation({
    mutationFn: (data: InsertBlogPost) =>
      apiRequest('/api/blog/posts', 'POST', data),
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Blog post created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/blog/posts'] });
      setLocation('/admin/blog');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create blog post",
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

    const submitData: InsertBlogPost = {
      ...data,
      slug,
    };

    await createMutation.mutateAsync(submitData);
  };

  return (
    <BlogForm
      onSubmit={handleSubmit}
      isSubmitting={createMutation.isPending}
      mode="create"
    />
  );
}