import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, ArrowUpDown, Package, ArrowUp, ArrowDown, X, MoreHorizontal, Trash2 } from "lucide-react";
import { Link, useLocation } from "wouter";

interface Collection {
  id: number;
  name: string;
  description: string;
  imageUrl?: string;
  brandId?: number;
  brandName?: string;
  productCount: number;
  createdAt: string;
  type?: string;
}

export default function Collections() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCollections, setSelectedCollections] = useState<number[]>([]);
  const [salesChannel, setSalesChannel] = useState("");
  const [collectionType, setCollectionType] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [sortBy, setSortBy] = useState("title");
  const [sortOrder, setSortOrder] = useState("oldest");
  const [sortPopoverOpen, setSortPopoverOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  // Fetch collections
  const { data: collections = [], isLoading } = useQuery({
    queryKey: ["/api/collections"],
    select: (data: Collection[]) => data || []
  });

  // Fetch brands for dropdown filter
  const { data: brands = [] } = useQuery({
    queryKey: ["/api/brands"],
    select: (data: any[]) => data || []
  });

  // Delete collections mutation
  const deleteCollectionsMutation = useMutation({
    mutationFn: async (collectionIds: number[]) => {
      await Promise.all(
        collectionIds.map(id => apiRequest(`/api/collections/${id}?force=true`, "DELETE"))
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      setSelectedCollections([]);
      toast({
        title: "Collections deleted",
        description: "Selected collections have been deleted successfully."
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete collections.",
        variant: "destructive"
      });
    }
  });

  // Filter and sort collections
  const filteredAndSortedCollections = collections
    .filter(collection => {
      // Text search filter
      const matchesSearch = collection.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        collection.description.toLowerCase().includes(searchTerm.toLowerCase());
      
      // Brand filter
      const matchesBrand = !selectedBrand || 
        (selectedBrand === "" || collection.brandId?.toString() === selectedBrand);
      
      return matchesSearch && matchesBrand;
    })
    .sort((a, b) => {
      let comparison = 0;
      
      if (sortBy === "title") {
        comparison = a.name.localeCompare(b.name);
      } else if (sortBy === "updated") {
        comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      
      return sortOrder === "newest" ? -comparison : comparison;
    });

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCollections(filteredAndSortedCollections.map(c => c.id));
    } else {
      setSelectedCollections([]);
    }
  };

  const handleSelectCollection = (collectionId: number, checked: boolean) => {
    if (checked) {
      setSelectedCollections(prev => [...prev, collectionId]);
    } else {
      setSelectedCollections(prev => prev.filter(id => id !== collectionId));
    }
  };

  const handleBulkDelete = () => {
    if (selectedCollections.length === 0) return;
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    deleteCollectionsMutation.mutate(selectedCollections);
    setDeleteDialogOpen(false);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const isAllSelected = filteredAndSortedCollections.length > 0 && selectedCollections.length === filteredAndSortedCollections.length;
  const isIndeterminate = selectedCollections.length > 0 && selectedCollections.length < filteredAndSortedCollections.length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          <h1 className="text-2xl font-bold">Collections</h1>
        </div>
        <Link href="/admin/products/collections/create">
          <Button className="flex items-center gap-2">
            Create collection
          </Button>
        </Link>
      </div>

      {/* Search and Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Searching all collections"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 max-w-2xl"
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
            <Button variant="ghost" size="sm">Cancel</Button>
            <Button variant="ghost" size="sm">Save as</Button>
            <Popover open={sortPopoverOpen} onOpenChange={setSortPopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="sm" className="w-8 h-8 p-0">
                  <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-64" align="end">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setSortPopoverOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      className="text-muted-foreground"
                    >
                      Save as
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="w-8 h-8 p-0"
                      onClick={() => setSortPopoverOpen(false)}
                    >
                      <ArrowUpDown className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="space-y-3">
                    <h4 className="font-medium">Sort by</h4>
                    <RadioGroup value={sortBy} onValueChange={setSortBy}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="title" id="title" />
                        <Label htmlFor="title" className="text-blue-600">Collection title</Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="updated" id="updated" />
                        <Label htmlFor="updated">Updated</Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="space-y-2">
                    <Button
                      variant={sortOrder === "oldest" ? "default" : "ghost"}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => setSortOrder("oldest")}
                    >
                      <ArrowUp className="h-4 w-4 mr-2" />
                      Oldest first
                    </Button>
                    <Button
                      variant={sortOrder === "newest" ? "default" : "ghost"}
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => setSortOrder("newest")}
                    >
                      <ArrowDown className="h-4 w-4 mr-2" />
                      Newest first
                    </Button>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Select value={salesChannel} onValueChange={setSalesChannel}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sales channel" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="online">Online Store</SelectItem>
              <SelectItem value="pos">Point of Sale</SelectItem>
              <SelectItem value="all">All Channels</SelectItem>
            </SelectContent>
          </Select>

          <Select value={collectionType} onValueChange={setCollectionType}>
            <SelectTrigger className="w-[100px]">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="manual">Manual</SelectItem>
              <SelectItem value="automated">Automated</SelectItem>
              <SelectItem value="all">All Types</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedBrand} onValueChange={setSelectedBrand}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All brands" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All brands</SelectItem>
              {brands.map((brand: any) => (
                <SelectItem key={brand.id} value={brand.id.toString()}>
                  {brand.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Bulk Actions - Top Bar */}
      {selectedCollections.length > 0 && (
        <div className="flex items-center justify-between border-b bg-muted/50 px-4 py-2">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium">
              {selectedCollections.length} selected
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm">
                Bulk edit
              </Button>
              <Button variant="outline" size="sm">
                Include in sales channels
              </Button>
              <Button variant="outline" size="sm">
                Exclude from sales channels
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem 
                    onClick={handleBulkDelete}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete collection
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      )}

      {/* Collections Table */}
      <div className="border rounded-lg bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  checked={isAllSelected}
                  onCheckedChange={handleSelectAll}
                  aria-label="Select all collections"
                />
              </TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="text-center">Products</TableHead>
              <TableHead>Product conditions</TableHead>
              <TableHead className="w-10"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedCollections.map((collection) => (
              <TableRow key={collection.id}>
                <TableCell>
                  <Checkbox
                    checked={selectedCollections.includes(collection.id)}
                    onCheckedChange={(checked) => handleSelectCollection(collection.id, checked as boolean)}
                    aria-label={`Select ${collection.name}`}
                  />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    {collection.imageUrl ? (
                      <img 
                        src={collection.imageUrl} 
                        alt={collection.name}
                        className="w-10 h-10 rounded object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                    )}
                    <Link 
                      href={`/admin/products/collections/edit/${collection.id}`}
                      className="hover:underline font-medium"
                    >
                      {collection.name}
                    </Link>
                  </div>
                </TableCell>
                <TableCell className="text-center">
                  {collection.productCount}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {collection.type === 'automated' ? 'Automated conditions' : '-'}
                </TableCell>
                <TableCell className="w-10">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem 
                        onClick={() => {
                          setSelectedCollections([collection.id]);
                          setDeleteDialogOpen(true);
                        }}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete collection
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredAndSortedCollections.length === 0 && !isLoading && (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No collections found</h3>
            <p className="text-muted-foreground mb-4">
              {searchTerm ? "Try adjusting your search terms" : "Create your first collection to organize your products"}
            </p>
            <Link href="/admin/products/collections/create">
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Create collection
              </Button>
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="text-center text-sm text-muted-foreground">
        Learn more about{" "}
        <a href="#" className="text-blue-600 hover:underline">
          collections
        </a>
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <DialogTitle className="text-lg font-semibold">
              Delete {selectedCollections.length} collection{selectedCollections.length > 1 ? 's' : ''}?
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={() => setDeleteDialogOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground">
              This can't be undone.
            </p>
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteCollectionsMutation.isPending}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}