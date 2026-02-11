import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Loader2, MapPin } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

interface Driver {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  driver_location: {
    is_online: boolean;
    last_updated: string;
    latitude: number;
    longitude: number;
  } | null;
  active_orders: number;
}

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");
  const [formData, setFormData] = useState({
    fullName: "",
    phone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    notes: "",
  });

  // Ensure total is numeric
  const numericTotal =
    typeof total === "number" ? total : Number(total || 0);

  const deliveryFee = items.length > 0 ? 3.99 : 0;
  const grandTotal = numericTotal + deliveryFee;

  // Load drivers created in admin
  const {
    data: drivers = [],
    isLoading: driversLoading,
    isError: driversError,
    error: driversErr,
  } = useQuery<Driver[]>({
    queryKey: ["checkout-drivers"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load drivers");
      return (await res.json()) as Driver[];
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: "Please sign in",
        description: "You need to sign in to place an order",
        variant: "destructive",
      });
      navigate("/shop/auth");
      return;
    }

    if (items.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to your cart",
        variant: "destructive",
      });
      navigate("/shop/cart");
      return;
    }

    if (!selectedDriverId) {
      toast({
        title: "Select a driver",
        description: "Please choose a delivery driver for this order.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Create order in PHP with driver_id
      const res = await fetch(`${API_BASE_URL}/orders/create_order.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: user.id,
          total: grandTotal,
          driver_id: Number(selectedDriverId),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to create order");
      }

      const driver = drivers.find((d) => d.id === selectedDriverId);

      clearCart();
      toast({
        title: "Order placed successfully!",
        description: `Order #${json.order_number} assigned to ${driver?.full_name || "driver"
          }.`,
      });

      navigate("/shop/orders");
    } catch (error: any) {
      toast({
        title: "Failed to place order",
        description: error?.message || "Unknown error",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // If cart empty, redirect to cart
  if (items.length === 0) {
    navigate("/shop/cart");
    return null;
  }

  return (
    <StoreLayout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-8">Checkout</h1>

        <form onSubmit={handleSubmit}>
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Delivery Details + Items */}
            <div className="lg:col-span-2 space-y-6">
              {/* Delivery Details */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="h-5 w-5" />
                    Delivery Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name *</Label>
                      <Input
                        id="fullName"
                        value={formData.fullName}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            fullName: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            phone: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="addressLine1">Street Address *</Label>
                    <Input
                      id="addressLine1"
                      value={formData.addressLine1}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          addressLine1: e.target.value,
                        })
                      }
                      placeholder="House number, street name"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="addressLine2">
                      Apartment, Suite, etc.
                    </Label>
                    <Input
                      id="addressLine2"
                      value={formData.addressLine2}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          addressLine2: e.target.value,
                        })
                      }
                      placeholder="Optional"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="city">City *</Label>
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          city: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Delivery Instructions</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          notes: e.target.value,
                        })
                      }
                      placeholder="Leave at door, ring doorbell, etc."
                      rows={3}
                    />
                  </div>

                  {/* Driver selection */}
                  <div className="space-y-2">
                    <Label>Assign Driver *</Label>
                    {driversError && (
                      <p className="text-sm text-red-500">
                        Failed to load drivers:{" "}
                        {(driversErr as Error).message}
                      </p>
                    )}
                    <Select
                      value={selectedDriverId}
                      onValueChange={(value) => setSelectedDriverId(value)}
                    >
                      <SelectTrigger>
                        <SelectValue
                          placeholder={
                            driversLoading
                              ? "Loading drivers..."
                              : "Select driver"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {drivers.map((driver) => (
                          <SelectItem key={driver.id} value={driver.id}>
                            {driver.full_name || driver.email || "Driver"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {drivers.length === 0 &&
                      !driversLoading &&
                      !driversError && (
                        <p className="text-xs text-muted-foreground">
                          No drivers created yet. Create drivers in the admin
                          Drivers page.
                        </p>
                      )}
                  </div>
                </CardContent>
              </Card>

              {/* Order Items */}
              <Card>
                <CardHeader>
                  <CardTitle>Order Items ({items.length})</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between text-sm"
                      >
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span>
                          $
                          {(
                            Number(item.price) * item.quantity
                          ).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Order Summary */}
            <div>
              <Card className="sticky top-24">
                <CardHeader>
                  <CardTitle>Order Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>${numericTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Delivery Fee</span>
                    <span>${deliveryFee.toFixed(2)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between font-bold text-lg">
                    <span>Total</span>
                    <span>${grandTotal.toFixed(2)}</span>
                  </div>

                  {!user && (
                    <p className="text-sm text-muted-foreground">
                      Please sign in to complete your order
                    </p>
                  )}

                  <Button
                    type="submit"
                    className="w-full"
                    size="lg"
                    disabled={isSubmitting || !user || driversLoading}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Placing Order...
                      </>
                    ) : (
                      `Place Order • $${grandTotal.toFixed(2)}`
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </StoreLayout>
  );
}