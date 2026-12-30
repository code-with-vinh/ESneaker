import React, { useEffect, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  X,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Truck
} from "lucide-react";
import { toast } from "sonner";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetClose,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import { fetchCart, updateItemQuantity, removeItemFromCart } from "@/store/cartSlice";

const formatCurrency = (amount) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount || 0);
};

export default function CartSheet() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const { items = [], totalPrice = 0, loading } = useSelector((state) => state.cart) || {};
  const { isAuthenticated } = useSelector((state) => state.auth) || {};

  // Fetch cart on mount or when auth state changes (to merge carts if logged in)
  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch, isAuthenticated]);

  const handleUpdateQuantity = async (item, change) => {
    if (change === -1 && item.quantity <= 1) return;
    try {
      await dispatch(updateItemQuantity({ variantId: item.variantId, delta: change })).unwrap();
    } catch (error) {
      toast.error("Không thể cập nhật số lượng");
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await dispatch(removeItemFromCart(itemId)).unwrap();
      toast.success("Đã xóa sản phẩm khỏi giỏ hàng");
    } catch (error) {
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const handleCheckout = () => {
    setIsOpen(false);
    navigate("/cart");
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger className="relative p-2 text-muted-foreground hover:text-foreground transition-colors group">
        <ShoppingBag className="size-6 group-hover:scale-110 transition-transform" />
        {(items?.length || 0) > 0 && (
          <span className="absolute top-0 right-0 flex items-center justify-center size-5 bg-indigo-600 text-white text-[10px] font-bold rounded-full border-2 border-background transform translate-x-1/4 -translate-y-1/4">
            {items.reduce((acc, item) => acc + item.quantity, 0)}
          </span>
        )}
      </SheetTrigger>

      <SheetContent className="w-full sm:max-w-md flex flex-col p-0 border-l-[6px] border-black shadow-none bg-white">
        <SheetHeader className="p-6 pb-6 bg-yellow-400 border-b-4 border-black sticky top-0 z-10 shadow-[0_4px_0_0_#000]">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-3 text-2xl font-black tracking-widest uppercase text-black">
              <ShoppingBag className="size-6 text-black stroke-[3px]" />
              GIỎ HÀNG
              <span className="text-sm font-black text-white bg-black px-2 py-0.5 border-2 border-black inline-block -rotate-3 ml-2 shadow-sm">
                {items?.length || 0} ITEMS
              </span>
            </SheetTitle>
            <SheetClose className="rounded-none bg-white p-2 hover:bg-rose-500 transition-colors text-black hover:text-white border-4 border-black shadow-[4px_4px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none">
              <X className="size-5 stroke-[3px]" />
              <span className="sr-only">Đóng</span>
            </SheetClose>
          </div>
          {items.length > 0 && (
            <div className="flex items-center gap-2 mt-4 text-xs font-black uppercase text-black bg-cyan-400 px-3 py-2 border-2 border-dashed border-black shadow-sm">
              <Truck className="size-4" />
              FREESHIP CÓ SẴN CHO ĐƠN NÀY!
            </div>
          )}
        </SheetHeader>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-6 bg-zinc-100">
          {loading && items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-black opacity-80 font-black uppercase tracking-widest">
              <div className="size-12 border-4 border-yellow-400 border-t-black rounded-none animate-spin" />
              <p>ĐANG LỤC TÌM...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-6 text-center">
              <div className="relative border-4 border-black bg-white p-10 shadow-[8px_8px_0_0_#000] -rotate-2">
                <ShoppingBag className="size-24 text-black relative z-10 stroke-[2px]" />
              </div>
              <div className="space-y-3 mt-4">
                <h3 className="text-3xl font-black tracking-widest text-black uppercase">Trống lốc!</h3>
                <p className="text-sm text-zinc-600 max-w-[250px] mx-auto font-bold uppercase">
                  Chưa nhấc được món nào à? Lượn thêm vòng nữa đi bro!
                </p>
              </div>
              <Button
                onClick={() => {
                  setIsOpen(false);
                  navigate("/products");
                }}
                className="mt-6 border-4 border-black bg-yellow-400 text-black font-black uppercase tracking-widest h-14 px-8 rounded-none shadow-[6px_6px_0_0_#000] hover:bg-yellow-300 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all"
              >
                RA KHỞI ĐÂY LƯỢN ĐỒ
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-6">
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 50 }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    className="flex gap-4 p-3 bg-white rounded-none border-4 border-black shadow-[4px_4px_0_0_#000] relative group hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#000] transition-all"
                  >
                    {/* Item Image */}
                    <div className="relative size-24 sm:size-28 rounded-none overflow-hidden bg-zinc-100 shrink-0 border-r-4 border-black">
                      <img
                        src={item.thumbnail || "https://placehold.co/200"}
                        alt={item.productName}
                        draggable={false}
                        className="size-full object-contain mix-blend-multiply"
                      />
                    </div>

                    {/* Item Info */}
                    <div className="flex flex-col flex-1 min-w-0 justify-between py-1">
                      <div className="space-y-1 pr-6">
                        <h4 className="font-black uppercase text-black text-sm sm:text-base leading-tight w-[90%] break-words line-clamp-2">
                          {item.productName}
                        </h4>
                        <p className="text-xs font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 border border-dashed border-black inline-block mt-1 uppercase">
                          {item.variantName}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center sm:items-end justify-between mt-3 gap-3 w-full">
                        <div className="font-black text-base sm:text-lg bg-yellow-400 text-black px-2 py-0.5 border-2 border-black -skew-x-3 shrink-0 max-w-full">
                          <span className="break-all sm:break-normal whitespace-normal w-fit">
                            {formatCurrency(item.price)}
                          </span>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center border-4 border-black shadow-[2px_2px_0_0_#000] shrink-0 mt-1">
                          <button
                            disabled={item.quantity <= 1 || loading}
                            onClick={() => handleUpdateQuantity(item, -1)}
                            className="size-7 flex items-center justify-center bg-white text-black font-black hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border-r-4 border-black"
                          >
                            <Minus className="size-4 stroke-[3px]" />
                          </button>
                          <span className="w-8 text-center text-sm font-black select-none text-black bg-white">
                            {item.quantity}
                          </span>
                          <button
                            disabled={loading || item.quantity >= 99}
                            onClick={() => handleUpdateQuantity(item, 1)}
                            className="size-7 flex items-center justify-center bg-white text-black font-black hover:bg-zinc-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors border-l-4 border-black"
                          >
                            <Plus className="size-4 stroke-[3px]" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Remove Action */}
                    <button
                      onClick={() => handleRemoveItem(item.id)}
                      disabled={loading}
                      className="absolute -top-3 -right-3 p-1.5 bg-white border-4 border-black text-black hover:text-white hover:bg-rose-500 rounded-none shadow-[2px_2px_0_0_#000] rotate-6 hover:-rotate-12 transition-all disabled:opacity-50"
                      title="Xóa khỏi rỏ hàng"
                    >
                      <Trash2 className="size-4 stroke-[3px]" />
                    </button>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t-8 border-black border-dashed space-y-5 sticky bottom-0 z-10 shadow-[0_-10px_40px_-15px_rgba(0,0,0,0.3)]">
            <div className="space-y-3 font-sans">
              <div className="flex flex-wrap gap-2 items-center justify-between text-sm text-zinc-600 font-bold uppercase">
                <span className="shrink-0">Tạm tính</span>
                <span className="font-black text-black shrink-0 max-w-full break-all whitespace-normal text-right">
                  {formatCurrency(totalPrice)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2 items-center justify-between font-black text-xl text-black bg-zinc-100 p-3 border-2 border-black border-dashed">
                <span className="shrink-0">TỔNG CỘNG</span>
                <div className="text-black bg-yellow-400 px-2 py-0.5 border-2 border-black shadow-[2px_2px_0_0_#000] -rotate-2 shrink-0 max-w-full w-fit">
                  <span className="break-all whitespace-normal block text-right">
                    {formatCurrency(totalPrice)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                className="flex-1 h-16 rounded-none border-4 border-black text-xl font-black uppercase tracking-widest bg-cyan-400 hover:bg-cyan-300 text-black shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all"
                onClick={handleCheckout}
              >
                VÀO GIỎ THÔI BRO
                <ArrowRight className="ml-3 size-6 stroke-[4px]" />
              </Button>
            </div>

            <div className="flex items-center justify-center gap-4 text-black font-bold text-[10px] uppercase tracking-widest opacity-60">
              <div className="flex items-center gap-1"><ShieldCheck className="size-4 stroke-[3px]" /> Uy Tín</div>
              <div className="size-1.5 bg-black rounded-none" />
              <div className="flex items-center gap-1"><CreditCard className="size-4 stroke-[3px]" /> Siêu Tốc</div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
