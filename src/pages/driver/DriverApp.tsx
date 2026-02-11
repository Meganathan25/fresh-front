// src/pages/DriverApp.tsx

import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Truck, Package, MapPin, Navigation, LogOut, Check } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

// MUST match your XAMPP folder: C:\xampp\htdocs\quickcart-api
const API_BASE_URL = "http://localhost/quickcart-api";

interface OrderItem {
  id: number;
  product_name: string;
  quantity: number;
}

interface Order {
  id: number;
  order_number: string;
  status: string;
  delivery_address_text: string | null;
  order_items: OrderItem[];
}

interface DriverLocation {
  driver_id: number;
  is_online: boolean;
  latitude: number;
  longitude: number;
  updated_at: string | null;
}

export default function DriverApp() {
  const { user, signOut, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [isOnline, setIsOnline] = useState(false);
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);

  // holds geolocation watch ID
  const locationWatchId = useRef<number | null>(null);

  // Redirect non-drivers
  useEffect(() => {
    if (user && userRole && userRole !== "driver") {
      navigate("/");
    }
  }, [user, userRole, navigate]);

  // Fetch driver status
  const { data: driverLocation } = useQuery<DriverLocation | null>({
    queryKey: ["driver-status", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const res = await fetch(
        `${API_BASE_URL}/driver_status.php?driver_id=${encodeURIComponent(
          user.id
        )}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to fetch driver status");
      }
      return json.data;
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (driverLocation) {
      setIsOnline(!!driverLocation.is_online);
    }
  }, [driverLocation]);

  // Fetch assigned orders
  const {
    data: orders,
    isLoading,
  } = useQuery<Order[]>({
    queryKey: ["driver-orders", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const res = await fetch(
        `${API_BASE_URL}/driver_orders.php?driver_id=${encodeURIComponent(
          user.id
        )}`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to fetch orders");
      }
      return json.data || [];
    },
    enabled: !!user,
    refetchInterval: 30000,
  });

  // ========== LOCATION HELPERS ==========

  const sendLocationToServer = async (
    latitude: number,
    longitude: number,
    options: { showToast?: boolean } = {}
  ) => {
    if (!user) return;

    try {
      const res = await fetch(`${API_BASE_URL}/drivers/update_location.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driver_id: user.id,
          latitude,
          longitude,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update location");
      }

      if (options.showToast) {
        toast({ title: "Location updated" });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  // Manual one‑time update (button)
  const updateLocation = async () => {
    if (!user || !navigator.geolocation) return;

    setIsUpdatingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await sendLocationToServer(
          position.coords.latitude,
          position.coords.longitude,
          { showToast: true }
        );
        setIsUpdatingLocation(false);
      },
      () => {
        setIsUpdatingLocation(false);
        toast({ title: "Could not get location", variant: "destructive" });
      }
    );
  };

  const startLocationWatch = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Geolocation not supported",
        description: "Your device/browser does not support location.",
        variant: "destructive",
      });
      return;
    }

    if (locationWatchId.current !== null) return; // already watching

    const id = navigator.geolocation.watchPosition(
      (position) => {
        // silent background update
        sendLocationToServer(
          position.coords.latitude,
          position.coords.longitude
        );
      },
      (error) => {
        console.error("Geolocation error", error);
        toast({
          title: "Location error",
          description: error.message,
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 20000,
      }
    );

    locationWatchId.current = id;
  };

  const stopLocationWatch = () => {
    if (locationWatchId.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(locationWatchId.current);
      locationWatchId.current = null;
    }
  };

  // Start/stop watcher when Online changes
  useEffect(() => {
    if (isOnline) {
      startLocationWatch();
    } else {
      stopLocationWatch();
    }

    return () => {
      stopLocationWatch();
    };
  }, [isOnline]);

  // ========== ONLINE/OFFLINE TOGGLE ==========

  const toggleOnlineMutation = useMutation<void, Error, boolean>({
    mutationFn: async (online: boolean) => {
      if (!user) return;
      const res = await fetch(`${API_BASE_URL}/driver_toggle_online.php`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          driver_id: user.id,
          online,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to update online status");
      }
    },
    onSuccess: (_, online) => {
      setIsOnline(online);
      toast({ title: online ? "You're now online" : "You're now offline" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // ========== ORDER MUTATIONS ==========

  const deliverMutation = useMutation<void, Error, string>({
    mutationFn: async (orderId: string) => {
      const res = await fetch(`${API_BASE_URL}/mark_delivered.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to mark as delivered");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-orders"] });
      toast({ title: "Order marked as delivered!" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const startDeliveryMutation = useMutation<void, Error, string>({
    mutationFn: async (orderId: string) => {
      const res = await fetch(`${API_BASE_URL}/start_delivery.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to start delivery");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["driver-orders"] });
      toast({ title: "Delivery started!" });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // ========== RENDER ==========

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center">
            <Truck className="h-12 w-12 mx-auto text-primary mb-2" />
            <CardTitle>Driver Login</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center mb-4">
              Sign in with your driver account
            </p>
            <Button className="w-full" asChild>
              <Link to="/admin/login">Sign In</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Header */}
      <header className="bg-background border-b sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary flex items-center justify-center">
                <Truck className="h-5 w-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-semibold">QuickCart Driver</p>
                <p className="text-xs text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm">
                  {isOnline ? "Online" : "Offline"}
                </span>
                <Switch
                  checked={isOnline}
                  onCheckedChange={(checked) =>
                    toggleOnlineMutation.mutate(!!checked)
                  }
                />
              </div>
              <Button variant="ghost" size="icon" onClick={signOut}>
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-4">
        {/* Location Update */}
        <Button
          className="w-full"
          variant="outline"
          onClick={updateLocation}
          disabled={isUpdatingLocation || !isOnline}
        >
          <Navigation className="mr-2 h-4 w-4" />
          {isUpdatingLocation ? "Updating..." : "Update My Location"}
        </Button>

        {/* Orders */}
        <h2 className="text-lg font-semibold">
          Assigned Orders ({orders?.length || 0})
        </h2>

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !orders || orders.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center">
              <Package className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No orders assigned</p>
            </CardContent>
          </Card>
        ) : (
          orders.map((order) => (
            <Card key={order.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {order.order_number}
                  </CardTitle>
                  <Badge
                    variant={
                      order.status === "out_for_delivery"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {order.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-2 text-sm">
                  <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground" />
                  <p>{order.delivery_address_text || "No address"}</p>
                </div>

                <Separator />

                <div className="text-sm">
                  <p className="font-medium mb-1">Items:</p>
                  {order.order_items?.map((item) => (
                    <p key={item.id} className="text-muted-foreground">
                      {item.quantity}x {item.product_name}
                    </p>
                  ))}
                </div>

                <div className="flex gap-2 pt-2">
                  {order.status !== "out_for_delivery" ? (
                    <Button
                      className="flex-1"
                      onClick={() =>
                        startDeliveryMutation.mutate(String(order.id))
                      }
                    >
                      <Truck className="mr-2 h-4 w-4" />
                      Start Delivery
                    </Button>
                  ) : (
                    <Button
                      className="flex-1"
                      onClick={() =>
                        deliverMutation.mutate(String(order.id))
                      }
                    >
                      <Check className="mr-2 h-4 w-4" />
                      Mark Delivered
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </main>
    </div>
  );
}