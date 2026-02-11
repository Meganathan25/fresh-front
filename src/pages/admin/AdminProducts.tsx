// src/pages/admin/AdminProducts.tsx

import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, Package } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL } from "@/lib/api";
import { formatCurrency } from "@/lib/currency"; // ✅ INR formatter

interface Category {
  id: string;
  name: string;
  is_active: boolean;
}

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number | string;                       // can be number or string from API
  sale_price?: number | string | null;         // snake_case from API
  salePrice?: number | string | null;          // camelCase from API, just in case
  category_id: string | null;
  stock_quantity: number;
  unit: string;                    // stock unit
  display_unit?: string | null;    // customer view unit
  is_featured: boolean;
  is_active: boolean;
  image_url: string | null;
  created_at: string;
  categories: { name: string } | null;
}

interface ProductFormData {
  name: string;
  description: string;
  price: string;
  sale_price: string;
  category_id: string;
  stock_quantity: string;
  unit: string;           // stock unit
  display_unit: string;   // "same" or a real unit
  is_featured: boolean;
  is_active: boolean;
  image_url: string;
}

// display_unit: "same" means "use stock unit on frontend"
const initialFormData: ProductFormData = {
  name: "",
  description: "",
  price: "",
  sale_price: "",
  category_id: "",
  stock_quantity: "0",
  unit: "piece",
  display_unit: "same",
  is_featured: false,
  is_active: true,
  image_url: "",
};

export default function AdminProducts() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<ProductFormData>(initialFormData);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Load products
  const { data: products, isLoading } = useQuery<Product[]>({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-products.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load products");
      return (await res.json()) as Product[];
    },
  });

  // Load categories
  const { data: categories } = useQuery<Category[]>({
    queryKey: ["categories"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/categories/get_categories.php`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load categories");
      }
      return (json.data as any[]).map((c) => ({
        id: String(c.id),
        name: c.name,
        is_active: true,
      }));
    },
  });

  // convert form data to payload for PHP
  const toPayload = (data: ProductFormData) => {
    const saleTrimmed = data.sale_price.trim();
    const saleValue = saleTrimmed === "" ? null : saleTrimmed;

    return {
      ...data,
      // send both key styles so backend accepts either
      sale_price: saleValue,
      salePrice: saleValue,
      display_unit: data.display_unit === "same" ? "" : data.display_unit,
    };
  };

  // CREATE PRODUCT
  const createMutation = useMutation({
    mutationFn: async (data: ProductFormData) => {
      const payload = toPayload(data);
      const res = await fetch(`${API_BASE_URL}/admin-products.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to create product");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product created successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error creating product",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // UPDATE PRODUCT
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ProductFormData }) => {
      const payload = toPayload(data);
      const res = await fetch(
        `${API_BASE_URL}/admin-products.php?id=${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update product");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product updated successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error updating product",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // DELETE PRODUCT
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(
        `${API_BASE_URL}/admin-products.php?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to delete product");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error deleting product",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingProduct(null);
    setFormData(initialFormData);
  };

  const handleEdit = (product: Product) => {
    const saleValue =
      product.sale_price ?? product.salePrice ?? null;

    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description || "",
      price: String(product.price ?? ""),
      sale_price: saleValue != null ? String(saleValue) : "",
      category_id: product.category_id || "",
      stock_quantity: String(product.stock_quantity),
      unit: product.unit || "piece",
      display_unit: product.display_unit || "same",
      is_featured: product.is_featured,
      is_active: product.is_active,
      image_url: product.image_url || "",
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingProduct) {
      updateMutation.mutate({ id: editingProduct.id, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const columns: Column<Product>[] = [
    {
      header: "Product",
      cell: (product) => (
        <div className="flex items-center gap-3">
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.name}
              className="h-10 w-10 rounded-lg object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
              <Package className="h-5 w-5 text-muted-foreground" />
            </div>
          )}
          <div>
            <p className="font-medium">{product.name}</p>
            <p className="text-sm text-muted-foreground">
              {product.categories?.name || "No category"}
            </p>
          </div>
        </div>
      ),
    },
    {
      header: "Price",
      cell: (product) => {
        const priceNum = Number(product.price ?? 0);
        const saleRaw = product.sale_price ?? product.salePrice ?? null;
        const saleNum =
          saleRaw === null || saleRaw === ""
            ? null
            : Number(saleRaw);

        const hasSale =
          saleNum !== null &&
          Number.isFinite(saleNum) &&
          saleNum > 0 &&
          saleNum < priceNum;

        return (
          <div>
            <p className="font-medium">
              {formatCurrency(product.price)}
            </p>
            {hasSale && (
              <p className="text-sm text-destructive">
                Sale: {formatCurrency(saleNum)}
              </p>
            )}
          </div>
        );
      },
    },
    {
      header: "Stock",
      cell: (product) => (
        <Badge
          variant="outline"
          className={
            product.stock_quantity > 10
              ? "bg-success/10 text-success border-success/20"
              : product.stock_quantity > 0
                ? "bg-warning/10 text-warning border-warning/20"
                : "bg-destructive/10 text-destructive border-destructive/20"
          }
        >
          {product.stock_quantity} {product.unit || "piece"}
        </Badge>
      ),
    },
    {
      header: "Customer Unit",
      cell: (product) => (
        <span className="text-sm text-muted-foreground">
          {product.display_unit || product.unit || "piece"}
        </span>
      ),
    },
    {
      header: "Status",
      cell: (product) => (
        <div className="flex gap-2">
          {product.is_featured && (
            <Badge className="bg-secondary text-secondary-foreground">
              Featured
            </Badge>
          )}
          <Badge variant={product.is_active ? "default" : "secondary"}>
            {product.is_active ? "Active" : "Inactive"}
          </Badge>
        </div>
      ),
    },
    {
      header: "Actions",
      cell: (product) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleEdit(product)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-destructive hover:text-destructive"
            onClick={() => deleteMutation.mutate(product.id)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Products" description="Manage your product catalog">
      <div className="space-y-4">
        <div className="flex justify-end">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingProduct(null);
                  setFormData(initialFormData);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Product
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </DialogTitle>
                <DialogDescription>
                  Fill in the product details below
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Product Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.category_id}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category_id: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        description: e.target.value,
                      })
                    }
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="price">Price *</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) =>
                        setFormData({ ...formData, price: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sale_price">Sale Price</Label>
                    <Input
                      id="sale_price"
                      type="number"
                      step="0.01"
                      value={formData.sale_price}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          sale_price: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="stock">Stock Quantity</Label>
                    <Input
                      id="stock"
                      type="number"
                      value={formData.stock_quantity}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          stock_quantity: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Stock unit + Customer view unit */}
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Stock Unit */}
                  <div className="space-y-2">
                    <Label htmlFor="unit">Stock Unit (internal)</Label>
                    <Select
                      value={formData.unit}
                      onValueChange={(value) =>
                        setFormData({ ...formData, unit: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select stock unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="piece">Piece</SelectItem>
                        <SelectItem value="kg">Kilogram</SelectItem>
                        <SelectItem value="lb">Pound</SelectItem>
                        <SelectItem value="dozen">Dozen</SelectItem>
                        <SelectItem value="pack">Pack</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Used for stock display in admin (e.g. 15 kg, 35 pack).
                    </p>
                  </div>

                  {/* Customer View Unit */}
                  <div className="space-y-2">
                    <Label htmlFor="display_unit">Customer View Unit</Label>
                    <Select
                      value={formData.display_unit}
                      onValueChange={(value) =>
                        setFormData({ ...formData, display_unit: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Same as stock unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="same">Same as stock unit</SelectItem>
                        <SelectItem value="piece">Piece</SelectItem>
                        <SelectItem value="kg">Kilogram</SelectItem>
                        <SelectItem value="lb">Pound</SelectItem>
                        <SelectItem value="dozen">Dozen</SelectItem>
                        <SelectItem value="pack">Pack</SelectItem>
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground">
                      Shown on the customer shop page (e.g. ₹2.99 /kg).
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="image_url">Image URL</Label>
                  <Input
                    id="image_url"
                    value={formData.image_url}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        image_url: e.target.value,
                      })
                    }
                    placeholder="https://..."
                  />
                </div>

                <div className="flex gap-6">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="is_featured"
                      checked={formData.is_featured}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          is_featured: checked,
                        })
                      }
                    />
                    <Label htmlFor="is_featured">Featured Product</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch
                      id="is_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          is_active: checked,
                        })
                      }
                    />
                    <Label htmlFor="is_active">Active</Label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCloseDialog}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={
                      createMutation.isPending || updateMutation.isPending
                    }
                  >
                    {editingProduct ? "Save Changes" : "Create Product"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <DataTable
          columns={columns}
          data={products || []}
          isLoading={isLoading}
          emptyMessage="No products found. Add your first product!"
        />
      </div>
    </AdminLayout>
  );
}