import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatsCard } from "@/components/admin/StatsCard";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Package,
  ShoppingCart,
  Users,
  Truck,
  TrendingUp,
  Clock,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { API_BASE_URL } from "@/lib/api";
import { formatCurrency } from "@/lib/currency"; // ✅ INR formatter

interface RecentOrder {
  id: string;
  order_number: string;
  status: string;
  total: number;
  created_at: string;
  profiles: { full_name: string | null; email: string | null } | null;
}

interface AdminStats {
  products: number;
  orders: number;
  customers: number;
  activeDeliveries: number;
}

export default function AdminDashboard() {
  const { data: stats } = useQuery<AdminStats>({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-stats.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load stats");
      return (await res.json()) as AdminStats;
    },
  });

  const {
    data: recentOrders = [],
    isLoading: ordersLoading,
  } = useQuery<RecentOrder[]>({
    queryKey: ["recent-orders"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-recent-orders.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load recent orders");
      return (await res.json()) as RecentOrder[];
    },
  });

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

  const orderColumns: Column<RecentOrder>[] = [
    { header: "Order #", accessorKey: "order_number" },
    {
      header: "Customer",
      cell: (order) =>
        order.profiles?.full_name || order.profiles?.email || "N/A",
    },
    {
      header: "Status",
      cell: (order) => (
        <Badge variant="outline" className={getStatusColor(order.status)}>
          {order.status.replace("_", " ")}
        </Badge>
      ),
    },
    {
      header: "Total",
      // ✅ INR
      cell: (order) => formatCurrency(order.total),
    },
    {
      header: "Date",
      cell: (order) => format(new Date(order.created_at), "MMM d, h:mm a"),
    },
  ];

  return (
    <AdminLayout
      title="Dashboard"
      description="Here Overview Of The FRESHCART APP Usages"
    >
      <div className="space-y-6 animate-fade-in">
        {/* Top stats cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            title="Total Products"
            value={stats?.products ?? 0}
            icon={<Package className="h-6 w-6" />}
            trend={{ value: 12, isPositive: true }}
          />
          <StatsCard
            title="Total Orders"
            value={stats?.orders ?? 0}
            icon={<ShoppingCart className="h-6 w-6" />}
            trend={{ value: 8, isPositive: true }}
          />
          <StatsCard
            title="Total Customers"
            value={stats?.customers ?? 0}
            icon={<Users className="h-6 w-6" />}
            trend={{ value: 5, isPositive: true }}
          />
          <StatsCard
            title="Active Deliveries"
            value={stats?.activeDeliveries ?? 0}
            icon={<Truck className="h-6 w-6" />}
          />
        </div>

        {/* Revenue + Avg delivery time */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Today&apos;s Revenue
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {/* Static sample converted to INR. Replace 1234.56 with real value when you have it. */}
              <div className="text-2xl font-bold">
                {formatCurrency(1234.56)}
              </div>
              <p className="text-xs text-muted-foreground">
                +20.1% from yesterday
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">
                Avg. Delivery Time
              </CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">28 min</div>
              <p className="text-xs text-muted-foreground">
                -5 min from last week
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Orders table */}
        <DataTable
          title="Recent Orders"
          columns={orderColumns}
          data={recentOrders}
          isLoading={ordersLoading}
          emptyMessage="No orders yet"
        />
      </div>
    </AdminLayout>
  );
}