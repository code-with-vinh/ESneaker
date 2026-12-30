import { createBrowserRouter, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";

import CustomerLayout from "@/pages/layouts/CustomerLayout";
import AdminLayout from "@/pages/layouts/AdminLayout";
import ProtectedRoute from "@/components/ProtectedRoute";

import HomePage from "@/pages/customer/HomePage";
import ProductsPage from "@/pages/customer/ProductsPage";
import ProductDetailPage from "@/pages/customer/ProductDetailPage";
import MyOrdersPage from "@/pages/customer/MyOrdersPage";
import OrderDetailPage from "@/pages/customer/OrderDetailPage";
import CheckoutPage from "@/pages/customer/CheckoutPage";
import CartDetailPage from "@/pages/customer/CartDetailPage";
import ProfilePage from "@/pages/customer/ProfilePage";
import WishlistPage from "@/pages/customer/WishlistPage";
import MyReviewsPage from "@/pages/customer/MyReviewsPage";
import DashboardPage from "@/pages/admin/DashboardPage";
import UserManagementPage from "@/pages/admin/UserManagementPage";
import ShippingManagementPage from "@/pages/admin/ShippingManagementPage";
import AuditLogPage from "@/pages/admin/AuditLogPage";
import ProductManagementPage from "@/pages/admin/ProductManagementPage";
import VoucherManagementPage from "@/pages/admin/VoucherManagementPage";
import ProductVariantPage from "@/pages/admin/ProductVariantPage";
import InventoryPage from "@/pages/admin/InventoryPage";
import BrandManagementPage from "@/pages/admin/BrandManagementPage";
import PaymentReconciliationPage from "@/pages/admin/PaymentReconciliationPage";

import AuthLayout from "@/pages/layouts/AuthLayout";
import LoginPage from "@/pages/auth/LoginPage";
import RegisterPage from "@/pages/auth/RegisterPage";

import { getProductBySlug } from "@/services/productApi";
import { getProductReviews } from "@/services/reviewApi";

// Loader for Product Detail Page: fetches product & initial reviews before transitioning
const productDetailLoader = async ({ params }) => {
  try {
    const product = await getProductBySlug(params.slug);
    if (!product || !product.id) throw new Error("Product not found");
    const reviewData = await getProductReviews(product.id, { page: 0, size: 5 }).catch(() => null);
    return { product, reviewData };
  } catch (error) {
    throw error;
  }
};

const AdminIndexRedirect = () => {
  const { user } = useSelector((state) => state.auth);
  if (user?.role === "ROLE_STAFF") {
    return <Navigate to="/admin/products" replace />;
  }
  return <Navigate to="/admin/dashboard" replace />;
};

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [
      { path: "login", element: <LoginPage /> },
      { path: "register", element: <RegisterPage /> },
    ],
  },
  {
    path: "/",
    element: <CustomerLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "products", element: <ProductsPage /> },
      {
        path: "products/:slug",
        element: <ProductDetailPage />,
        loader: productDetailLoader,
        errorElement: <Navigate to="/products" replace />
      },
      { path: "cart", element: <CartDetailPage /> },
      {
        path: "checkout",
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <CheckoutPage /> },
        ],
      },
      {
        path: "my-orders",
        element: <ProtectedRoute />,
        children: [
          { index: true, element: <MyOrdersPage /> },
          { path: ":orderId", element: <OrderDetailPage /> },
        ],
      },
      {
        path: "profile",
        element: <ProtectedRoute />,
        children: [{ index: true, element: <ProfilePage /> }],
      },
      {
        path: "wishlist",
        element: <ProtectedRoute />,
        children: [{ index: true, element: <WishlistPage /> }],
      },
      {
        path: "my-reviews",
        element: <ProtectedRoute />,
        children: [{ index: true, element: <MyReviewsPage /> }],
      },
    ],
  },
  {
    path: "/admin",
    element: <ProtectedRoute allowedRoles={["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_STAFF"]} />,
    children: [
      {
        path: "",
        element: <AdminLayout />,
        children: [
          { index: true, element: <AdminIndexRedirect /> },
          { path: "dashboard", element: <ProtectedRoute allowedRoles={["ROLE_ADMIN", "ROLE_MANAGER"]}><DashboardPage /></ProtectedRoute> },
          { path: "users", element: <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}><UserManagementPage /></ProtectedRoute> },
          { path: "products", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER", "ROLE_STAFF"]}><ProductManagementPage /></ProtectedRoute> },
          { path: "brands", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER"]}><BrandManagementPage /></ProtectedRoute> },
          { path: "vouchers", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER"]}><VoucherManagementPage /></ProtectedRoute> },
          { path: "variants", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER", "ROLE_STAFF"]}><ProductVariantPage /></ProtectedRoute> },
          { path: "inventory", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER"]}><InventoryPage /></ProtectedRoute> },
          { path: "payment-reconciliation", element: <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}><PaymentReconciliationPage /></ProtectedRoute> },
          { path: "shipping", element: <ProtectedRoute allowedRoles={["ROLE_MANAGER"]}><ShippingManagementPage /></ProtectedRoute> },
          { path: "audit-log", element: <ProtectedRoute allowedRoles={["ROLE_ADMIN"]}><AuditLogPage /></ProtectedRoute> },
        ],
      },
    ],
  },
  {
    path: "*",
    element: <Navigate to="/" replace />,
  },
]);
