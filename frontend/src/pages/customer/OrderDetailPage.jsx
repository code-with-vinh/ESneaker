import { useEffect, useState } from "react";
import { useParams, Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrderDetail, clearCurrentOrder } from "@/store/orderSlice";
import apiClient from "@/services/apiClient";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaymentStatusBadge } from "@/components/PaymentStatusBadge";
import { PaymentMethodBadge } from "@/components/PaymentMethodBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  MapPin,
  Phone,
  Receipt,
  CreditCard,
  User,
  CheckCircle2,
  Loader2,
  Timer,
  Copy,
  Star,
  Truck
} from "lucide-react";
import { connect, disconnect, onOrderStatusChange } from "@/services/websocket";
import { ReviewDialog } from "@/components/ReviewDialog";
import { getReviewedProductIdsByOrder } from "@/services/reviewApi";

function formatCurrency(n) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(n);
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const dispatch = useDispatch();
  const location = useLocation();
  const navigate = useNavigate();
  const { currentOrder: order, currentOrderLoading: loading } = useSelector(
    (s) => s.orders,
  ) || {};

  const [timeLeft, setTimeLeft] = useState(null);
  const [bankConfig, setBankConfig] = useState(null);

  // Review state
  const [reviewData, setReviewData] = useState(null);
  const [reviewedProducts, setReviewedProducts] = useState(new Set());

  useEffect(() => {
    if (order?.id && order?.status === "DELIVERED") {
      getReviewedProductIdsByOrder(order.id)
        .then(res => {
          if (Array.isArray(res)) {
            setReviewedProducts(new Set(res));
          }
        })
        .catch(err => console.error("Could not fetch reviewed products", err));
    }
  }, [order?.id, order?.status]);

  useEffect(() => {
    dispatch(fetchOrderDetail(orderId));

    // Fetch bank config from Backend
    apiClient.get("/payments/config")
      .then(res => setBankConfig(res.data))
      .catch(err => console.error("Could not fetch bank config", err));

    // Show success toast if redirected from checkout
    if (location.state?.showSuccess) {
      toast.success("Đặt hàng thành công! Đơn hàng của bạn đang được xử lý.");
      window.history.replaceState({}, document.title);
    }

    return () => dispatch(clearCurrentOrder());
  }, [dispatch, orderId, location.state]);

  // Countdown timer logic
  useEffect(() => {
    if (order?.status === "PENDING" && order?.createdAt && order?.paymentMethod === "BANK_TRANSFER") {
      const createdTime = new Date(order.createdAt).getTime();
      const endTime = createdTime + 5 * 60 * 1000;

      const timer = setInterval(() => {
        const now = new Date().getTime();
        const diff = Math.max(0, Math.floor((endTime - now) / 1000));
        setTimeLeft(prev => prev !== diff ? diff : prev);
        if (diff <= 0) {
          clearInterval(timer);
          dispatch(fetchOrderDetail(orderId));
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [order?.status, order?.createdAt, order?.paymentMethod, dispatch, orderId]);

  // Status Polling logic (Tự động làm mới mỗi 3 giây để nhận trạng thái từ SePay nhanh nhất)
  useEffect(() => {
    let pollInterval;
    if (order?.status === "PENDING" && order?.paymentMethod === "BANK_TRANSFER") {
      pollInterval = setInterval(() => {
        // Chỉ fetch nếu không đang loading để tránh spam
        dispatch(fetchOrderDetail(orderId));
      }, 3000);
    }
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [order?.status, order?.paymentMethod, orderId, dispatch]);

  // Real-time WebSocket Listeners (Nhận thông báo confirm ngay lập tức)
  useEffect(() => {
    // Kết nối socket
    connect();

    const unsubscribe = onOrderStatusChange((event) => {
      // Nếu ID đơn hàng khớp và là event thanh toán thành công
      if (event.type === "PAYMENT_SUCCESS" && event.orderId === order?.orderCode) {
        toast.success("Thanh toán thành công! Đang cập nhật trạng thái...");
        dispatch(fetchOrderDetail(orderId));
      }
    });

    return () => {
      unsubscribe();
      // Không disconnect ở đây vì có thể web còn nhiều chỗ dùng chung socket
    };
  }, [order?.orderCode, orderId, dispatch]);

  const formatTime = (seconds) => {
    if (seconds === null) return "00:00";
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Chỉ hiển thị Skeleton khi lần đầu load (chưa có dữ liệu order)
  if (!order && loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-64 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
          <Skeleton className="h-80 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  // Nếu không có dữ liệu order (kể cả khi đã hết loading)
  if (!order) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
        <Receipt className="size-16 text-gray-200 mb-4" />
        <h2 className="text-xl font-bold text-gray-800">Không tìm thấy đơn hàng</h2>
        <p className="text-gray-500 mb-6">Có thể đơn hàng đã bị xóa hoặc mã đơn hàng không hợp lệ.</p>
        <Button onClick={() => navigate("/my-orders")}>Quay lại danh sách</Button>
      </div>
    );
  }

  const subtotal = order?.orderDetails?.reduce((acc, item) => acc + (item.price * item.quantity), 0) || 0;
  const shippingFee = Number(order?.shippingFee || 0);
  const discountAmount = Math.max(0, subtotal + shippingFee - (order?.totalPrice || 0));
  const displayVoucher = order?.voucherCode || order?.voucher_code;

  return (
    <div className="relative min-h-screen bg-zinc-50 font-sans text-black pb-16 overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply pointer-events-none"></div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
        className="space-y-8 container mx-auto px-4 py-8 lg:py-16 max-w-5xl relative z-10"
      >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-8 mt-4">
        <Link to="/my-orders">
          <Button className="gap-2 h-12 px-6 rounded-none border-4 border-black bg-white text-black font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] hover:bg-yellow-400 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all">
            <ArrowLeft className="size-5 stroke-[3px]" />
            QUAY LẠI
          </Button>
        </Link>
        <div className="flex-1 border-4 border-black bg-cyan-400 p-4 shadow-[6px_6px_0_0_#000] rotate-1">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-black uppercase tracking-widest bg-white px-3 py-1 border-2 border-black shadow-[2px_2px_0_0_#000] -rotate-1 w-fit">
              #{order?.orderCode}
            </h1>
            <div className="-rotate-1"><OrderStatusBadge status={order?.status} /></div>
          </div>
          <p className="text-xs sm:text-sm font-bold uppercase tracking-widest text-black mt-3 bg-yellow-400 w-fit px-2 py-1 border-2 border-black shadow-[2px_2px_0_0_#000]">
            ĐẶT LÚC: {order?.createdAt ? formatDate(order.createdAt) : "ĐANG TẢI..."}
          </p>
        </div>
      </div>

      {/* QR Payment Section for Bank Transfer */}
      {order?.paymentMethod === "BANK_TRANSFER" && order?.status === "PENDING" && (
        <Card className={`border-4 border-black shadow-[8px_8px_0_0_#000] rounded-none mb-8 relative z-20 transition-all ${timeLeft < 60 ? 'bg-rose-500 hover:-translate-y-1' : 'bg-yellow-400 hover:-rotate-1'}`}>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <div className="shrink-0 bg-white p-4 border-4 border-black shadow-[4px_4px_0_0_#000] flex flex-col items-center -rotate-1">
                <img
                  src={`https://img.vietqr.io/image/${bankConfig?.bankName || 'MB'}-${bankConfig?.accountNumber || '0000000000'}-compact2.png?amount=${order?.totalPrice || 0}&addInfo=${order?.orderCode || ''}&accountName=${encodeURIComponent(bankConfig?.accountName || 'STORE')}`}
                  alt="QR Thanh toán"
                  className="size-64 object-contain"
                />
                <p className="text-xs font-black bg-cyan-400 px-2 py-1 border-2 border-black text-black mt-3 uppercase tracking-widest rotate-1">VietQR / NAPAS</p>

                {/* Countdown display inside the QR box */}
                <div className={`mt-4 px-4 py-2 flex items-center gap-2 border-4 border-black shadow-[2px_2px_0_0_#000] ${timeLeft < 60 ? 'bg-rose-600 text-white animate-pulse' : 'bg-white text-black'}`}>
                  <Timer className="size-5 stroke-[3px]" />
                  <span className="font-mono font-black text-lg tracking-widest">{formatTime(timeLeft)}</span>
                </div>
              </div>

              <div className="flex-1 space-y-4">
                <div className="flex items-center justify-between bg-white border-4 border-black p-3 shadow-[4px_4px_0_0_#000]">
                  <div className="flex items-center gap-2 text-black">
                    <CheckCircle2 className="size-6 stroke-[3px]" />
                    <h2 className="font-black uppercase tracking-widest text-lg">QUÉT MÃ ĐỂ THANH TOÁN</h2>
                  </div>
                  {timeLeft <= 0 && <span className="text-white font-black uppercase text-sm bg-rose-500 px-3 py-1 border-2 border-black">ĐÃ HẾT HẠN!</span>}
                </div>

                <div className="grid gap-3 text-sm">
                  <div className="flex justify-between items-center bg-white p-3 border-4 border-black shadow-[4px_4px_0_0_#000]">
                    <span className="font-black uppercase text-xs sm:text-sm tracking-widest">Ngân hàng:</span>
                    <span className="font-black text-rose-500 lg:text-lg">{bankConfig?.bankName || 'MB'}</span>
                  </div>
                  <div className="flex justify-between items-center bg-white p-3 border-4 border-black shadow-[4px_4px_0_0_#000]">
                    <span className="font-black uppercase text-xs sm:text-sm tracking-widest">Chủ tài khoản:</span>
                    <span className="font-black uppercase bg-black text-white px-2 py-1">{bankConfig?.accountName || 'ESNEAKER STORE'}</span>
                  </div>
                  <div className="flex justify-between items-center bg-white p-3 border-4 border-black shadow-[4px_4px_0_0_#000]">
                    <span className="font-black uppercase text-xs sm:text-sm tracking-widest">Số tài khoản:</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-lg text-black">{bankConfig?.accountNumber || '0000000000'}</span>
                      <Button
                        className="rounded-none border-2 border-black bg-yellow-400 hover:bg-yellow-500 shadow-[2px_2px_0_0_#000]"
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(bankConfig?.accountNumber || '0000000000');
                          toast.success("Đã sao chép số tài khoản");
                        }}
                      >
                        <Copy className="size-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex justify-between items-center bg-white p-3 border-4 border-black shadow-[4px_4px_0_0_#000]">
                    <span className="font-black uppercase text-xs sm:text-sm tracking-widest">Số tiền:</span>
                    <span className="font-black text-rose-500 text-lg sm:text-xl border-b-4 border-black px-2">{formatCurrency(order.totalPrice)}</span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 bg-cyan-400 p-3 border-4 border-black shadow-[4px_4px_0_0_#000]">
                    <span className="font-black uppercase text-xs sm:text-sm tracking-widest">Nội dung (Bắt buộc):</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-black bg-white px-3 py-1 border-4 border-black">{order?.orderCode}</span>
                      <Button
                        className="rounded-none border-2 border-black bg-rose-500 hover:bg-rose-600 text-white shadow-[2px_2px_0_0_#000]"
                        size="icon"
                        onClick={() => {
                          navigator.clipboard.writeText(order?.orderCode || "");
                          toast.success("Đã sao chép nội dung");
                        }}
                      >
                        <Receipt className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 bg-white border-4 border-black p-4 shadow-[4px_4px_0_0_#000] rotate-1 mt-4">
                  <p className="text-sm font-black uppercase text-cyan-500 flex items-center gap-2">
                    <Loader2 className="size-5 stroke-[4px] animate-spin" />
                    ĐANG ĐỢI XÁC NHẬN TỰ ĐỘNG...
                  </p>
                  <p className="text-xs font-bold uppercase text-black bg-rose-500 text-white p-2 border-2 border-black inline-block">
                    * ĐƠN HÀNG SẼ BỊ HỦY NẾU KHÔNG THANH TOÁN TRONG 5 PHÚT.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* ── Left Column ──────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-8">
          {/* Items */}
          <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] relative z-10 transition-transform">
            <CardHeader className="pb-4 border-b-4 border-black bg-rose-500 p-4">
              <CardTitle className="text-lg font-black uppercase tracking-widest text-white flex items-center gap-2">
                <Receipt className="size-5 stroke-[3px]" />
                SẢN PHẨM ({order.orderDetails?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-0 p-0">
              {order.orderDetails?.map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-4 px-6 py-6 border-b-4 border-black last:border-b-0 hover:bg-zinc-50"
                >
                  <img
                    src={item.productVariant?.product?.images?.[0]?.url || "https://placehold.co/100"}
                    alt={item.productVariant?.product?.name}
                    className="size-20 rounded-none border-2 border-black shadow-[2px_2px_0_0_#000] object-cover mix-blend-multiply"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-black uppercase text-sm sm:text-base text-black tracking-wider line-clamp-2">{item.productVariant?.product?.name}</p>
                    <p className="inline-block mt-2 text-xs font-bold uppercase uppercase bg-yellow-400 border-2 border-black px-1 text-black">
                      SIZE: {item.productVariant?.size} · MÀU: {item.productVariant?.color}
                    </p>

                    {/* Review Button & Dialog */}
                    {order.status === "DELIVERED" && !reviewedProducts.has(item.productVariant?.product?.id) && (
                      <Button
                        size="sm"
                        className="mt-3 h-8 px-4 border-4 border-black bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-none shadow-[2px_2px_0_0_#000] hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000] hover:bg-yellow-400 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all block"
                        onClick={() => setReviewData({
                          orderId: order.id,
                          productId: item.productVariant?.product?.id,
                          name: item.productVariant?.product?.name,
                          image: item.productVariant?.product?.images?.[0]?.url
                        })}
                      >
                        <Star className="size-3 stroke-[3px] inline mr-1" />
                        ĐÁNH GIÁ SẢN PHẨMN
                      </Button>
                    )}
                    {order.status === "DELIVERED" && reviewedProducts.has(item.productVariant?.product?.id) && (
                      <Button
                        size="sm"
                        className="mt-3 h-8 px-4 border-4 border-black bg-cyan-400 text-black font-black uppercase tracking-widest text-[10px] rounded-none shadow-[2px_2px_0_0_#000] hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000] hover:bg-cyan-300 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all block"
                        onClick={() => setReviewData({
                          orderId: order.id,
                          productId: item.productVariant?.product?.id,
                          name: item.productVariant?.product?.name,
                          image: item.productVariant?.product?.images?.[0]?.url,
                          isViewMode: true
                        })}
                      >
                        <CheckCircle2 className="size-3 stroke-[3px] inline mr-1" />
                        XEM ĐÁNH GIÁ
                      </Button>
                    )}

                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base sm:text-lg font-black text-rose-500 bg-black px-2 border-2 border-black inline-block shadow-[2px_2px_0_0_#000] rotate-1">
                      {formatCurrency(item.price)}
                    </p>
                    <p className="text-sm font-black uppercase text-black mt-2 bg-white border-2 border-black px-1 mx-auto w-fit">
                      x {item.quantity}
                    </p>
                  </div>
                </motion.div>
              ))}

              {/* Review Dialog */}
              <ReviewDialog
                isOpen={!!reviewData}
                onClose={() => setReviewData(null)}
                orderId={reviewData?.orderId}
                product={reviewData}
                onSuccess={(productId) => {
                  setReviewedProducts(prev => new Set(prev).add(productId));
                }}
              />

              {/* Summary */}
              <div className="border-t-4 border-black px-6 py-6 space-y-3 bg-zinc-100 mb-0">
                <div className="flex justify-between font-bold uppercase tracking-widest text-sm">
                  <span>TẠM TÍNH</span>
                  <span className="bg-white border-2 border-black px-2 py-0.5">{formatCurrency(subtotal)}</span>
                </div>
                {shippingFee > 0 && (
                  <div className="flex justify-between font-bold uppercase tracking-widest text-sm">
                    <span>PHÍ VẬN CHUYỂN</span>
                    <span className="bg-white border-2 border-black px-2 py-0.5">{formatCurrency(shippingFee)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between font-black uppercase tracking-widest text-sm text-cyan-500">
                    <span>GIẢM GIÁ {displayVoucher ? `(${displayVoucher})` : ""}</span>
                    <span className="bg-black text-white border-2 border-black px-2 py-0.5">-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="border-t-4 border-black pt-4 flex justify-between items-end mt-4">
                  <span className="font-black uppercase tracking-widest">TỔNG CỘNG</span>
                  <span className="text-2xl font-black text-rose-500 bg-black px-3 py-1 border-2 border-black shadow-[4px_4px_0_0_#000] rotate-1">{formatCurrency(order.totalPrice)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Info */}
          <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] relative z-10 transition-transform hover:shadow-[10px_10px_0_0_#000] -rotate-1">
            <CardHeader className="pb-4 border-b-4 border-black bg-cyan-400 p-4">
              <CardTitle className="text-lg font-black uppercase tracking-widest text-black flex items-center gap-2">
                <MapPin className="size-5 stroke-[3px]" />
                THÔNG TIN GIAO HÀNG
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6 bg-yellow-400/20">
              <div className="flex items-start gap-4 bg-white p-4 border-4 border-black shadow-[4px_4px_0_0_#000] rotate-1">
                <div className="p-2 border-2 border-black bg-yellow-400">
                  <User className="size-6 stroke-[3px]" />
                </div>
                <div>
                  <p className="text-xs font-black text-black uppercase tracking-widest bg-yellow-400 px-1 border-2 border-black mb-1 w-fit">NGƯỜI NHẬN</p>
                  <p className="text-base font-black uppercase">{order.fullName || order.user?.fullName}</p>
                </div>
              </div>
              <div className="flex items-start gap-4 bg-white p-4 border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-1">
                <div className="p-2 border-2 border-black bg-cyan-400">
                  <Phone className="size-6 stroke-[3px]" />
                </div>
                <div>
                  <p className="text-xs font-black text-black uppercase tracking-widest bg-cyan-400 px-1 border-2 border-black mb-1 w-fit">SỐ ĐIỆN THOẠI</p>
                  <p className="text-base font-black uppercase">{order.phone || order.user?.phone || order.user?.email}</p>
                </div>
              </div>
              <div className="flex items-start gap-4 bg-white p-4 border-4 border-black shadow-[4px_4px_0_0_#000] rotate-1">
                <div className="p-2 border-2 border-black bg-rose-500 text-white">
                  <MapPin className="size-6 stroke-[3px]" />
                </div>
                <div>
                  <p className="text-xs font-black uppercase text-white tracking-widest bg-rose-500 px-1 border-2 border-black mb-1 w-fit">ĐỊA CHỈ NHẬN HÀNG</p>
                  <p className="text-sm font-bold uppercase leading-relaxed mt-1">{order.shippingAddress}</p>
                </div>
              </div>
              
              {/* Mã vận đơn */}
              {(order.trackingNumber || order.ghnOrderCode) && (
                <>
                  <Separator className="my-2" />
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400">
                      <Truck className="size-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-0.5">Mã Vận Đơn (Tracking)</p>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-primary bg-muted px-2 py-0.5 rounded cursor-default">
                          {order.trackingNumber || order.ghnOrderCode}
                        </p>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-6 h-6 w-6 rounded-md"
                          onClick={() => {
                            navigator.clipboard.writeText(order.trackingNumber || order.ghnOrderCode);
                            toast.success("Đã sao chép mã vận đơn");
                          }}
                        >
                          <Copy className="size-3" />
                        </Button>
                        <Button
                          variant="link"
                          size="sm"
                          className="px-0 h-6 text-xs text-indigo-600"
                          onClick={() => window.open(`https://donhang.ghn.vn/?order_code=${order.trackingNumber || order.ghnOrderCode}`, "_blank")}
                        >
                          Tra cứu
                        </Button>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* ── Right Column ─────────────────────────────────── */}
        <div className="space-y-8">
          {/* Payment */}
          <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] sticky top-[100px] hover:shadow-[10px_10px_0_0_#000] transition-all rotate-1">
            <CardHeader className="pb-4 border-b-4 border-black bg-yellow-400 p-4">
              <CardTitle className="text-lg font-black uppercase tracking-widest text-black flex items-center gap-2">
                <CreditCard className="size-5 stroke-[3px]" />
                THANH TOÁN
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="flex flex-col gap-2 p-4 bg-white border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-1">
                <span className="text-xs font-black uppercase tracking-widest bg-black text-white px-2 py-1 w-fit border-2 border-black">
                  PHƯƠNG THỨC
                </span>
                <PaymentMethodBadge method={order.paymentMethod} />
              </div>

              <div className="flex flex-col gap-2 p-4 bg-white border-4 border-black shadow-[4px_4px_0_0_#000] rotate-1 mt-2">
                <span className="text-xs font-black uppercase tracking-widest bg-black text-white px-2 py-1 w-fit border-2 border-black">
                  TRẠNG THÁI
                </span>
                <PaymentStatusBadge status={order.paymentStatus || "PENDING"} />
              </div>

              {order.note && (
                <div className="p-4 bg-white border-4 border-black shadow-[4px_4px_0_0_#000] mt-4">
                  <span className="text-xs font-black uppercase tracking-widest bg-rose-500 text-white px-2 py-1 w-fit border-2 border-black block mb-2 -rotate-1">
                    GHI CHÚ ĐƠN HÀNG
                  </span>
                  <p className="text-sm font-bold font-sans italic bg-zinc-100 p-3 border-2 border-black">"{order.note}"</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      </motion.div>
    </div>
  );
}
