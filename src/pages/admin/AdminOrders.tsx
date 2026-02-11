// src/pages/admin/AdminOrders.tsx

import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Eye, MapPin } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useState } from "react";
import { API_BASE_URL } from "@/lib/api";

type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

interface OrderItem {
  id: string;
  product_name: string;
  product_price: number;
  quantity: number;
  total: number;
}

interface Order {
  id: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  delivery_fee: number;
  total: number;
  delivery_address_text: string | null;
  notes: string | null;
  created_at: string;
  profiles: {
    full_name: string | null;
    email: string | null;
    phone: string | null;
  } | null;
  order_items: OrderItem[];
}

const statusOptions: { value: OrderStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "preparing", label: "Preparing" },
  { value: "out_for_delivery", label: "Out for Delivery" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    pending: "bg-warning/10 text-warning border-warning/20",
    confirmed: "bg-info/10 text-info border-info/20",
    preparing: "bg-secondary/10 text-secondary border-secondary/20",
    out_for_delivery: "bg-primary/10 text-primary border-primary/20",
    delivered: "bg-success/10 text-success border-success/20",
    cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  };
  return colors[status] || "";
};

export default function AdminOrders() {
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // LOAD ORDERS
  const {
    data: orders = [],
    isLoading,
    error,
  } = useQuery<Order[]>({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-orders.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to load orders");
      }
      return (await res.json()) as Order[];
    },
  });

  // UPDATE STATUS
  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const res = await fetch(`${API_BASE_URL}/admin-orders.php`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update order");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      toast({ title: "Order status updated" });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating order",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const columns: Column<Order>[] = [
    {
      header: "Order",
      cell: (order) => (
        <div>
          <p className="font-medium">{order.order_number}</p>
          <p className="text-sm text-muted-foreground">
            {format(new Date(order.created_at), "MMM d, h:mm a")}
          </p>
        </div>
      ),
    },
    {
      header: "Customer",
      cell: (order) => (
        <div>
          <p className="font-medium">{order.profiles?.full_name || "Unknown"}</p>
          <p className="text-sm text-muted-foreground">
            {order.profiles?.email}
          </p>
        </div>
      ),
    },
    {
      header: "Items",
      cell: (order) => {
        const itemsCount =
          order.order_items?.reduce(
            (sum, item) => sum + Number(item.quantity),
            0
          ) ?? 0;

        return (
          <Badge variant="outline">
            {itemsCount} {itemsCount === 1 ? "item" : "items"}
          </Badge>
        );
      },
    },
    {
      header: "Total",
      cell: (order) => (
        <span className="font-medium">${Number(order.total).toFixed(2)}</span>
      ),
    },
    {
      header: "Status",
      cell: (order) => (
        <Select
          value={order.status}
          onValueChange={(value) =>
            updateStatusMutation.mutate({
              id: order.id,
              status: value as OrderStatus,
            })
          }
        >
          <SelectTrigger className="w-40">
            <Badge variant="outline" className={getStatusColor(order.status)}>
              {order.status.replace("_", " ")}
            </Badge>
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ),
    },
    {
      header: "Actions",
      cell: (order) => (
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedOrder(order)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          {order.delivery_address_text && (
            <Button variant="ghost" size="icon">
              <MapPin className="h-4 w-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <AdminLayout title="Orders" description="Manage and track customer orders">
      {error && (
        <p className="text-sm text-red-600">
          {(error as Error).message}
        </p>
      )}

      <DataTable
        columns={columns}
        data={orders}
        isLoading={isLoading}
        emptyMessage="No orders yet"
      />

      <Dialog open={!!selectedOrder} onOpenChange={() => setSelectedOrder(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Order {selectedOrder?.order_number}</DialogTitle>
            <DialogDescription>
              {selectedOrder &&
                format(
                  new Date(selectedOrder.created_at),
                  "MMMM d, yyyy 'at' h:mm a"
                )}
            </DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Customer</p>
                  <p className="font-medium">
                    {selectedOrder.profiles?.full_name}
                  </p>
                  <p>{selectedOrder.profiles?.email}</p>
                  {selectedOrder.profiles?.phone && (
                    <p>{selectedOrder.profiles.phone}</p>
                  )}
                </div>
                <div>
                  <p className="text-muted-foreground">Delivery Address</p>
                  <p className="font-medium">
                    {selectedOrder.delivery_address_text || "Not provided"}
                  </p>
                </div>
              </div>

              {/* Order Items */}
              <div className="border-t pt-4">
                <p className="text-sm font-medium mb-2">Order Items</p>
                <div className="space-y-2">
                  {selectedOrder.order_items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span>
                        {item.quantity}x {item.product_name}
                      </span>
                      <span>${Number(item.total).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${Number(selectedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Delivery Fee</span>
                  <span>${Number(selectedOrder.delivery_fee).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-medium pt-1 border-t">
                  <span>Total</span>
                  <span>${Number(selectedOrder.total).toFixed(2)}</span>
                </div>
              </div>

              {selectedOrder.notes && (
                <div className="border-t pt-4">
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="text-sm">{selectedOrder.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}