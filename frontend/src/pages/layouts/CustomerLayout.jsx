import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { useOrderNotifications } from "@/hooks/useOrderNotifications";
import { Package, ShoppingBag, User, LogOut, Heart, Star, ChevronDown, Settings, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSelector, useDispatch } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { logout } from "@/store/authSlice";
import { clearCartState, fetchCart } from "@/store/cartSlice";
import { setTheme } from "@/store/themeSlice";
import { authService } from "@/services/authService";
import { toast } from "sonner";
import CartSheet from "@/components/cart/CartSheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuGroup,
} from "@/components/ui/dropdown-menu";
import Footer from "./Footer";

export default function CustomerLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  useOrderNotifications();

  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { theme } = useSelector((state) => state.theme);

  const toggleTheme = () => {
    dispatch(setTheme(theme === "dark" ? "light" : "dark"));
  };

  const handleLogout = async () => {
    try {
      await authService.logout();
      dispatch(logout());
      dispatch(clearCartState());
      queryClient.clear();
      toast.success("Đăng xuất thành công");
      dispatch(fetchCart());
      navigate("/");
    } catch (error) {
      console.error("Logout failed", error);
      dispatch(logout());
      dispatch(clearCartState());
      queryClient.clear();
      dispatch(fetchCart());
      navigate("/");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden">
      {/* ── Navbar ──────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b-4 border-black bg-white">
        <div className="mx-auto max-w-7xl flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-3 group relative">
            <div className="absolute -inset-1 bg-cyan-400 blur-md opacity-30 group-hover:opacity-60 transition-opacity"></div>
            <div
              className="flex items-center justify-center px-2 py-1 bg-yellow-400 text-black border-2 border-black font-black text-xl -rotate-3 transition-transform group-hover:scale-110 shadow-[2px_2px_0_0_#000] relative z-10"
              style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}
            >
              ES
            </div>
            <span
              className="text-2xl font-black tracking-widest hidden sm:block text-black relative z-10 mt-1"
              style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}
            >
              ESneaker
            </span>
          </Link>

          {/* Nav links */}
          <nav className="flex items-center gap-4">
            <Link
              to="/"
              className={cn(
                "flex items-center gap-2 px-4 py-1.5 border-2 border-black font-black uppercase tracking-widest text-sm transition-all shadow-[2px_2px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-white",
                location.pathname === "/"
                  ? "bg-cyan-400 text-black"
                  : "text-black",
              )}
            >
              <ShoppingBag className="size-4 stroke-[3px]" />
              <span className="hidden sm:inline">Trang chủ</span>
            </Link>

            <div className="flex items-center gap-2 border-l pl-4">
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                title="Chuyển chế độ sáng/tối"
              >
                {theme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
              </button>

              <CartSheet />

              {isAuthenticated && user?.role === "ROLE_USER" && (
                <Link
                  to="/wishlist"
                  className={cn(
                    "flex items-center gap-2 px-4 py-1.5 border-2 border-black font-black uppercase tracking-widest text-sm transition-all shadow-[2px_2px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none bg-white mr-2",
                    location.pathname === "/wishlist"
                      ? "bg-rose-400 text-black"
                      : "text-black hover:bg-rose-100",
                  )}
                >
                  <Heart className="size-4 stroke-[3px]" />
                  <span className="hidden sm:inline">Yêu thích</span>
                </Link>
              )}

              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger className="flex items-center gap-2.5 px-3 py-1 bg-white border-2 border-black font-black uppercase tracking-widest text-sm transition-all shadow-[2px_2px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none hover:bg-yellow-400 outline-none">
                      <div className="size-7 rounded-none bg-black flex items-center justify-center border border-black shadow-sm transition-all">
                        {user?.avatar ? (
                          <img
                            src={user.avatar}
                            alt="Avatar"
                            className="size-full rounded-none object-cover"
                          />
                        ) : (
                          <User className="size-4 text-white" />
                        )}
                      </div>
                      <span className="hidden sm:inline max-w-[120px] truncate">
                        {user?.fullName || user?.username || "Người dùng"}
                      </span>
                      <ChevronDown className="size-4 stroke-[3px] transition-transform data-[state=open]:rotate-180" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-64 p-0 shadow-[6px_6px_0_0_#000] border-4 border-black rounded-none bg-white"
                    sideOffset={8}
                  >
                    {/* User Profile Summary */}
                    <div className="flex items-center gap-3 p-4 border-b-4 border-black bg-cyan-400 text-black">
                      <div className="size-12 rounded-none bg-black flex items-center justify-center border-2 border-black shrink-0 shadow-[2px_2px_0_0_#000] -rotate-2">
                        {user?.avatar ? (
                          <img
                            src={user.avatar}
                            alt="Avatar"
                            className="size-full object-cover"
                          />
                        ) : (
                          <User className="size-6 text-white" />
                        )}
                      </div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-sm font-black uppercase tracking-wider truncate leading-tight">
                          {user?.fullName || user?.username}
                        </span>
                        <span className="text-[10px] font-bold truncate mt-0.5">
                          {user?.email || "Chưa cập nhật email"}
                        </span>
                      </div>
                    </div>

                    <DropdownMenuGroup className="p-2 gap-1 flex flex-col">
                      <DropdownMenuLabel className="px-2 pb-1 text-[10px] uppercase tracking-widest font-black text-zinc-500">
                        Tài khoản
                      </DropdownMenuLabel>
                      <DropdownMenuItem asChild className="rounded-none focus:bg-yellow-400 focus:text-black font-black uppercase text-sm border-2 border-transparent focus:border-black transition-none cursor-pointer">
                        <Link
                          to="/profile"
                          className="flex items-center py-2 px-2"
                        >
                          <User className="mr-2.5 size-4 stroke-[3px]" />
                          <span className="mt-0.5">Hồ sơ cá nhân</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="rounded-none focus:bg-yellow-400 focus:text-black font-black uppercase text-sm border-2 border-transparent focus:border-black transition-none cursor-pointer">
                        <Link
                          to="/my-orders"
                          className="flex items-center py-2 px-2"
                        >
                          <Package className="mr-2.5 size-4 stroke-[3px]" />
                          <span className="mt-0.5">Đơn hàng của tôi</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild className="rounded-none focus:bg-yellow-400 focus:text-black font-black uppercase text-sm border-2 border-transparent focus:border-black transition-none cursor-pointer">
                        <Link
                          to="/my-reviews"
                          className="flex items-center py-2 px-2"
                        >
                          <Star className="mr-2.5 size-4 stroke-[3px]" />
                          <span className="mt-0.5">Đánh giá của tôi</span>
                        </Link>
                      </DropdownMenuItem>

                      {["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_STAFF"].includes(user?.role) && (
                        <>
                          <div className="h-0.5 bg-black my-1 border-white"></div>
                          <DropdownMenuItem asChild className="rounded-none focus:bg-white focus:text-black bg-black text-white font-black uppercase text-sm border-2 border-black transition-none cursor-pointer mt-1">
                            <Link
                              to={user?.role === "ROLE_STAFF" ? "/admin/products" : "/admin/dashboard"}
                              className="flex items-center py-2 px-2"
                            >
                              <Settings className="mr-2.5 size-4 stroke-[3px]" />
                              <span className="mt-0.5">
                                Quản trị viên
                              </span>
                            </Link>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuGroup>

                    <div className="h-1 bg-black w-full border-t border-white"></div>

                    <div className="p-2">
                      <DropdownMenuItem
                        onClick={handleLogout}
                        className="flex items-center py-2.5 px-2 cursor-pointer bg-rose-500 text-white font-black uppercase text-sm border-2 border-black rounded-none shadow-[2px_2px_0_0_#000] focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-none focus:bg-rose-500 focus:text-white group"
                      >
                        <LogOut className="mr-2.5 size-4 transition-transform stroke-[3px] group-hover:translate-x-1" />
                        <span className="mt-0.5">Đăng xuất</span>
                      </DropdownMenuItem>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link
                  to="/login"
                  className="flex items-center gap-2 px-4 py-1.5 bg-yellow-400 text-black border-2 border-black font-black uppercase tracking-widest text-sm transition-all shadow-[2px_2px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
                >
                  <User className="size-4 stroke-[3px]" />
                  <span className="hidden sm:inline mt-0.5">Đăng nhập</span>
                </Link>
              )}
            </div>
          </nav>
        </div>
      </header>


      {/* ── Content ────────────────────────────────────────── */}
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <Outlet />
        </div>
      </main>

      {/* ── Footer ─────────────────────────────────────────── */}
      <Footer />

      <Toaster richColors position="top-right" closeButton />
    </div>
  );
}
