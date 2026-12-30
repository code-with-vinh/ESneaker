import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchAllOrders, changeOrderStatus, updateTrackingCode } from "@/store/orderSlice";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import {
  Truck,
  Package,
  ClipboardCheck,
  PackageCheck,
  CircleCheckBig,
  XCircle,
  ChevronLeft,
  Search,
  FileText,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  CalendarDays,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

// ─── Constants ───────────────────────────────────────────────
const STATUS_STEPS = [
  { key: "PENDING", label: "Pending", icon: Package },
  { key: "CONFIRMED", label: "Processing", icon: ClipboardCheck },
  { key: "SHIPPING", label: "Shipped", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: PackageCheck },
];

const STATUS_INDEX = { PENDING: 0, CONFIRMED: 1, SHIPPING: 2, DELIVERED: 3, CANCELLED: -1 };

const statusTabs = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "CANCELLED", label: "Đã hủy" },
];

const nextStatusMap = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPING", "CANCELLED"],
  SHIPPING: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

const statusLabels = {
  PENDING: "Chờ xử lý",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao",
  DELIVERED: "Đã giao",
  CANCELLED: "Đã hủy",
};

const paymentLabels = {
  COD: "COD",
  CREDIT_CARD: "Credit Card",
  BANK_TRANSFER: "Bank Transfer",
  E_WALLET: "E-Wallet",
  VNPAY: "VNPay",
  MOMO: "MoMo",
};

// ─── Helpers ─────────────────────────────────────────────────
function fmt(n) {
  return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(n || 0);
}

function fmtDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// ─── Status Stepper ──────────────────────────────────────────
function StatusStepper({ currentStatus }) {
  const currentIdx = STATUS_INDEX[currentStatus] ?? -1;
  const isCancelled = currentStatus === "CANCELLED";

  return (
    <div className="w-full">
      {isCancelled ? (
        <div className="flex items-center justify-center gap-3 py-4 px-6 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900">
          <XCircle className="size-6 text-red-500" />
          <span className="text-red-600 dark:text-red-400 font-semibold text-lg">Đơn hàng đã bị hủy</span>
        </div>
      ) : (
        <div className="flex items-center justify-between">
          {STATUS_STEPS.map((step, idx) => {
            const isCompleted = idx <= currentIdx;
            const isCurrent = idx === currentIdx;
            const Icon = step.icon;

            return (
              <div key={step.key} className="flex items-center flex-1 last:flex-initial">
                {/* Step circle */}
                <div className="flex flex-col items-center gap-2">
                  <motion.div
                    initial={false}
                    animate={{
                      scale: isCurrent ? 1.1 : 1,
                      backgroundColor: isCompleted
                        ? "var(--color-primary)"
                        : "hsl(var(--muted))",
                    }}
                    className={`relative flex items-center justify-center size-14 rounded-full transition-shadow ${
                      isCurrent ? "ring-4 ring-primary/20 shadow-lg" : ""
                    }`}
                  >
                    <Icon className={`size-6 ${isCompleted ? "text-primary-foreground" : "text-muted-foreground"}`} />
                    {isCompleted && idx < currentIdx && (
                      <CircleCheckBig className="absolute -bottom-0.5 -right-0.5 size-5 text-green-500 bg-background rounded-full" />
                    )}
                  </motion.div>
                  <span className={`text-xs font-medium whitespace-nowrap ${
                    isCompleted ? "text-primary" : "text-muted-foreground"
                  }`}>
                    {step.label}
                  </span>
                </div>
                {/* Connector line */}
                {idx < STATUS_STEPS.length - 1 && (
                  <div className="flex-1 mx-3 h-0.5 rounded-full relative overflow-hidden bg-muted">
                    <motion.div
                      initial={false}
                      animate={{ width: idx < currentIdx ? "100%" : "0%" }}
                      transition={{ duration: 0.5, ease: "easeInOut" }}
                      className="absolute inset-y-0 left-0 bg-primary rounded-full"
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Order List Item ─────────────────────────────────────────
function OrderRow({ order, onClick, isSelected }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      onClick={onClick}
      className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all border ${
        isSelected
          ? "bg-primary/5 border-primary/30 shadow-sm"
          : "bg-card border-transparent hover:bg-muted/50 hover:border-border"
      }`}
    >
      <div className="flex items-center justify-center size-10 rounded-lg bg-muted shrink-0">
        <Package className="size-5 text-muted-foreground" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold font-mono">{order.orderCode || order.id}</p>
        <p className="text-xs text-muted-foreground truncate">{order.customerName || order.user?.fullName}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-semibold">{fmt(order.total || order.totalPrice)}</p>
        <StatusPill status={order.status} />
      </div>
    </motion.div>
  );
}

function StatusPill({ status }) {
  const colors = {
    PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    CONFIRMED: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400",
    SHIPPING: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400",
    DELIVERED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400",
    CANCELLED: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400",
  };
  return (
    <span className={`inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${colors[status] || "bg-muted text-muted-foreground"}`}>
      {statusLabels[status] || status}
    </span>
  );
}

// ─── Main Page ───────────────────────────────────────────────
export default function ShippingManagementPage() {
  const dispatch = useDispatch();
  const { allOrders = [], allOrdersLoading = false, statusUpdating = false } = useSelector(
    (s) => s.orders,
  ) || {};

  const [activeTab, setActiveTab] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingCodeInput, setTrackingCodeInput] = useState("");

  useEffect(() => {
    if (selectedOrder) {
      setTrackingCodeInput(selectedOrder.trackingNumber || selectedOrder.ghnOrderCode || "");
    }
  }, [selectedOrder]);

  useEffect(() => {
    dispatch(fetchAllOrders());
  }, [dispatch]);

  // Auto-select first order
  useEffect(() => {
    if (allOrders.length > 0 && !selectedOrder) {
      setSelectedOrder(allOrders[0]);
    }
  }, [allOrders]);

  const filtered = useMemo(() => {
    let list = allOrders;
    if (activeTab !== "ALL") list = list.filter((o) => o.status === activeTab);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          (o.orderCode || o.id || "").toLowerCase().includes(q) ||
          (o.customerName || o.user?.fullName || "").toLowerCase().includes(q) ||
          (o.customerPhone || o.user?.phone || "").includes(q),
      );
    }
    return list;
  }, [allOrders, activeTab, search]);

  const handleStatusChange = async (newStatus) => {
    if (!selectedOrder) return;
    try {
      await dispatch(
        changeOrderStatus({ orderCode: selectedOrder.orderCode || selectedOrder.id, newStatus }),
      ).unwrap();
      toast.success(`Đã cập nhật: ${statusLabels[selectedOrder.status]} → ${statusLabels[newStatus]}`);
      setSelectedOrder((prev) => prev ? { ...prev, status: newStatus } : null);
      dispatch(fetchAllOrders());
    } catch {
      toast.error("Cập nhật trạng thái thất bại");
    }
  };

  const handleTrackingCodeChange = async () => {
    if (!selectedOrder || !trackingCodeInput.trim()) return;
    try {
      await dispatch(
        updateTrackingCode({ orderCode: selectedOrder.orderCode || selectedOrder.id, trackingCode: trackingCodeInput.trim() }),
      ).unwrap();
      toast.success("Đã cập nhật mã vận đơn");
      setSelectedOrder((prev) => prev ? { ...prev, trackingNumber: trackingCodeInput.trim() } : null);
      dispatch(fetchAllOrders());
    } catch {
      toast.error("Cập nhật mã vận đơn thất bại");
    }
  };

  const order = selectedOrder;
  const items = order?.items || order?.orderDetails || [];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center size-10 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
          <Truck className="size-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Quản lý vận chuyển</h1>
          <p className="text-sm text-muted-foreground">Theo dõi và cập nhật trạng thái đơn hàng</p>
        </div>
      </div>

      <div className="flex gap-5 items-start" style={{ minHeight: "calc(100vh - 220px)" }}>
        {/* ─── LEFT: Order List ─── */}
        <Card className="w-80 shrink-0 flex flex-col overflow-hidden">
          <CardContent className="p-0 flex flex-col h-full">
            {/* Tabs */}
            <div className="flex gap-1 p-3 overflow-x-auto border-b">
              {statusTabs.map((tab) => {
                const count = tab.value === "ALL"
                  ? allOrders.length
                  : allOrders.filter((o) => o.status === tab.value).length;
                return (
                  <button
                    key={tab.value}
                    onClick={() => setActiveTab(tab.value)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-all ${
                      activeTab === tab.value
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {tab.label}
                    {count > 0 && <span className="ml-1 opacity-70">({count})</span>}
                  </button>
                );
              })}
            </div>
            {/* Search */}
            <div className="px-3 py-2 border-b">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm đơn hàng..."
                  className="w-full pl-8 pr-3 py-1.5 text-sm bg-muted/50 border rounded-lg outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
            {/* List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1" style={{ maxHeight: "calc(100vh - 360px)" }}>
              {allOrdersLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 w-full rounded-xl" />
                ))
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Package className="size-10 mb-3 opacity-30" />
                  <p className="text-sm">Không tìm thấy đơn hàng</p>
                </div>
              ) : (
                <AnimatePresence>
                  {filtered.map((o) => (
                    <OrderRow
                      key={o.id || o.orderCode}
                      order={o}
                      isSelected={(o.orderCode || o.id) === (order?.orderCode || order?.id)}
                      onClick={() => setSelectedOrder(o)}
                    />
                  ))}
                </AnimatePresence>
              )}
            </div>
          </CardContent>
        </Card>

        {/* ─── RIGHT: Order Detail ─── */}
        {order ? (
          <div className="flex-1 space-y-5">
            {/* Stepper */}
            <Card>
              <CardContent className="py-6 px-8">
                <StatusStepper currentStatus={order.status} />
              </CardContent>
            </Card>

            {/* Main content: 2-column layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Left column: Order items table */}
              <div className="lg:col-span-2 space-y-5">
                <Card>
                  <CardContent className="p-5">
                    {/* Order header */}
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="text-lg font-bold">
                          Order Number: #{order.orderCode || order.id}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {fmtDate(order.orderDate || order.createdAt)}
                        </p>
                      </div>
                      {/* Status dropdown */}
                      {nextStatusMap[order.status]?.length > 0 && (
                        <Select
                          value={order.status}
                          onValueChange={(val) => handleStatusChange(val)}
                          disabled={statusUpdating}
                        >
                          <SelectTrigger className="w-[160px]">
                            <SelectValue>{statusLabels[order.status]}</SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={order.status} disabled>
                              {statusLabels[order.status]} (hiện tại)
                            </SelectItem>
                            {nextStatusMap[order.status].map((s) => (
                              <SelectItem key={s} value={s}>
                                {statusLabels[s]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>

                    {/* Product table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-muted-foreground">
                            <th className="text-left py-3 font-medium w-20">Image</th>
                            <th className="text-left py-3 font-medium">Name</th>
                            <th className="text-right py-3 font-medium">Price</th>
                            <th className="text-center py-3 font-medium">Quantity</th>
                            <th className="text-right py-3 font-medium">Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map((item, i) => {
                            const name = item.name || item.productVariant?.product?.name || "—";
                            const image = item.image || item.productVariant?.product?.images?.[0]?.url || "https://placehold.co/80x80?text=Shoe";
                            const price = item.price || 0;
                            const qty = item.quantity || 1;
                            return (
                              <tr key={i} className="border-b last:border-b-0 hover:bg-muted/30 transition-colors">
                                <td className="py-3">
                                  <img
                                    src={image}
                                    alt={name}
                                    className="size-14 rounded-lg object-cover border"
                                  />
                                </td>
                                <td className="py-3">
                                  <p className="font-medium text-primary hover:underline cursor-default">{name}</p>
                                  {(item.size || item.color) && (
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      {item.size && `Size ${item.size}`}
                                      {item.size && item.color && " · "}
                                      {item.color}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 text-right font-mono">{fmt(price)}</td>
                                <td className="py-3 text-center">{qty}</td>
                                <td className="py-3 text-right font-mono font-medium">{fmt(price * qty)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Status update buttons */}
                {nextStatusMap[order.status]?.length > 0 && (
                  <Card>
                    <CardContent className="p-5">
                      <p className="text-sm font-semibold mb-3">Cập nhật trạng thái</p>
                      <div className="flex gap-2 flex-wrap">
                        {nextStatusMap[order.status].map((s) => (
                          <Button
                            key={s}
                            variant={s === "CANCELLED" ? "destructive" : "default"}
                            size="sm"
                            disabled={statusUpdating}
                            onClick={() => handleStatusChange(s)}
                            className="gap-2"
                          >
                            {statusUpdating && <RefreshCw className="size-3 animate-spin" />}
                            {statusLabels[s]}
                          </Button>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Tracking Code Input */}
                <Card>
                  <CardContent className="p-5">
                    <p className="text-sm font-semibold mb-3">Mã vận đơn</p>
                    <div className="flex gap-2">
                      <input
                        value={trackingCodeInput}
                        onChange={(e) => setTrackingCodeInput(e.target.value)}
                        placeholder="Nhập mã vận đơn..."
                        className="flex-1 px-3 py-1.5 text-sm bg-muted/50 border rounded-lg outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <Button
                        size="sm"
                        disabled={statusUpdating || !trackingCodeInput.trim()}
                        onClick={handleTrackingCodeChange}
                        className="gap-2 shrink-0"
                      >
                        {statusUpdating && <RefreshCw className="size-3 animate-spin" />}
                        Lưu mã
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Right column: Summary + Consumer Details */}
              <div className="space-y-5">
                {/* Summary */}
                <Card>
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-base font-bold">Summary</h3>
                      <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                        <FileText className="size-3.5" />
                        Invoice
                      </Button>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className="font-mono">{fmt(order.subtotal || order.totalPrice)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Shipping</span>
                        <span className="font-mono">{fmt(order.shippingFee || 0)}</span>
                      </div>
                      {(order.discount > 0) && (
                        <div className="flex justify-between text-green-600">
                          <span>Discount</span>
                          <span className="font-mono">-{fmt(order.discount)}</span>
                        </div>
                      )}
                      {order.voucherCode && (
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Voucher</span>
                          <span className="font-mono bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded">
                            {order.voucherCode}
                          </span>
                        </div>
                      )}
                      <div className="pt-2.5 mt-2.5 border-t flex justify-between font-bold text-base">
                        <span>Total</span>
                        <span className="font-mono text-primary">{fmt(order.total || order.totalPrice)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Consumer Details */}
                <Card>
                  <CardContent className="p-5">
                    <h3 className="text-base font-bold mb-4">Consumer Details</h3>
                    <div className="space-y-3.5 text-sm">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Name</p>
                        <p className="font-medium text-primary">{order.customerName || order.user?.fullName || "—"}</p>
                      </div>
                      <div className="flex items-start gap-2">
                        <Mail className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Email Address</p>
                          <p>{order.customerEmail || order.user?.email || "—"}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Shipping Address</p>
                          <p>{order.shippingAddress || "—"}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <Phone className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Phone</p>
                          <p>{order.customerPhone || order.user?.phone || "—"}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CalendarDays className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Delivery Slot</p>
                          <p>Standard Delivery | Approx 5 to 7 Days</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <CreditCard className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">Payment Mode</p>
                          <p className="font-medium">{paymentLabels[order.paymentMethod] || order.paymentMethod}</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <Truck className="size-16 mx-auto mb-4 opacity-20" />
              <p className="text-lg font-medium">Chọn đơn hàng để xem chi tiết</p>
              <p className="text-sm mt-1">Chọn một đơn hàng từ danh sách bên trái</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
