import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag, Plus, Minus, Trash2, ArrowRight,
  ShieldCheck, CreditCard, Truck, Tag, Gift,
  ArrowLeft, Package, RotateCcw, Headphones, BadgeCheck,
  ChevronRight, Loader2, Star,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";

import { fetchCart, updateItemQuantity, removeItemFromCart, clearItemsFromCart } from "@/store/cartSlice";

// Graffiti Backgrounds
import graffiti4 from "@/assets/grafitypic/graffiti_bg_4.png";
import graffiti5 from "@/assets/grafitypic/graffiti_bg_5.png";
import graffiti7 from "@/assets/grafitypic/graffiti_bg_7.png";
import graffiti8 from "@/assets/grafitypic/graffiti_bg_8.png";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

// ── Trust badge row ───────────────────────────────────────────────────────────
const PERKS = [
  { icon: RotateCcw, label: "Đổi 30 ngày" },
  { icon: ShieldCheck, label: "100% Chính hãng" },
  { icon: Headphones, label: "Hỗ trợ 24/7" },
];

function TrustPerks() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
      {PERKS.map(({ icon: Icon, label }, idx) => (
        <div
          key={label}
          className={`flex items-center gap-3 bg-white border-4 border-black p-3 shadow-[4px_4px_0_0_#000] ${idx % 2 === 0 ? '-rotate-1' : 'rotate-1 hover:-rotate-1'} transition-transform`}
        >
          <div className="p-2 bg-yellow-400 border-2 border-black rounded-none shrink-0 shadow-[2px_2px_0_0_#000]">
            <Icon className="size-5 text-black stroke-[3px]" />
          </div>
          <p className="text-sm font-black text-black uppercase tracking-wider">{label}</p>
        </div>
      ))}
    </div>
  );
}

// ── Single cart item card ─────────────────────────────────────────────────────
function CartItemCard({ item, isSelected, onSelectToggle, onUpdate, onRemove, loading }) {
  const [hovered, setHovered] = useState(false);
  const subtotal = item.subTotal ?? (item.price * item.quantity);
  const [color, size] = (item.variantName ?? "").split(" - ");

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.22 }}
      className={`bg-white rounded-none border-4 ${isSelected ? "border-cyan-400 shadow-[6px_6px_0_0_#22d3ee]" : "border-black shadow-[6px_6px_0_0_#000]"} overflow-hidden flex transition-all duration-300 relative group`}
    >
      {/* Checkbox wrapper */}
      <div
        className="flex items-center pl-4 pr-2 sm:pl-6 sm:pr-4 cursor-pointer border-r-4 border-black bg-zinc-50 hover:bg-cyan-100 transition-colors"
        onClick={() => onSelectToggle(item.id)}
      >
        <div className={`size-6 border-4 border-black flex items-center justify-center transition-colors shadow-[2px_2px_0_0_#000] ${isSelected ? 'bg-cyan-400' : 'bg-white'}`}>
          {isSelected && <Star className="size-4 text-black fill-black" />}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-0 flex-1 min-w-0">
        {/* Image panel */}
        <div
          className="w-full sm:w-48 shrink-0 relative overflow-hidden bg-zinc-100 p-2 sm:border-r-4 sm:border-b-0 border-b-4 border-black cursor-pointer group-hover:bg-violet-100 transition-colors flex items-center justify-center"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <img
            src={item.thumbnail || "https://placehold.co/300"}
            alt={item.productName}
            className={`w-full aspect-square object-contain mix-blend-multiply drop-shadow-xl transition-transform duration-500 ${hovered ? "scale-110 -rotate-3" : "scale-100"}`}
          />
          {/* Quick stock badge */}
          {item.stockQuantity > 0 && item.stockQuantity <= 5 && (
            <div className="absolute top-2 left-2 text-[10px] font-black text-black bg-yellow-400 border-2 border-black uppercase tracking-widest px-2 py-0.5 shadow-[2px_2px_0_0_#000] -rotate-3">
              Chỉ CÒN {item.stockQuantity}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between min-w-0 bg-white">
          <div className="flex justify-between gap-4">
            <div className="min-w-0 flex-1">
              {/* Brand */}
              {item.brandName && (
                <Badge className="bg-black text-white px-2 py-0.5 border-2 border-black rounded-none uppercase font-black tracking-widest text-[9px] w-fit shadow-[2px_2px_0_0_#000] mb-2 pointer-events-none">
                  {item.brandName}
                </Badge>
              )}
              <h3 className="text-lg sm:text-xl font-black text-black uppercase leading-tight tracking-tight mb-3 hover:text-cyan-600 transition-colors cursor-pointer">
                {item.productName}
              </h3>

              {/* Variant badges */}
              <div className="flex flex-wrap gap-2">
                {color && (
                  <Badge className="bg-white text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] py-1 shadow-[2px_2px_0_0_#000]">
                    <span
                      className="size-3 border-2 border-black inline-block mr-2"
                      style={{ backgroundColor: color }}
                    />
                    {color}
                  </Badge>
                )}
                {size && (
                  <Badge className="bg-yellow-400 text-black border-2 border-black rounded-none font-black tracking-widest text-[10px] py-1 shadow-[2px_2px_0_0_#000]">
                    SIZE {size}
                  </Badge>
                )}
                {!color && !size && item.variantName && (
                  <Badge className="bg-white text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] shadow-[2px_2px_0_0_#000]">
                    {item.variantName}
                  </Badge>
                )}
              </div>
            </div>

            {/* Remove button */}
            <button
              onClick={() => onRemove(item.id)}
              disabled={loading}
              className="self-start p-2 sm:p-3 bg-white text-black border-4 border-black rounded-none shadow-[4px_4px_0_0_#000] hover:bg-rose-500 hover:text-white hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] active:translate-y-1 active:translate-x-1 active:shadow-none transition-all shrink-0 disabled:opacity-40"
              title="Xóa khỏi giỏ"
            >
              <Trash2 className="size-5 stroke-[3px]" />
            </button>
          </div>

          {/* Price + Qty row */}
          <div className="flex flex-wrap flex-row items-end justify-between gap-4 mt-6 w-full">
            <div className="shrink-0 max-w-full">
              <p className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-1 text-left">ĐƠN GIÁ</p>
              <div className="bg-black text-white px-3 py-1 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 font-black text-lg sm:text-xl w-fit">
                <span className="break-all whitespace-normal block">
                  {formatCurrency(item.price)}
                </span>
              </div>
            </div>

            {/* Quantity controls */}
            <div className="flex flex-col items-end shrink-0">
              <p className="text-sm font-black text-zinc-400 uppercase tracking-widest mb-1 text-right">SỐ LƯỢNG</p>
              <div className="flex items-center gap-0 border-4 border-black bg-white shadow-[4px_4px_0_0_#000]">
                <button
                  disabled={item.quantity <= 1 || loading}
                  onClick={() => onUpdate(item, -1)}
                  className="size-10 sm:size-12 flex items-center justify-center bg-white border-r-4 border-black text-black hover:bg-cyan-400 disabled:opacity-50 disabled:hover:bg-white transition-colors"
                >
                  <Minus className="size-5 stroke-[4px]" />
                </button>
                <span className="w-12 sm:w-16 text-center text-lg font-black select-none text-black">
                  {item.quantity}
                </span>
                <button
                  disabled={loading || item.quantity >= 99}
                  onClick={() => onUpdate(item, 1)}
                  className="size-10 sm:size-12 flex items-center justify-center bg-white border-l-4 border-black text-black hover:bg-cyan-400 disabled:opacity-50 disabled:hover:bg-white transition-colors"
                >
                  <Plus className="size-5 stroke-[4px]" />
                </button>
              </div>
            </div>
          </div>

          {/* Subtotal row */}
          <div className="mt-6 pt-4 border-t-4 border-dashed border-zinc-200">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="text-sm font-black text-black uppercase tracking-widest shrink-0">TỔNG</span>
              <div className="bg-yellow-400 text-black px-3 py-1 inline-block border-2 border-black font-black text-xl shadow-[2px_2px_0_0_#000] shrink-0 max-w-full w-fit">
                <span className="break-all whitespace-normal block">
                  {formatCurrency(subtotal)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function CartDetailPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { items = [], loading } = useSelector((state) => state.cart) || {};
  const { isAuthenticated } = useSelector((state) => state.auth) || {};

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState([]);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch, isAuthenticated]);

  // Clean up selectedItemIds if they are removed from cart
  useEffect(() => {
    setSelectedItemIds(prev => prev.filter(id => items.some(item => item.id === id)));
  }, [items]);

  const handleUpdateQuantity = async (item, change) => {
    if (change === -1 && item.quantity <= 1) return;
    try {
      await dispatch(updateItemQuantity({ variantId: item.variantId, delta: change })).unwrap();
    } catch {
      toast.error("Không thể cập nhật số lượng");
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await dispatch(removeItemFromCart(itemId)).unwrap();
      toast.success("Đã xóa sản phẩm khỏi giỏ hàng");
    } catch {
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const handleClearCart = async () => {
    setConfirmClearOpen(false);
    try {
      await dispatch(clearItemsFromCart()).unwrap();
      toast.success("Đã xóa toàn bộ giỏ hàng");
    } catch {
      toast.error("Không thể xóa giỏ hàng");
    }
  };

  const totalItems = items.reduce((s, i) => s + i.quantity, 0);

  const selectedItems = items.filter(item => selectedItemIds.includes(item.id));
  const selectedTotalItems = selectedItems.reduce((s, i) => s + i.quantity, 0);
  const selectedTotalPrice = selectedItems.reduce((sum, item) => sum + (item.subTotal ?? (item.price * item.quantity)), 0);

  const handleToggleSelectAll = () => {
    if (selectedItemIds.length === items.length) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(items.map(item => item.id));
    }
  };

  const handleToggleSelectItem = (id) => {
    setSelectedItemIds(prev =>
      prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
    );
  };

  return (
    <div className="space-y-8 pb-12 relative isolate">
      {/* Graffiti Decorative Backgrounds */}
      <div className="absolute inset-x-0 -top-10 bottom-0 -z-10 overflow-hidden w-[100vw] ml-[calc(50%-50vw)] pointer-events-none">
        <img src={graffiti4} alt="" className="select-none absolute top-[5%] -left-[5%] lg:-left-[2%] w-[300px] lg:w-[450px] rotate-12 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)] opacity-60" />
        <img src={graffiti8} alt="" className="select-none absolute bottom-[20%] -right-[5%] lg:right-[0%] w-[350px] lg:w-[500px] -rotate-12 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)] opacity-60" />
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
      </div>

      <div className="relative">

        {/* ── Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-zinc-400 mb-8 border-b-4 border-black pb-4">
          <Link to="/" className="hover:text-cyan-500 hover:bg-black px-2 py-0.5 transition-colors">TRANG CHỦ</Link>
          <ChevronRight className="size-4 stroke-[4px]" />
          <Link to="/products" className="hover:text-cyan-500 hover:bg-black px-2 py-0.5 transition-colors">SẢN PHẨM</Link>
          <ChevronRight className="size-4 stroke-[4px]" />
          <span className="text-black bg-yellow-400 border-2 border-black px-2 py-0.5 -rotate-2">GIỎ HÀNG</span>
        </nav>

        {/* ── Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-10">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(-1)}
              className="size-12 rounded-none border-4 border-black bg-white shadow-[4px_4px_0_0_#000] hover:bg-cyan-400 hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center shrink-0"
            >
              <ArrowLeft className="size-6 text-black stroke-[3px]" />
            </button>
            <div className="relative inline-block">
              <div className="absolute -inset-2 bg-gradient-to-r from-violet-500 to-transparent opacity-30 blur-xl"></div>
              <h1 className="text-3xl lg:text-5xl font-black tracking-wider text-black bg-white px-5 py-3 border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-1 inline-block relative z-10" style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}>
                GIỎ HÀNG
              </h1>
              {totalItems > 0 && (
                <Badge className="absolute -bottom-4 -right-4 bg-black text-yellow-400 border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] sm:text-sm shadow-[2px_2px_0_0_#000] rotate-3 z-20">
                  {totalItems} MÓN
                </Badge>
              )}
            </div>
          </div>

          {items.length > 0 && (
            <Button
              onClick={() => setConfirmClearOpen(true)}
              disabled={loading}
              className="self-start sm:self-auto flex items-center gap-2 text-sm text-black hover:text-white bg-rose-200 hover:bg-rose-600 px-4 py-6 rounded-none border-4 border-black shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] transition-all disabled:opacity-50 font-black uppercase tracking-widest active:translate-x-1 active:translate-y-1 active:shadow-none h-auto"
            >
              <Trash2 className="size-5 stroke-[3px]" /> XÓA SẠCH
            </Button>
          )}
        </div>

        {/* ── Clear Confirm Dialog */}
        <Dialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
          <DialogContent showCloseButton={false} className="max-w-md border-4 border-black shadow-[8px_8px_0_0_#000] p-0 gap-0 rounded-none bg-white overflow-hidden">
            <DialogHeader className="p-4 sm:p-6 border-b-4 border-black bg-rose-500 m-0">
              <DialogTitle className="flex items-center gap-3 text-white text-xl sm:text-2xl font-black uppercase tracking-widest">
                <Trash2 className="size-6 sm:size-8 stroke-[3px] shrink-0" /> XÓA SẠCH GIỎ HÀNG?
              </DialogTitle>
            </DialogHeader>
            <div className="p-4 sm:p-6 bg-white">
              <p className="font-bold text-black text-base sm:text-lg">
                Hành động này sẽ thổi bay tất cả item trong giỏ. Không thể hoàn tác đâu nhé!
              </p>
            </div>
            <DialogFooter className="p-4 sm:p-6 border-t-4 border-black bg-zinc-50 flex flex-col sm:flex-row gap-4 sm:justify-end m-0 rounded-none shadow-none">
              <Button variant="outline" onClick={() => setConfirmClearOpen(false)} className="rounded-none border-4 border-black font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:bg-zinc-200 px-6 py-6 h-auto m-0 w-full sm:w-auto">
                HỦY
              </Button>
              <Button className="rounded-none bg-rose-500 hover:bg-rose-600 text-white font-black uppercase tracking-widest border-4 border-black shadow-[4px_4px_0_0_#000] px-6 py-6 h-auto active:translate-x-1 active:translate-y-1 active:shadow-none transition-all m-0 w-full sm:w-auto" onClick={handleClearCart}>
                ĐÓNG GÓI LUÔN
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Trust Perks */}
        {items.length > 0 && <TrustPerks />}

        {/* ── Empty State */}
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-6 bg-white border-4 border-black shadow-[8px_8px_0_0_#000] my-8 relative overflow-hidden">
            <ShoppingBag className="size-32 text-indigo-500 fill-indigo-100/50 stroke-[1px] rotate-12 absolute -left-10 -bottom-10 opacity-50" />
            <div className="text-center space-y-4 z-10 px-4">
              <h2 className="text-3xl font-black uppercase tracking-widest text-black">GIỎ HÀNG TRỐNG TRƠN</h2>
              <p className="text-zinc-500 font-bold uppercase tracking-wide">
                Hãy mang về những đôi sneaker xịn xò đi!
              </p>
            </div>
            <Button
              onClick={() => navigate("/products")}
              className="mt-4 font-sans bg-cyan-400 text-black border-4 border-black font-black uppercase tracking-widest hover:bg-cyan-300 shadow-[6px_6px_0_0_#000] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all rounded-none px-10 py-6 h-auto z-10"
            >
              MUA SẮM NGAY <ArrowRight className="ml-3 size-5 stroke-[3px]" />
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">

            {/* ── Left: Product List */}
            <div className="lg:col-span-3 space-y-6">
              {/* Select All Row */}
              <div className="bg-yellow-400 border-4 border-black shadow-[6px_6px_0_0_#000] p-4 flex items-center justify-between rounded-none hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_0_#000] transition-all cursor-pointer" onClick={handleToggleSelectAll}>
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center p-0.5 border-4 border-black bg-white cursor-pointer w-8 h-8">
                    {items.length > 0 && selectedItemIds.length === items.length && <Star className="size-5 text-black fill-black" />}
                  </div>
                  <label className="text-lg font-black text-black uppercase tracking-widest cursor-pointer select-none">
                    CHỌN TẤT CẢ ({items.length})
                  </label>
                </div>
                <div className="px-3 py-1 bg-black text-white font-black text-sm uppercase tracking-widest -rotate-2 border-2 border-white">
                  ĐÃ CHỌN {selectedItemIds.length}
                </div>
              </div>

              <div className="space-y-6">
                <AnimatePresence initial={false}>
                  {items.map((item) => (
                    <CartItemCard
                      key={item.id}
                      item={item}
                      isSelected={selectedItemIds.includes(item.id)}
                      onSelectToggle={handleToggleSelectItem}
                      onUpdate={handleUpdateQuantity}
                      onRemove={handleRemoveItem}
                      loading={loading}
                    />
                  ))}
                </AnimatePresence>
              </div>

              {/* Continue Shopping link */}
              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm font-black text-black uppercase tracking-widest border-b-4 border-black hover:bg-black hover:text-white pb-1 transition-colors mt-4"
              >
                <ArrowLeft className="size-5 stroke-[3px]" /> TIẾP TỤC MUA SẮM
              </Link>
            </div>

            {/* ── Right: Order Summary */}
            <div className="lg:col-span-2">
              <div className="sticky top-28 space-y-6">

                {/* Summary card */}
                <div className="bg-white border-4 border-black shadow-[8px_8px_0_0_#000] flex flex-col rounded-none">
                  <div className="bg-black p-4 border-b-4 border-black">
                    <h2 className="text-xl font-black text-white uppercase tracking-widest m-0 flex items-center gap-2">
                      TÓM TẮT ĐƠN HÀNG <Package className="size-6 text-cyan-400" />
                    </h2>
                  </div>

                  <div className="p-6 space-y-6">
                    {/* Line items */}
                    <div className="space-y-4 font-black uppercase tracking-wider">
                      <div className="flex justify-between items-center text-zinc-600">
                        <span>TẠM TÍNH ({selectedTotalItems} MÓN)</span>
                        <span className="text-black text-lg">{formatCurrency(selectedTotalPrice)}</span>
                      </div>
                      <div className="flex justify-between items-center text-zinc-600">
                        <span>PHÍ SHIP</span>
                        <span className="text-emerald-500 bg-emerald-100 px-2 py-0.5 border-2 border-emerald-500 -rotate-2">MIỄN PHÍ</span>
                      </div>
                    </div>

                    <div className="h-1 bg-black border-dashed border-t-4 border-white" />

                    {/* Total */}
                    <div className="flex flex-wrap gap-4 justify-between items-end">
                      <span className="font-black text-3xl text-black uppercase tracking-widest shrink-0">TỔNG</span>
                      <div className="bg-black text-white px-4 py-2 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 font-black text-2xl lg:text-3xl shrink-0 max-w-full w-fit">
                        <span className="break-all whitespace-normal block">
                          {formatCurrency(selectedTotalPrice)}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs font-bold text-zinc-500 uppercase tracking-widest">
                      * Đã gồm VAT.
                    </p>

                    {/* Checkout button */}
                    <Button
                      disabled={selectedItemIds.length === 0}
                      className="w-full h-auto py-6 mt-4 rounded-none font-black text-black text-lg bg-cyan-400 uppercase tracking-widest border-4 border-black shadow-[6px_6px_0_0_#000] hover:bg-cyan-300 hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
                      onClick={() => navigate("/checkout", { state: { fromCart: true, selectedItemIds } })}
                    >
                      THANH TOÁN LUN <ArrowRight className="ml-3 size-6 stroke-[3px]" />
                    </Button>
                  </div>

                  {/* Payment icons row */}
                  <div className="bg-zinc-100 border-t-4 border-black p-4 flex flex-wrap items-center justify-center gap-4 text-black text-xs font-black uppercase tracking-widest">
                    <div className="flex items-center gap-2"><ShieldCheck className="size-5" /> SSL</div>
                    <div className="size-2 bg-black rotate-45" />
                    <div className="flex items-center gap-2"><CreditCard className="size-5" /> THẺ / COD</div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  );
}
