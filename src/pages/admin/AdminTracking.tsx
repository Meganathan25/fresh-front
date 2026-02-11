import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MapPin, Truck, RefreshCw, User } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const API_BASE_URL = "http://localhost/quickcart-api";

// Fix default Leaflet marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom driver icon
const createDriverIcon = (isOnline: boolean) =>
  L.divIcon({
    className: "custom-driver-marker",
    html: `<div style="
      background: ${isOnline ? "hsl(142, 70%, 45%)" : "hsl(220, 10%, 45%)"};
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
      display: flex;
      align-items: center;
      justify-content: center;
    ">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="white" stroke="white" stroke-width="2">
        <rect x="1" y="3" width="15" height="13" rx="2" ry="2"/>
        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/>
        <circle cx="5.5" cy="18.5" r="2.5"/>
        <circle cx="18.5" cy="18.5" r="2.5"/>
      </svg>
    </div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
  });

interface LiveDriver {
  driver_id: number;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
  is_online: boolean;
  updated_at: string | null;
}

function MapUpdater({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);
  return null;
}

export default function AdminTracking() {
  const [selectedDriverId, setSelectedDriverId] = useState<number | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    20.5937, 78.9629, // default center (India)
  ]);

  const {
    data: drivers = [],
    isLoading,
    refetch,
  } = useQuery<LiveDriver[]>({
    queryKey: ["live-drivers"],
    queryFn: async () => {
      const res = await fetch(
        `${API_BASE_URL}/tracking/get_driver_locations.php`
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Failed to load driver locations");
      }
      return (json.data || []) as LiveDriver[];
    },
    refetchInterval: 5000, // auto refresh every 5 seconds
  });

  // Drivers that have coordinates
  const driversWithCoords = drivers.filter(
    (d) => d.latitude !== null && d.longitude !== null
  );

  const onlineDrivers = drivers.filter((d) => d.is_online);

  // Update map center when data changes
  useEffect(() => {
    if (selectedDriverId) {
      const d = driversWithCoords.find((d) => d.driver_id === selectedDriverId);
      if (d && d.latitude !== null && d.longitude !== null) {
        setMapCenter([d.latitude, d.longitude]);
      }
    } else if (driversWithCoords.length > 0) {
      const first = driversWithCoords[0];
      setMapCenter([first.latitude!, first.longitude!]);
    }
  }, [driversWithCoords, selectedDriverId]);

  const selectedDriver =
    selectedDriverId !== null
      ? drivers.find((d) => d.driver_id === selectedDriverId) || null
      : null;

  return (
    <AdminLayout
      title="Live Tracking"
      description="Real-time driver location tracking"
    >
      <div className="grid gap-6 lg:grid-cols-4">
        <div className="lg:col-span-3">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg">Live Map</CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="h-[500px] w-full">
                <MapContainer
                  center={mapCenter}
                  zoom={13}
                  style={{ height: "100%", width: "100%" }}
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <MapUpdater center={mapCenter} />

                  {driversWithCoords.map((d) => (
                    <Marker
                      key={d.driver_id}
                      position={[d.latitude!, d.longitude!]}
                      icon={createDriverIcon(d.is_online)}
                      eventHandlers={{
                        click: () => setSelectedDriverId(d.driver_id),
                      }}
                    >
                      <Popup>
                        <div className="min-w-[180px]">
                          <p className="font-medium">
                            {d.full_name || "Unknown Driver"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {d.phone}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Last update:{" "}
                            {d.updated_at
                              ? new Date(d.updated_at).toLocaleTimeString()
                              : "N/A"}
                          </p>
                        </div>
                      </Popup>
                    </Marker>
                  ))}
                </MapContainer>
              </div>
              {isLoading && (
                <p className="p-4 text-sm text-muted-foreground">
                  Loading drivers…
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                  <Truck className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {onlineDrivers.length}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Drivers Online
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Drivers list */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Active Drivers</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {onlineDrivers.length === 0 ? (
                <div className="text-center py-4">
                  <MapPin className="mx-auto h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground mt-2">
                    No drivers online
                  </p>
                </div>
              ) : (
                onlineDrivers.map((d) => (
                  <button
                    key={d.driver_id}
                    className={`w-full text-left p-3 rounded-lg border flex items-center gap-3 transition-colors ${selectedDriverId === d.driver_id
                      ? "bg-primary/10 border-primary/40"
                      : "bg-background hover:bg-muted/50"
                      }`}
                    onClick={() => setSelectedDriverId(d.driver_id)}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                      <User className="h-4 w-4 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-sm">
                        {d.full_name || "Unknown"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {d.phone || "-"}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs"
                    >
                      Online
                    </Badge>
                  </button>
                ))
              )}
            </CardContent>
          </Card>

          {/* Selected driver details */}
          {selectedDriver && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Driver Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Name</p>
                  <p className="font-medium">
                    {selectedDriver.full_name}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Phone</p>
                  <p className="font-medium">
                    {selectedDriver.phone || "-"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Last Updated</p>
                  <p className="font-medium">
                    {selectedDriver.updated_at
                      ? new Date(
                        selectedDriver.updated_at
                      ).toLocaleString()
                      : "N/A"}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}