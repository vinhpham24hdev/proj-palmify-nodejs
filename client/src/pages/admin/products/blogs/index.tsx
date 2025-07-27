import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, Plus, Edit, Trash2, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';

export default function ProductBlogsIndex() {
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const { data: productBlogs = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/product-blogs'],
  });

  const { data: productsData } = useQuery({
    queryKey: ['/api/products'],
  });

  const products = (productsData as any)?.products || [];

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this product blog?')) {
      return;
    }

    try {
      await apiRequest(`/api/product-blogs/${id}`, 'DELETE');
      toast({
        title: "Success",
        description: "Product blog deleted successfully",
      });
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete product blog",
        variant: "destructive",
      });
    }
  };

  const getProductName = (productId: number) => {
    const product = products.find((p: any) => p.id === productId);
    return product?.name || 'Unknown Product';
  };

  const blogsList = Array.isArray(productBlogs) ? productBlogs : [];
  const filteredBlogs = blogsList.filter((blog: any) =>
    blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    getProductName(blog.productId).toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge variant="default" className="bg-green-500 hover:bg-green-600">Published</Badge>;
      case 'draft':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Draft</Badge>;
      case 'archived':
        return <Badge variant="outline" className="bg-gray-100 text-gray-600 hover:bg-gray-200">Archived</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="text-center py-10">
          <p>Loading product blogs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Product Blogs</h1>
          <p className="text-muted-foreground">Manage blog posts linked to specific products ({blogsList.length} total)</p>
        </div>
        <Link href="/admin/products/blogs/add">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Product Blog
          </Button>
        </Link>
      </div>

      <div className="mb-6">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search blogs or products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBlogs.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-10">
                  <div className="text-muted-foreground">
                    {searchTerm ? 'No product blogs found matching your search.' : 'No product blogs created yet.'}
                  </div>
                  {!searchTerm && (
                    <Link href="/admin/products/blogs/add">
                      <Button className="mt-4">
                        <Plus className="h-4 w-4 mr-2" />
                        Create Your First Product Blog
                      </Button>
                    </Link>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filteredBlogs.map((blog: any) => (
                <TableRow key={blog.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{blog.title}</div>
                      {blog.excerpt && (
                        <div className="text-sm text-muted-foreground truncate max-w-xs">
                          {blog.excerpt}
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{getProductName(blog.productId)}</div>
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(blog.status)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <Eye className="h-4 w-4 text-muted-foreground" />
                      {blog.viewCount}
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(blog.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link href={`/admin/products/blogs/${blog.id}/edit`}>
                        <Button variant="ghost" size="sm">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(blog.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}