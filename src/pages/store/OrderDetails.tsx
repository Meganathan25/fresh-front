import { Link } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Package, ChevronRight, Truck } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

const API_URL = "http://localhost/quickcart-api";

const getStatusColor = (status: string) => {
  const map: Record<string, string> = {
    pending: "bg-yellow-100 text-yellow-700",
    confirmed: "bg-blue-100 text-blue-700",
    delivered: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };
  return map[status] || "";
};

export default function OrderDetails() {
  const { user } = useAuth();

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ["orders", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];

      const res = await fetch(
        `${API_URL}/orders/get_orders.php?user_id=${user.id}`
      );

      if (!res.ok) {
        throw new Error("Failed to fetch orders");
      }

      return res.json();
    },
  });

  if (!user) {
    return (
      <StoreLayout>
        <div className="text-center py-20">
          <h2 className="text-xl font-bold mb-4">Login Required</h2>
          <Button asChild>
            <Link to="/login">Sign In</Link>
          </Button>
        </div>
      </StoreLayout>
    );
  }

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">My Orders</h1>

        {isLoading && <Skeleton className="h-40 w-full" />}

        {error && (
          <p className="text-red-500">Failed to load orders</p>
        )}

        {!isLoading && orders.length === 0 && (
          <p>No orders found</p>
        )}

        {orders.map((order: any) => (
          <Link key={order.id} to={`/order/${order.id}`}>
            <Card className="mb-4">
              <CardContent className="p-6 flex justify-between items-center">
                <div>
                  <p className="font-bold">{order.order_number}</p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(order.created_at), "dd MMM yyyy")}
                  </p>
                  <p>{order.total} ₹</p>
                </div>

                <div className="flex items-center gap-3">
                  <Badge className={getStatusColor(order.status)}>
                    {order.status}
                  </Badge>
                  {order.status === "delivered" ? <Package /> : <Truck />}
                  <ChevronRight />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </StoreLayout>
  );
}
