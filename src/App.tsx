// src/App.tsx

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { CartProvider } from "@/hooks/useCart";
import { ProtectedRoute } from "@/components/admin/ProtectedRoute";

// Pages
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Admin Pages
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminProducts from "./pages/admin/AdminProducts";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminBanners from "./pages/admin/AdminBanners";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminCustomers from "./pages/admin/AdminCustomers";
import AdminDrivers from "./pages/admin/AdminDrivers";
import AdminTracking from "./pages/admin/AdminTracking";

// Store Pages
import StoreHome from "./pages/store/StoreHome";
import StoreProducts from "./pages/store/StoreProducts";
import StoreCategories from "./pages/store/StoreCategories";
import CategoryProducts from "./pages/store/CategoryProducts";
import Cart from "./pages/store/Cart";
import Checkout from "./pages/store/Checkout";
import Orders from "./pages/store/Orders";
import OrderDetails from "./pages/store/OrderDetails";
import StoreAuth from "./pages/store/StoreAuth";
import Profile from "./pages/store/Profile";

// Driver Pages
import DriverApp from "./pages/driver/DriverApp";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <CartProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Store Home (landing page with hero/banner) */}
              <Route path="/" element={<StoreHome />} />

              {/* Store Routes */}
              {/* /shop -> show all products */}
              <Route path="/shop" element={<StoreProducts />} />
              <Route path="/shop/products" element={<StoreProducts />} />
              <Route path="/shop/categories" element={<StoreCategories />} />
              <Route path="/shop/category/:id" element={<CategoryProducts />} />
              <Route path="/shop/cart" element={<Cart />} />
              <Route path="/shop/checkout" element={<Checkout />} />
              <Route path="/shop/orders" element={<Orders />} />
              <Route path="/shop/order/:id" element={<OrderDetails />} />
              <Route path="/shop/auth" element={<StoreAuth />} />
              <Route path="/shop/profile" element={<Profile />} />

              {/* Driver Routes */}
              <Route path="/driver" element={<DriverApp />} />

              {/* Admin Routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/products"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminProducts />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/categories"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminCategories />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/banners"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminBanners />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/orders"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminOrders />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/customers"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminCustomers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/drivers"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminDrivers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tracking"
                element={
                  <ProtectedRoute requireAdmin>
                    <AdminTracking />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </CartProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;