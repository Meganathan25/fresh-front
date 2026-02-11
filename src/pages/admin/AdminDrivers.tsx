// src/pages/admin/AdminDrivers.tsx
import { useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable, Column } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Truck, MapPin, Phone, Mail, Pencil } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Switch } from "@/components/ui/switch";
import { API_BASE_URL } from "@/lib/api";

interface Driver {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  is_active: boolean;
  driver_location: {
    is_online: boolean;
    last_updated: string;
    latitude: number;
    longitude: number;
  } | null;
  active_orders: number;
}

interface DriverFormData {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  is_active: boolean;
}

const initialFormData: DriverFormData = {
  email: "",
  password: "",
  full_name: "",
  phone: "",
  is_active: true,
};

export default function AdminDrivers() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState<DriverFormData>(initialFormData);
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // LIST DRIVERS
  const { data: drivers = [], isLoading } = useQuery<Driver[]>({
    queryKey: ["admin-drivers"],
    queryFn: async () => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Failed to load drivers");
      return (await res.json()) as Driver[];
    },
  });

  // CREATE DRIVER
  const createDriverMutation = useMutation({
    mutationFn: async (data: DriverFormData) => {
      const res = await fetch(`${API_BASE_URL}/admin-drivers.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to create driver");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      toast({ title: "Driver created successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error creating driver",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // UPDATE DRIVER
  const updateDriverMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: DriverFormData }) => {
      const res = await fetch(
        `${API_BASE_URL}/admin-drivers.php?id=${encodeURIComponent(id)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update driver");
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-drivers"] });
      toast({ title: "Driver updated successfully" });
      handleCloseDialog();
    },
    onError: (error: any) => {
      toast({
        title: "Error updating driver",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingDriver(null);
    setFormData(initialFormData);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingDriver) {
      // when editing, password is ignored (we keep existing hash)
      updateDriverMutation.mutate({
        id: editingDriver.id,
        data: { ...formData, password: "" },
      });
    } else {
      createDriverMutation.mutate(formData);
    }
  };

  const openEditDialog = (driver: Driver) => {
    setEditingDriver(driver);
    setFormData({
      full_name: driver.full_name || "",
      email: driver.email || "",
      phone: driver.phone || "",
      password: "",
      is_active: driver.is_active,
    });
    setIsDialogOpen(true);
  };

  const columns: Column<Driver>[] = [
    {
      header: "Driver",
      cell: (driver) => (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Truck className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium">
              {driver.full_name || driver.email || "Unknown"}
            </p>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Mail className="h-3 w-3" />
              {driver.email}
            </div>
          </div>
        </div>
      ),
    },
    {
      header: "Contact",
      cell: (driver) =>
        driver.phone ? (
          <span className="flex items-center gap-1 text-sm">
            <Phone className="h-3 w-3" />
            {driver.phone}
          </span>
        ) : (
          <span className="text-muted-foreground">-</span>
        ),
    },
    {
      header: "Status",
      cell: (driver) => (
        <Badge
          variant="outline"
          className={
            driver.is_active
              ? "bg-success/10 text-success border-success/20"
              : "bg-muted text-muted-foreground"
          }
        >
          {driver.is_active ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      header: "Active Deliveries",
      cell: (driver) => (
        <Badge variant="outline">{driver.active_orders} orders</Badge>
      ),
    },
    {
      header: "Last Location Update",
      cell: (driver) =>
        driver.driver_location?.last_updated ? (
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <MapPin className="h-3 w-3" />
            {format(
              new Date(driver.driver_location.last_updated),
              "MMM d, h:mm a"
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">Never</span>
        ),
    },
    {
      header: "Actions",
      cell: (driver) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => openEditDialog(driver)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <AdminLayout title="Drivers" description="Manage delivery drivers">
      <div className="space-y-4">
        <div className="flex justify-end">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setEditingDriver(null);
                  setFormData(initialFormData);
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Driver
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {editingDriver ? "Edit Driver" : "Add New Driver"}
                </DialogTitle>
                <DialogDescription>
                  {editingDriver
                    ? "Update driver account details"
                    : "Create a new driver account"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) =>
                      setFormData({ ...formData, full_name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    required
                  />
                </div>

                {!editingDriver && (
                  <div className="space-y-2">
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      required
                      minLength={6}
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                  />
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, is_active: checked })
                    }
                  />
                  <Label htmlFor="is_active">Active</Label>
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
                      createDriverMutation.isPending ||
                      updateDriverMutation.isPending
                    }
                  >
                    {editingDriver
                      ? updateDriverMutation.isPending
                        ? "Saving..."
                        : "Save Changes"
                      : createDriverMutation.isPending
                        ? "Creating..."
                        : "Create Driver"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <DataTable
          columns={columns}
          data={drivers}
          isLoading={isLoading}
          emptyMessage="No drivers found. Add your first driver!"
        />
      </div>
    </AdminLayout>
  );
}