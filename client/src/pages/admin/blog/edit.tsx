import React from 'react';
import { useParams, useLocation } from 'wouter';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BlogForm } from '@/components/BlogForm';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import type { BlogPost, InsertBlogPost } from '@shared/schema';

export default function EditBlogPost() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch blog post
  const { data: post, isLoading: isLoadingPost } = useQuery<BlogPost>({
    queryKey: ['/api/blog/posts', id],
    queryFn: () => apiRequest(`/api/blog/posts/${id}`),
    enabled: !!id,
  });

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

    await updateMutation.mutateAsync(submitData);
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
    <BlogForm
      initialData={{
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt || '',
        content: post.content,
        categoryId: post.categoryId || null,
        status: post.status,
        tags: post.tags || [],
        seoTitle: post.seoTitle || null,
        seoDescription: post.seoDescription || null,
        featuredImageUrl: post.featuredImageUrl || null,
        linkedProductIds: post.linkedProductIds || [],
      }}
      onSubmit={handleSubmit}
      isSubmitting={updateMutation.isPending}
      mode="edit"
    />
  );
}