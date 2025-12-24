import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ProtectedRoute } from "./components/ProtectedRoute";

// Pages
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";

// Student Pages
import StudentDashboard from "./pages/student/StudentDashboard";
import CanteenMenu from "./pages/student/CanteenMenu";
import CategoryItems from "./pages/student/CategoryItems";
import Cart from "./pages/student/Cart";
import Carts from "./pages/student/Carts";
import StudentOrders from "./pages/student/StudentOrders";
import PaymentResult from "./pages/student/PaymentResult";

// Vendor Pages
import VendorDashboard from "./pages/vendor/VendorDashboard";
import MenuManagement from "./pages/vendor/MenuManagement";
import VendorRegister from "./pages/vendor/VendorRegister";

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
              {/* Public Routes */}
              <Route path="/" element={<Landing />} />
              <Route path="/auth" element={<Auth />} />
              
              {/* Student Routes */}
              <Route 
                path="/student/dashboard" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <StudentDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/canteen/:canteenId" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <CanteenMenu />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/canteen/:canteenId/category/:categoryName" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <CategoryItems />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/carts" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <Carts />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/cart" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <Cart />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/cart/:canteenId" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <Cart />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/student/orders" 
                element={
                  <ProtectedRoute allowedRole="student">
                    <StudentOrders />
                  </ProtectedRoute>
                } 
              />
              {/* Payment result is NOT protected to ensure redirect works after payment */}
              <Route 
                path="/student/payment-result" 
                element={<PaymentResult />} 
              />
              
              {/* Vendor Routes */}
              <Route 
                path="/vendor/dashboard" 
                element={
                  <ProtectedRoute allowedRole="vendor">
                    <VendorDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/vendor/menu" 
                element={
                  <ProtectedRoute allowedRole="vendor">
                    <MenuManagement />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/vendor/register" 
                element={
                  <ProtectedRoute allowedRole="vendor">
                    <VendorRegister />
                  </ProtectedRoute>
                } 
              />
              
              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </CartProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
