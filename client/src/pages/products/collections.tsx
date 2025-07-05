import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Search, Trash2, Edit3, Package } from "lucide-react";
import { Link, useLocation } from "wouter";

interface Collection {
  id: number;
  name: string;
  description: string;
  imageUrl?: string;
  productCount: number;
  createdAt: string;
}

export default function Collections() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCollections, setSelectedCollections] = useState<number[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: ""
  });

  // Fetch collections
  const { data: collections = [], isLoading } = useQuery({
    queryKey: ["/api/collections"],
    select: (data: Collection[]) => data || []
  });

  // Create/Update collection mutation
  const saveCollectionMutation = useMutation({
    mutationFn: async (data: { name: string; description: string; id?: number }) => {
      if (data.id) {
        return await apiRequest("PATCH", `/api/collections/${data.id}`, data);
      } else {
        return await apiRequest("POST", "/api/collections", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      toast({
        title: "Success",
        description: editingCollection ? "Collection updated successfully" : "Collection created successfully"
      });
      resetForm();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Delete collections mutation
  const deleteCollectionsMutation = useMutation({
    mutationFn: async (ids: number[]) => {
      await Promise.all(ids.map(id => apiRequest("DELETE", `/api/collections/${id}`)));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/collections"] });
      toast({
        title: "Success",
        description: `${selectedCollections.length} collection(s) deleted successfully`
      });
      setSelectedCollections([]);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const filteredCollections = collections.filter(collection =>
    collection.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    collection.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const resetForm = () => {
    setFormData({ name: "", description: "" });
    setShowAddForm(false);
    setEditingCollection(null);
  };

  const handleEdit = (collection: Collection) => {
    setLocation(`/admin/products/collections/edit/${collection.id}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "Collection name is required",
        variant: "destructive"
      });
      return;
    }

    saveCollectionMutation.mutate({
      ...formData,
      id: editingCollection?.id
    });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCollections(filteredCollections.map(c => c.id));
    } else {
      setSelectedCollections([]);
    }
  };

  const handleSelectCollection = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedCollections([...selectedCollections, id]);
    } else {
      setSelectedCollections(selectedCollections.filter(cId => cId !== id));
    }
  };

  const handleBulkDelete = () => {
    if (selectedCollections.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedCollections.length} collection(s)? This action cannot be undone.`)) {
      deleteCollectionsMutation.mutate(selectedCollections);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Collections</h1>
          <p className="text-muted-foreground">Organize your products into collections</p>
        </div>
        <Link href="/admin/products/collections/create">
          <Button className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Create collection
          </Button>
        </Link>
      </div>

      {/* Search and Actions */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search collections..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        {selectedCollections.length > 0 && (
          <Button
            variant="destructive"
            onClick={handleBulkDelete}
            disabled={deleteCollectionsMutation.isPending}
            className="flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            Delete ({selectedCollections.length})
          </Button>
        )}
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card>
          <CardHeader>
            <CardTitle>{editingCollection ? "Edit Collection" : "Add New Collection"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Collection Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter collection name"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Input
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter collection description"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  type="submit"
                  disabled={saveCollectionMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {saveCollectionMutation.isPending ? (
                    <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                  ) : null}
                  {editingCollection ? "Update" : "Create"} Collection
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Collections List */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Collections ({filteredCollections.length})</CardTitle>
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedCollections.length === filteredCollections.length && filteredCollections.length > 0}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-muted-foreground">Select All</span>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredCollections.length === 0 ? (
            <div className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-2 text-sm font-semibold">No collections found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {searchTerm ? "Try adjusting your search terms" : "Get started by creating your first collection"}
              </p>
            </div>
          ) : (
            <div className="grid gap-4">
              {filteredCollections.map((collection) => (
                <div
                  key={collection.id}
                  className="flex items-center gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    checked={selectedCollections.includes(collection.id)}
                    onCheckedChange={(checked) => handleSelectCollection(collection.id, checked as boolean)}
                  />
                  {collection.imageUrl && (
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      <img 
                        src={collection.imageUrl} 
                        alt={collection.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{collection.name}</h3>
                      <Badge variant="secondary">
                        {collection.productCount} products
                      </Badge>
                    </div>
                    {collection.description && (
                      <p className="text-sm text-muted-foreground mt-1">{collection.description}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      Created: {new Date(collection.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEdit(collection)}
                      className="flex items-center gap-1"
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}