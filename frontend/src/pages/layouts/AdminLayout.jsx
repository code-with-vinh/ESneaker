import { Outlet, Link, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { useOrderNotifications } from "@/hooks/useOrderNotifications";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Truck,
  ScrollText,
  ArrowLeft,
  Package,
  Menu,
  X,
  Ticket,
  Layers,
  ClipboardList,
  History,
  LogOut,
  Users,
  Tags,
  BadgeDollarSign,
  Sun,
  Moon,
} from "lucide-react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useDispatch, useSelector } from "react-redux";
import { logout } from "@/store/authSlice";
import { setTheme } from "@/store/themeSlice";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const sidebarLinks = [
  { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["ROLE_ADMIN", "ROLE_MANAGER"] },
  { to: "/admin/users", label: "Người dùng", icon: Users, roles: ["ROLE_ADMIN"] },
  { to: "/admin/vouchers", label: "Quản lý Voucher", icon: Ticket, roles: ["ROLE_MANAGER"] },
  { to: "/admin/products", label: "Sản phẩm", icon: Package, roles: ["ROLE_MANAGER", "ROLE_STAFF"] },
  { to: "/admin/variants", label: "Biến thể sản phẩm", icon: Layers, isSubItem: true, roles: ["ROLE_MANAGER", "ROLE_STAFF"] },
  { to: "/admin/brands", label: "Quản lý Thương hiệu", icon: Tags, roles: ["ROLE_MANAGER"] },
  { to: "/admin/inventory", label: "Quản lý kho", icon: ClipboardList, roles: ["ROLE_MANAGER"] },
  { to: "/admin/payment-reconciliation", label: "Đối soát thanh toán", icon: BadgeDollarSign, roles: ["ROLE_ADMIN"] },
  { to: "/admin/shipping", label: "Quản lý vận chuyển", icon: Truck, roles: ["ROLE_MANAGER"] },
  { to: "/admin/audit-log", label: "Nhật ký hệ thống", icon: ScrollText, roles: ["ROLE_ADMIN"] },
];


const SidebarContent = ({ location, setSidebarOpen, handleLogout, user }) => {
  const filteredLinks = sidebarLinks.filter(link => !link.roles || (user && link.roles.includes(user.role)));

  return (
  <>
    {/* Brand */}
    <div className="flex items-center gap-2.5 px-4 h-16 border-b shrink-0">
      <div className="flex items-center justify-center size-9 rounded-xl bg-primary text-primary-foreground font-bold text-sm">
        ES
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-bold tracking-tight">ESneaker</span>
        <span className="text-[10px] text-muted-foreground uppercase tracking-widest">
          Admin Panel
        </span>
      </div>
    </div>

    {/* Back to store - Moved to top */}
    <div className="px-3 py-2 border-b bg-muted/30">
      <Link
        to="/"
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-primary hover:bg-primary/10 transition-colors"
      >
        <ArrowLeft className="size-4" />
        Quay lại cửa hàng
      </Link>
    </div>

      {/* Navigation */}
      <nav className="flex-1 flex flex-col gap-1 p-3">
        {filteredLinks.map((link) => {
          const isActive = location.pathname === link.to;
          return (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setSidebarOpen(false)}
              className={cn(
                "flex items-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200",
                link.isSubItem ? "pl-9 pr-3" : "px-3",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted",
              )}
            >
              <link.icon
                className={cn(
                  "size-4 shrink-0",
                  link.isSubItem && "size-3.5 opacity-80",
                )}
              />
              {link.label}
            </Link>
          );
        })}
      </nav>

    {/* Logout only at bottom */}
    <div className="p-3 border-t">
      <button
        onClick={handleLogout}
        className="flex items-center gap-2 px-3 py-2 w-full rounded-lg text-sm text-destructive hover:bg-destructive/10 transition-colors"
      >
        <LogOut className="size-4" />
        Đăng xuất
      </button>
    </div>
  </>
  );
};

export default function AdminLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { theme } = useSelector((state) => state.theme);
  const { user } = useSelector((state) => state.auth);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  useOrderNotifications();

  const toggleTheme = () => {
    dispatch(setTheme(theme === "dark" ? "light" : "dark"));
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      dispatch(logout());
      toast.success("Đăng xuất thành công");
      navigate("/login");
    } catch (error) {
      console.error("Logout failed", error);
      dispatch(logout());
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* ── Desktop Sidebar ────────────────────────────────── */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 h-screen sticky top-0 border-r bg-card shrink-0">
        <SidebarContent location={location} setSidebarOpen={setSidebarOpen} handleLogout={handleLogout} user={user} />
      </aside>

      {/* ── Mobile Sidebar Overlay ─────────────────────────── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative flex flex-col w-64 h-full bg-card shadow-2xl animate-in slide-in-from-left duration-300">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3 right-3"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="size-4" />
            </Button>
            <SidebarContent location={location} setSidebarOpen={setSidebarOpen} handleLogout={handleLogout} user={user} />
          </aside>
        </div>
      )}

      {/* ── Main ───────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-40 flex items-center gap-3 h-16 px-4 sm:px-6 border-b bg-background/80 backdrop-blur-lg">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="size-5" />
          </Button>
          <div className="flex-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Package className="size-4" />
            <span>Shipping, History & Analytics</span>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="text-muted-foreground hover:text-foreground"
            title="Chuyển chế độ sáng/tối"
          >
            {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      <Toaster richColors position="top-right" closeButton />
    </div>
  );
}
