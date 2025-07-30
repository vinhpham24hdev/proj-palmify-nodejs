import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Plus, Edit, Trash2, Eye, MoreHorizontal, Calendar, Tag, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiRequest } from '@/lib/queryClient';
import { format, isValid, parseISO } from 'date-fns';
import type { 
  ProductBlogWithProduct,
  ProductBlogTableData,
  ProductBlogFilters
} from '../../../../../types/productBlog';

export default function ProductBlogsIndex() {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBlogs, setSelectedBlogs] = useState<number[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [productFilter, setProductFilter] = useState<string>('all');
  const { toast } = useToast();

  const { data: productBlogs = [], isLoading, refetch } = useQuery({
    queryKey: ['/api/product-blogs'],
  });

  const { data: productsData } = useQuery({
    queryKey: ['/api/products'],
  });

  // Handle products data format - could be { products: [] } or just []
  const products = productsData?.products || productsData || [];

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

  const handleBulkDelete = async () => {
    if (selectedBlogs.length === 0) return;
    
    if (!confirm(`Are you sure you want to delete ${selectedBlogs.length} product blog(s)?`)) {
      return;
    }

    try {
      await Promise.all(
        selectedBlogs.map(id => apiRequest(`/api/product-blogs/${id}`, 'DELETE'))
      );
      toast({
        title: "Success",
        description: `${selectedBlogs.length} product blog(s) deleted successfully`,
      });
      setSelectedBlogs([]);
      refetch();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete some product blogs",
        variant: "destructive",
      });
    }
  };

  const toggleBlogSelection = (blogId: number) => {
    setSelectedBlogs(prev => 
      prev.includes(blogId) 
        ? prev.filter(id => id !== blogId)
        : [...prev, blogId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedBlogs.length === filteredBlogs.length) {
      setSelectedBlogs([]);
    } else {
      setSelectedBlogs(filteredBlogs.map((blog: any) => blog.id));
    }
  };

  const filteredBlogs = (productBlogs as any[]).filter((blog: any) => {
    const matchesSearch = blog.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      blog.product?.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || blog.status === statusFilter;
    const matchesProduct = productFilter === 'all' || blog.productId === parseInt(productFilter);
    return matchesSearch && matchesStatus && matchesProduct;
  });

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    
    try {
      const date = typeof dateString === 'string' ? parseISO(dateString) : new Date(dateString);
      if (!isValid(date)) return 'Invalid Date';
      return format(date, 'MMM dd, yyyy');
    } catch (error) {
      console.error('Date formatting error:', error);
      return 'Invalid Date';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return <Badge variant="default" className="bg-green-500">Published</Badge>;
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      case 'archived':
        return <Badge variant="outline">Archived</Badge>;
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
          <p className="text-muted-foreground">Manage blog posts linked to specific products</p>
        </div>
        <Link href="/admin/products/blogs/add">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Add Product Blog
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-6">
          {/* Filters and Actions */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search blogs or products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-80"
                />
              </div>
              
              <Select value={productFilter} onValueChange={setProductFilter}>
                <SelectTrigger className="w-60">
                  <Package className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by product" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Products</SelectItem>
                  {Array.isArray(products) && products.map((product: any) => (
                    <SelectItem key={product.id} value={product.id.toString()}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    Status: {statusFilter === 'all' ? 'All' : statusFilter}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                    All Status
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('published')}>
                    Published
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('draft')}>
                    Draft
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setStatusFilter('archived')}>
                    Archived
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {selectedBlogs.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {selectedBlogs.length} selected
                </span>
                <Button 
                  variant="destructive" 
                  size="sm"
                  onClick={handleBulkDelete}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete Selected
                </Button>
              </div>
            )}
          </div>

          {/* Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={selectedBlogs.length === filteredBlogs.length && filteredBlogs.length > 0}
                      onCheckedChange={toggleSelectAll}
                    />
                  </TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Products</TableHead>
                  <TableHead>Product conditions</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Views</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBlogs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-10">
                      <div className="text-muted-foreground">
                        {searchTerm || statusFilter !== 'all' || productFilter !== 'all'
                          ? 'No product blogs found matching your criteria.' 
                          : 'No product blogs created yet.'
                        }
                      </div>
                      {!searchTerm && statusFilter === 'all' && productFilter === 'all' && (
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
                  filteredBlogs.map((blog: any) => {
                    const isSelected = selectedBlogs.includes(blog.id);
                    return (
                      <TableRow key={blog.id} className={isSelected ? "bg-muted/50" : ""}>
                        <TableCell>
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => toggleBlogSelection(blog.id)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            {blog.featuredImageUrl ? (
                              <img 
                                src={blog.featuredImageUrl} 
                                alt={blog.title}
                                className="w-10 h-10 rounded object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-muted rounded flex items-center justify-center">
                                <Tag className="h-4 w-4 text-muted-foreground" />
                              </div>
                            )}
                            <div>
                              <div className="font-medium hover:text-primary cursor-pointer">
                                <Link href={`/admin/products/blogs/${blog.id}/edit`}>
                                  {blog.title}
                                </Link>
                              </div>
                              {blog.excerpt && (
                                <div className="text-sm text-muted-foreground truncate max-w-xs">
                                  {blog.excerpt}
                                </div>
                              )}
                              {blog.tags && blog.tags.length > 0 && (
                                <div className="flex items-center gap-1 mt-1">
                                  {blog.tags.slice(0, 2).map((tag: string, index: number) => (
                                    <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                                      {tag}
                                    </Badge>
                                  ))}
                                  {blog.tags.length > 2 && (
                                    <span className="text-xs text-muted-foreground">
                                      +{blog.tags.length - 2} more
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{blog.product?.name || 'Unknown Product'}</div>
                          <div className="text-sm text-muted-foreground">1 product</div>
                        </TableCell>
                        <TableCell>
                          <span className="text-muted-foreground">-</span>
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(blog.status)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Eye className="h-4 w-4" />
                            <span>{blog.viewCount || 0}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Calendar className="h-4 w-4" />
                            <span>{formatDate(blog.createdAt)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/admin/products/blogs/${blog.id}/edit`} className="flex items-center">
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDelete(blog.id)}
                                className="text-destructive focus:text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}