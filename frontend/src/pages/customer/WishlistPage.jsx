import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, ShoppingCart, Trash2, PackageSearch, ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getWishlist, toggleWishlist } from "@/services/wishlistApi";

import graffiti4 from "@/assets/grafitypic/graffiti_bg_4.png";
import graffiti5 from "@/assets/grafitypic/graffiti_bg_5.png";
import graffiti6 from "@/assets/grafitypic/graffiti_bg_6.png";
import graffiti7 from "@/assets/grafitypic/graffiti_bg_7.png";
import graffiti8 from "@/assets/grafitypic/graffiti_bg_8.png";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount || 0);

// ── Single wishlist card ──────────────────────────────────────────────────────
function WishlistCard({ item, onRemove, onNavigate }) {
  const [removing, setRemoving] = useState(false);

  const handleRemove = async (e) => {
    e.stopPropagation();
    setRemoving(true);
    try {
      await toggleWishlist(item.productId ?? item.id);
      onRemove(item.productId ?? item.id);
    } catch {
      toast.error("Không thể xóa khỏi yêu thích");
    } finally {
      setRemoving(false);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.2 }}
      className="group flex flex-col overflow-visible bg-white border-4 border-black shadow-[6px_6px_0_0_#000] hover:-translate-y-2 hover:-translate-x-2 hover:shadow-[12px_12px_0_0_#000] rounded-none transition-all duration-300"
    >
      {/* Image */}
      <div
        className="relative aspect-square overflow-hidden bg-zinc-100 p-4 border-b-4 border-black group-hover:bg-violet-100 transition-colors cursor-pointer block"
        onClick={() => onNavigate(item.slug)}
      >
        <img
          draggable={false}
          src={item.thumbnail || "https://placehold.co/400"}
          alt={item.name}
          className="select-none size-full object-contain mix-blend-multiply drop-shadow-2xl transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-3 group-hover:drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)]"
        />

        {/* Category Badge */}
        {item.category && (
          <Badge className="absolute top-3 left-3 bg-yellow-400 text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] w-fit shadow-[2px_2px_0_0_#000] -rotate-3 z-10 hover:bg-yellow-300 pointer-events-none">
            {item.category}
          </Badge>
        )}

        {/* Remove button */}
        <button
          onClick={handleRemove}
          disabled={removing}
          className="absolute top-3 right-3 p-2 rounded-none border-2 border-black bg-white shadow-[#000_2px_2px_0_0] text-black hover:bg-rose-500 hover:text-white hover:rotate-12 transition-all z-20 disabled:opacity-50 active:translate-y-[2px] active:translate-x-[2px] active:shadow-none"
          title="Xóa khỏi yêu thích"
        >
          {removing ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
        </button>
      </div>

      {/* Content */}
      <div className="p-5 flex-grow bg-white flex flex-col justify-between">
        <h3
          className="line-clamp-2 h-[3.5rem] uppercase font-black tracking-tight leading-7 hover:text-violet-600 transition-colors text-[17px] mt-2 cursor-pointer"
          onClick={() => onNavigate(item.slug)}
        >
          {item.name}
        </h3>

        <div className="font-black text-black mt-4 text-xl flex items-center justify-start gap-2">
          {item.promotionalPrice ? (
            <div className="flex flex-col">
              <span className="bg-black text-white px-3 py-1 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 text-lg">
                {formatCurrency(item.promotionalPrice)}
              </span>
              <span className="text-xs text-zinc-500 line-through mt-1 font-bold">
                {formatCurrency(item.price)}
              </span>
            </div>
          ) : (
            <span className="bg-black text-white px-3 py-1 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 text-lg">
              {formatCurrency(item.price)}
            </span>
          )}
        </div>
      </div>
      
      <div className="p-0 border-t-4 border-black">
        <Button
          className="w-full bg-cyan-400 text-black font-black uppercase tracking-widest py-6 hover:bg-cyan-300 rounded-none transition-all outline-none h-auto"
          onClick={() => onNavigate(item.slug)}
        >
          <ShoppingCart className="mr-3 h-5 w-5" />
          XEM SẢN PHẨM
        </Button>
      </div>
    </motion.div>
  );
}

// ── Skeleton loading ──────────────────────────────────────────────────────────
function WishlistSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex flex-col border-4 border-black shadow-[6px_6px_0_0_#000] bg-white p-4 gap-4">
          <Skeleton className="h-[250px] w-full bg-zinc-200 rounded-none" />
          <div className="space-y-4 mt-2">
            <Skeleton className="h-6 w-3/4 bg-zinc-200 rounded-none" />
            <Skeleton className="h-6 w-1/2 bg-zinc-200 rounded-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function WishlistPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth) || {};

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const fetchWishlist = useCallback(async (pageNum = 0) => {
    setLoading(true);
    try {
      const data = await getWishlist(pageNum);
      let content = [];
      if (data?.products && Array.isArray(data.products)) {
        content = data.products;
      } else if (Array.isArray(data)) {
        content = data;
      } else if (data?.content && Array.isArray(data.content)) {
        content = data.content;
      }
      setItems(content);
      setTotalPages(data?.totalPages ?? (content.length > 0 ? 1 : 0));
    } catch {
      toast.error("Không thể tải danh sách yêu thích");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }
    fetchWishlist(page);
  }, [isAuthenticated, page, fetchWishlist, navigate]);

  const handleRemove = (productId) => {
    setItems((prev) => prev.filter((item) => (item.productId ?? item.id) !== productId));
    toast.success("Đã xóa khỏi yêu thích");
  };

  const handleNavigate = (slug) => navigate(`/products/${slug}`);

  return (
    <div className="space-y-8 pb-12 relative isolate">
      {/* Graffiti Decorative Backgrounds */}
      <div className="absolute inset-x-0 -top-10 bottom-0 -z-10 overflow-hidden w-[100vw] ml-[calc(50%-50vw)] pointer-events-none">
        <img src={graffiti4} alt="" className="select-none absolute top-[5%] -right-[5%] lg:right-[5%] w-[300px] lg:w-[450px] -rotate-6 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)] opacity-80" />
        <img src={graffiti6} alt="" className="select-none absolute top-[40%] -left-[10%] lg:-left-[7%] w-[250px] lg:w-[400px] rotate-12 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)] opacity-80" />
        <img src={graffiti8} alt="" className="select-none absolute bottom-[10%] right-[5%] lg:right-[0%] w-[350px] lg:w-[500px] -rotate-12 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)] opacity-80" />
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
      </div>

      <div className="relative">
        {/* Header */}
        <div className="flex items-center gap-4 mb-10 mt-4">
          <button
            onClick={() => navigate(-1)}
            className="size-12 rounded-none border-4 border-black bg-white shadow-[4px_4px_0_0_#000] hover:bg-yellow-400 hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="size-6 text-black stroke-[3px]" />
          </button>
          <div className="relative inline-block">
            <div className="absolute -inset-2 bg-gradient-to-r from-rose-500 to-transparent opacity-30 blur-xl"></div>
            <h1 className="text-3xl lg:text-4xl font-black tracking-wider text-black bg-white px-5 py-3 border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-2 inline-block relative z-10" style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}>
              YÊU THÍCH
            </h1>
            <Badge className="absolute -top-3 -right-6 bg-yellow-400 text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] shadow-[2px_2px_0_0_#000] rotate-6 z-20">
              {loading ? "..." : `${items.length} MÓN`}
            </Badge>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <WishlistSkeleton />
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-24 gap-6 bg-white border-4 border-black shadow-[8px_8px_0_0_#000] my-8 relative overflow-hidden">
            <Heart className="size-32 text-rose-500 fill-rose-100/50 stroke-[1px] -rotate-12 absolute -right-10 -bottom-10 opacity-50" />
            <div className="text-center space-y-4 z-10">
              <h2 className="text-3xl font-black uppercase tracking-widest text-black">TRỐNG LỐC!</h2>
              <p className="text-zinc-500 font-bold uppercase tracking-wide">
                Bạn chưa để ý đến siêu phẩm nào à?
              </p>
            </div>
            <Button
              onClick={() => navigate("/products")}
              className="mt-4 font-sans bg-yellow-400 text-black border-4 border-black font-black uppercase tracking-widest hover:bg-yellow-300 shadow-[6px_6px_0_0_#000] hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[8px_8px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all rounded-none px-10 py-6 h-auto z-10"
            >
              <PackageSearch className="size-5 mr-3 stroke-[3px]" />
              SĂN GIÀY NGAY
            </Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              <AnimatePresence initial={false}>
                {Array.isArray(items) && items.map((item) => (
                  <WishlistCard
                    key={item.productId ?? item.id}
                    item={item}
                    onRemove={handleRemove}
                    onNavigate={handleNavigate}
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Pagination Controls Styled */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 mt-16 pt-8 border-t-8 border-black border-dashed">
                <div className="font-black uppercase tracking-widest text-black/60 bg-yellow-400 text-black px-4 py-2 border-4 border-black shadow-[4px_4px_0_0_#000] order-2 sm:order-1 text-xs sm:text-sm">
                  TRANG YÊU THÍCH
                </div>

                <div className="flex items-center gap-2 order-1 sm:order-2 font-sans">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setPage(i);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`size-10 sm:size-12 flex items-center justify-center font-black uppercase tracking-widest border-4 border-black shadow-[4px_4px_0_0_#000] transition-all rounded-none ${
                        i === page
                          ? "bg-cyan-400 text-black -translate-y-1 shadow-[6px_6px_0_0_#000]"
                          : "bg-white text-black hover:bg-cyan-200"
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
