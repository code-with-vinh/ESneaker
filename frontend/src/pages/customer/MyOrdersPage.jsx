import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { fetchMyOrders } from "@/store/orderSlice";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaymentMethodBadge } from "@/components/PaymentMethodBadge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, PackageOpen, ShoppingBag, Star, Search, MapPin } from "lucide-react";
import ProfileSidebar from "@/components/ProfileSidebar";

const statusFilterOptions = [
  { value: "ALL", label: "Tất cả" },
  { value: "PENDING", label: "Chờ xử lý" },
  { value: "CONFIRMED", label: "Đã xác nhận" },
  { value: "SHIPPING", label: "Đang giao" },
  { value: "DELIVERED", label: "Đã giao" },
  { value: "CANCELLED", label: "Đã hủy" },
];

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
    minute: "2-digit"
  });
}

export default function MyOrdersPage() {
  const dispatch = useDispatch();
  const { myOrders = [], myOrdersLoading = false } = useSelector((s) => s.orders) || {};
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  useEffect(() => {
    dispatch(fetchMyOrders());
  }, [dispatch]);

  const filtered = useMemo(() => {
    let list = myOrders;
    if (statusFilter !== "ALL") {
      list = list.filter((o) => o.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (o) =>
          o.orderCode.toLowerCase().includes(q) ||
          o.orderDetails?.some((it) => it.productVariant?.product?.name?.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [myOrders, statusFilter, search]);

  return (
    <div className="relative min-h-screen bg-zinc-50 font-sans text-black pb-16 overflow-hidden">
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply pointer-events-none"></div>

        <div className="container mx-auto px-4 py-16 lg:py-20 max-w-7xl relative z-10 flex flex-col md:flex-row gap-8">
      <ProfileSidebar />
      
      <main className="flex-1 space-y-4">
        {/* Tabs Filter */}
        <div className="sticky top-[104px] z-40 bg-white border-4 border-black shadow-[6px_6px_0_0_#000] p-4 rotate-1 lg:mt-6 mb-8">
          <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-full">
            <TabsList className="w-full h-auto bg-transparent p-0 flex flex-nowrap overflow-x-auto gap-3 pb-2 custom-scrollbar">
              {statusFilterOptions.map((opt) => (
                <TabsTrigger
                  key={opt.value}
                  value={opt.value}
                  className="flex-shrink-0 h-10 px-6 rounded-none border-4 border-black bg-zinc-100 text-black hover:bg-zinc-200 data-[state=active]:bg-cyan-400 data-[state=active]:shadow-[4px_4px_0_0_#000] data-[state=active]:-translate-y-1 transition-all text-xs font-black uppercase tracking-widest"
                >
                  {opt.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Search */}
        <div className="relative z-10 -rotate-1 mb-8">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-6 stroke-[3px] text-black z-20" />
          <Input
            placeholder="TÌM MÃ ĐƠN HÀNG HOẶC TÊN SẢN PHẨM..."
            className="pl-14 h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-wider text-black shadow-[4px_4px_0_0_#000] transition-all placeholder:text-zinc-400 relative z-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Orders List */}
        <div className="space-y-4">
          {myOrdersLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="border-none shadow-sm">
                <CardContent className="p-6 space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-5 w-24" />
                  </div>
                  <div className="flex gap-4">
                    <Skeleton className="size-20 rounded-md" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <Skeleton className="h-9 w-24 rounded-md" />
                  </div>
                </CardContent>
              </Card>
            ))
          ) : filtered.length === 0 ? (
            <div className="border-4 border-black shadow-[8px_8px_0_0_#000] bg-white py-20 -rotate-1 flex flex-col items-center justify-center text-center">
                <div className="size-32 bg-yellow-400 flex items-center justify-center border-4 border-black shadow-[4px_4px_0_0_#000] mb-6 rotate-2">
                  <PackageOpen className="size-16 stroke-[3px] text-black" />
                </div>
                <p className="text-2xl font-black uppercase tracking-widest text-black bg-cyan-400 px-3 border-2 border-black -rotate-1 shadow-[2px_2px_0_0_#000]">CHƯA CÓ ĐƠN HÀNG</p>
                <p className="text-sm font-bold uppercase tracking-widest text-zinc-600 mt-4">
                  ĐƠN HÀNG CỦA BẠN SẼ XUẤT HIỆN TẠI ĐÂY
                </p>
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filtered.map((order, idx) => (
                <motion.div
                  key={order.orderCode}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.2, delay: idx * 0.05 }}
                >
                  <Card className="border-4 border-black bg-white shadow-[6px_6px_0_0_#000] rounded-none hover:shadow-[8px_8px_0_0_#000] hover:-translate-y-1 transition-all mb-6 relative z-10 z-[1] group">
                    <CardContent className="p-0">
                      {/* Order Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b-4 border-black bg-zinc-100 group-hover:bg-yellow-400 transition-colors gap-3">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-black uppercase bg-black text-white px-2 py-1 tracking-widest">#{order.orderCode}</span>
                          <span className="text-xs font-bold uppercase tracking-widest text-black/70 flex items-center gap-1 border-2 border-black/20 px-2 py-1 bg-white">
                             {formatDate(order.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                           <OrderStatusBadge status={order.status} />
                        </div>
                      </div>

                      {/* Items */}
                      <div className="p-4 space-y-4 bg-white">
                        {order.orderDetails?.map((item, i) => (
                          <div key={i} className="flex flex-col sm:flex-row gap-4 p-3 border-4 border-black shadow-[4px_4px_0_0_#000] bg-zinc-50 hover:-rotate-1 transition-transform">
                            <div className="size-24 rounded-none border-2 border-black bg-white overflow-hidden shrink-0 shadow-[2px_2px_0_0_#000]">
                              <img
                                src={
                                  (item.productVariant?.product?.images?.[0]?.url?.startsWith("http") || item.productVariant?.product?.images?.[0]?.url?.startsWith("data:"))
                                    ? item.productVariant.product.images[0].url
                                    : "https://placehold.co/100"
                                }
                                alt={item.productVariant?.product?.name}
                                className="w-full h-full object-cover mix-blend-multiply"
                              />
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div>
                                <h3 className="text-sm sm:text-base font-black uppercase tracking-wider text-black line-clamp-2">{item.productVariant?.product?.name}</h3>
                                <p className="inline-block text-[10px] sm:text-xs font-bold uppercase bg-yellow-400 border-2 border-black px-1 mt-1 text-black">
                                  {item.productVariant?.name || "MẶC ĐỊNH"}
                                </p>
                              </div>
                              <div className="flex justify-between items-center mt-3 sm:mt-0">
                                <p className="text-sm font-black text-black">x{item.quantity}</p>
                                <p className="text-base sm:text-lg font-black text-rose-500 bg-black px-2 py-0.5 border-2 border-black shadow-[2px_2px_0_0_#000]">
                                  {formatCurrency(item.price)}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Order Footer */}
                      <div className="p-4 bg-cyan-400 border-t-4 border-black flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex flex-col sm:flex-row gap-3">
                          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-black bg-white px-2 py-1 border-2 border-black -rotate-1 w-fit shadow-[2px_2px_0_0_#000]">
                            <MapPin className="size-4 stroke-[3px]" />
                             {order.shippingAddress?.fullName || "N/A"}
                          </div>
                          <PaymentMethodBadge method={order.paymentMethod} />
                        </div>
                        <div className="flex items-end flex-col sm:items-end gap-1 self-end sm:self-auto rotate-1 bg-white p-2 border-4 border-black shadow-[4px_4px_0_0_#000]">
                             <span className="text-xs font-black uppercase tracking-widest">THÀNH TIỀN:</span>
                             <span className="text-xl font-black text-rose-500 bg-black px-2">{formatCurrency(order.totalPrice)}</span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="p-4 flex justify-end items-center gap-3 border-t-4 border-black bg-white">
                        <Link to={`/my-orders/${order.orderCode}`}>
                           <Button className="h-10 px-6 rounded-none border-4 border-black bg-white text-black font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] hover:bg-yellow-400 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all text-xs">CHI TIẾT</Button>
                        </Link>
                        {order.status === "DELIVERED" && (
                          <Link to={`/my-orders/${order.orderCode}`}>
                            <Button className="h-10 px-6 rounded-none border-4 border-black bg-rose-500 text-white font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] hover:bg-rose-600 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all text-xs">
                              ĐÁNH GIÁ NGAY!
                            </Button>
                          </Link>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </main>
      </div>
    </div>
  );
}
