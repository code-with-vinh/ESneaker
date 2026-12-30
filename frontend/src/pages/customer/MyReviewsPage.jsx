import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { motion, AnimatePresence } from "framer-motion";
import {
  Star, PenLine, Package, Loader2, Check, Clock
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

import { postReview, getMyReviews, getMyPendingReviews } from "@/services/reviewApi";
import ProfileSidebar from "@/components/ProfileSidebar";

function Pagination({ current, total, onPageChange }) {
  if (total <= 1) return null;
  return (
    <div className="flex justify-center gap-2 mt-8">
      {Array.from({ length: total }).map((_, i) => (
        <button
          key={i}
          onClick={() => onPageChange(i)}
          className={`size-9 rounded-full text-sm font-semibold transition-all ${
            i === current
              ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
              : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
          }`}
        >
          {i + 1}
        </button>
      ))}
    </div>
  );
}

const formatDate = (dateStr) =>
  new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeStyle: "short" }).format(new Date(dateStr));

// ── Star rating picker ────────────────────────────────────────────────────────
function StarRating({ value, onChange, readonly = false, size = "size-5" }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`${size} transition-colors ${readonly ? "cursor-default" : "cursor-pointer"}`}
        >
          <Star
            className={`${size} transition-colors ${star <= (hovered || value)
              ? "text-amber-400 fill-amber-400"
              : "text-slate-300"
              }`}
          />
        </button>
      ))}
    </div>
  );
}

// ── Review form for a specific order item ─────────────────────────────────────
function ReviewForm({ product, variantId, orderId, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) { toast.error("Vui lòng chọn số sao"); return; }
    setSubmitting(true);
    try {
      await postReview({ productId: product.id, variantId, orderId, rating, comment });
      toast.success("Đã gửi đánh giá!");
      onSuccess?.();
    } catch {
      toast.error("Không thể gửi đánh giá. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-zinc-100 border-4 border-black mt-4 shadow-[4px_4px_0_0_#000]">
      <div className="flex items-center gap-2">
        <span className="text-xs font-black uppercase tracking-widest text-black bg-white px-2 py-1 border-2 border-black">ĐÁNH GIÁ CỦA BẠN:</span>
        <div className="bg-white px-2 py-1 border-2 border-black"><StarRating value={rating} onChange={setRating} /></div>
        <span className="text-xs font-bold font-mono bg-yellow-400 px-1 border-2 border-black">({rating}/5)</span>
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="CHIA SẺ CẢM NHẬN CỦA BẠN VỀ SẢN PHẨM..."
        rows={3}
        className="w-full text-sm font-bold uppercase rounded-none border-4 border-black px-4 py-3 focus:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all shadow-[4px_4px_0_0_#000] resize-none bg-white placeholder:text-zinc-400 font-sans"
      />
      <Button
        type="submit"
        disabled={submitting}
        className="bg-rose-500 hover:bg-rose-600 text-white rounded-none border-4 border-black px-6 h-12 font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:-translate-y-1 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
      >
        {submitting ? <Loader2 className="size-5 stroke-[3px] animate-spin mr-2" /> : <Check className="size-5 stroke-[3px] mr-2" />}
        GỬI ĐÁNH GIÁ
      </Button>
    </form>
  );
}

// ── Pending Review Card (Order Item) ──────────────────────────────────────────
function PendingReviewCard({ review, refetch }) {
  const [showForm, setShowForm] = useState(false);

  const createdAt = new Date(review.createdAt);
  const deadline = new Date(createdAt);
  deadline.setDate(createdAt.getDate() + 30); // 30 ngày để đánh giá

  return (
    <div className="bg-white border-4 border-black shadow-[6px_6px_0_0_#000] p-5 space-y-4 mb-6 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#000] transition-all">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b-4 border-black gap-2">
        <div className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-white bg-black px-3 py-1 border-2 border-black w-fit">
          <Package className="size-4 stroke-[3px]" />
          ĐƠN HÀNG #{review.orderCode}
        </div>
        <span className="text-xs font-bold uppercase tracking-widest text-black flex items-center gap-1 border-2 border-black px-2 py-1 bg-yellow-400 w-fit">{formatDate(review.createdAt)}</span>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="size-24 rounded-none overflow-hidden bg-white shrink-0 border-2 border-black shadow-[2px_2px_0_0_#000]">
          <img
            src={review.productImage || "https://placehold.co/100"}
            alt={review.productName}
            className="size-full object-cover mix-blend-multiply"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-black uppercase tracking-wider text-black line-clamp-2">{review.productName}</p>
          <p className="inline-block text-xs font-bold uppercase bg-yellow-400 border-2 border-black px-1 mt-1 text-black">{review.variantName}</p>

          {showForm ? (
            <div className="mt-4">
              <ReviewForm
                product={{ id: review.productId }}
                variantId={null} // Variant info is already in variantName
                orderId={review.orderId}
                onSuccess={() => { setShowForm(false); refetch(); }}
              />
            </div>
          ) : (
            <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <Button
                onClick={() => setShowForm(true)}
                className="bg-cyan-400 text-black border-4 border-black font-black uppercase tracking-widest h-10 px-6 rounded-none shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:bg-cyan-300 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all"
              >
                <PenLine className="size-4 stroke-[3px] mr-2" /> VIẾT ĐÁNH GIÁ
              </Button>
              <p className="text-xs font-bold uppercase tracking-widest text-rose-500 bg-black flex items-center gap-2 px-3 py-2 border-2 border-black w-max">
                <Clock className="size-4 stroke-[3px]" /> ĐÁNH GIÁ TRƯỚC {formatDate(deadline)}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Finished Review Card ─────────────────────────────────────────────────────
function ReviewedItemCard({ review }) {
  const navigate = useNavigate();

  return (
    <div
      onClick={() => review.orderCode && navigate(`/my-orders/${review.orderCode}`)}
      className="bg-white border-4 border-black shadow-[6px_6px_0_0_#000] p-5 space-y-4 cursor-pointer hover:bg-zinc-50 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#000] transition-all group mb-6"
    >
      <div className="flex items-start justify-between gap-4 border-b-4 border-black pb-4">
        <div className="flex items-center gap-4">
          <div className="size-20 rounded-none overflow-hidden border-2 border-black bg-white shadow-[2px_2px_0_0_#000]">
            <img
              src={review.productImage || (review.images?.length > 0 ? review.images[0] : "https://placehold.co/100")}
              alt="product"
              className="size-full object-cover group-hover:scale-110 transition-transform mix-blend-multiply"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-black uppercase tracking-wider text-black line-clamp-2">
              {review.productName || "SẢN PHẨM ĐÃ ĐÁNH GIÁ"}
            </p>
            <div className="flex items-center gap-2 mt-2">
              {review.variantName && (
                <span className="text-xs font-bold uppercase tracking-widest bg-yellow-400 border-2 border-black px-1 text-black">
                  {review.variantName}
                </span>
              )}
              <span className="text-xs font-bold uppercase tracking-widest text-zinc-600 bg-white border-2 border-black px-1">{formatDate(review.createdAt)}</span>
            </div>
          </div>
        </div>
        {review.orderCode && (
          <div className="text-xs font-black uppercase tracking-widest text-white bg-black border-2 border-transparent px-2 py-1 rotate-1 shadow-[2px_2px_0_0_#000]">
            #{review.orderCode}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-2">
        <div className="flex items-center bg-zinc-100 w-fit px-2 py-1 border-2 border-black">
          <StarRating value={review.rating} readonly size="size-4" />
        </div>
        <p className="text-base font-bold uppercase text-black leading-relaxed border-l-4 border-cyan-400 pl-4 bg-zinc-50 py-2 italic">{review.comment}</p>

        {review.images?.length > 0 && (
          <div className="flex gap-3 mt-4 overflow-x-auto pb-4 custom-scrollbar">
            {review.images.map((img, idx) => (
              <img
                key={idx}
                src={img}
                alt="review attachment"
                className="size-20 rounded-none object-cover border-4 border-black flex-shrink-0 shadow-[4px_4px_0_0_#000]"
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Skeleton ──────────────────────────────────────────────────────────────────
function ReviewPageSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-lg" />
            <div className="space-y-1.5">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function MyReviewsPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useSelector((state) => state.auth) || {};

  const [activeTab, setActiveTab] = useState("pending");
  const [pendingData, setPendingData] = useState({ content: [], totalPages: 0, totalElements: 0, number: 0 });
  const [reviewedData, setReviewedData] = useState({ content: [], totalPages: 0, totalElements: 0, number: 0 });
  const [loading, setLoading] = useState(true);

  const fetchPending = async (page = 0) => {
    setLoading(true);
    try {
      const data = await getMyPendingReviews(page, 5);
      setPendingData(data);
    } catch {
      toast.error("Không thể tải đơn hàng chờ đánh giá");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviewed = async (page = 0) => {
    setLoading(true);
    try {
      const data = await getMyReviews(page, 5);
      setReviewedData(data);
    } catch {
      toast.error("Không thể tải lịch sử đánh giá");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) { navigate("/login"); return; }
    if (activeTab === "pending") fetchPending(0);
    else fetchReviewed(0);
  }, [isAuthenticated, activeTab, navigate]);

  return (
    <div className="relative min-h-screen bg-zinc-50 font-sans text-black pb-16 overflow-hidden">
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply pointer-events-none"></div>

        <div className="container mx-auto px-4 py-16 lg:py-20 max-w-7xl relative z-10 flex flex-col md:flex-row gap-8">
      <ProfileSidebar />
      
      <main className="flex-1">
        <div className="flex items-center gap-3 mb-8">
          <h1 className="text-2xl font-black uppercase tracking-widest text-black bg-yellow-400 px-3 py-1 border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-1">ĐÁNH GIÁ CỦA TÔI</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-2 mb-8 h-auto p-0 bg-transparent gap-4">
            <TabsTrigger value="pending" className="h-14 border-4 border-black bg-white rounded-none data-[state=active]:bg-cyan-400 data-[state=active]:shadow-[4px_4px_0_0_#000] data-[state=active]:-translate-y-1 transition-all text-xs sm:text-sm font-black uppercase tracking-widest data-[state=active]:text-black text-black">
              CHỜ ĐÁNH GIÁ ({pendingData.totalElements})
            </TabsTrigger>
            <TabsTrigger value="reviewed" className="h-14 border-4 border-black bg-white rounded-none data-[state=active]:bg-rose-500 data-[state=active]:shadow-[4px_4px_0_0_#000] data-[state=active]:-translate-y-1 transition-all text-xs sm:text-sm font-black uppercase tracking-widest data-[state=active]:text-white text-black">
              ĐÃ ĐÁNH GIÁ ({reviewedData.totalElements})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending" className="space-y-4 outline-none">
            {loading ? (
              <ReviewPageSkeleton />
            ) : pendingData.content.length === 0 ? (
              <div className="border-4 border-black shadow-[8px_8px_0_0_#000] bg-white py-20 flex flex-col items-center justify-center text-center rotate-1">
                <div className="size-32 bg-cyan-400 flex items-center justify-center border-4 border-black shadow-[4px_4px_0_0_#000] mb-6 -rotate-2">
                  <Star className="size-16 stroke-[3px] text-black" />
                </div>
                <h2 className="text-2xl font-black uppercase tracking-widest text-black bg-yellow-400 px-3 border-2 border-black rotate-1 shadow-[2px_2px_0_0_#000]">TUYỆT VỜI!</h2>
                <p className="text-sm font-bold uppercase tracking-widest text-zinc-600 mt-4">BẠN KHÔNG CÓ ĐƠN HÀNG NÀO CHỜ ĐÁNH GIÁ.</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {pendingData.content.map((review, idx) => (
                    <PendingReviewCard key={idx} review={review} refetch={() => fetchPending(pendingData.number)} />
                  ))}
                </div>
                <Pagination 
                  current={pendingData.number} 
                  total={pendingData.totalPages} 
                  onPageChange={(p) => fetchPending(p)} 
                />
              </>
            )}
          </TabsContent>

          <TabsContent value="reviewed" className="space-y-4 outline-none">
            {loading ? (
              <ReviewPageSkeleton />
            ) : reviewedData.content.length === 0 ? (
              <div className="border-4 border-black shadow-[8px_8px_0_0_#000] bg-white py-20 flex flex-col items-center justify-center text-center -rotate-1">
                <div className="size-32 bg-rose-500 flex items-center justify-center border-4 border-black shadow-[4px_4px_0_0_#000] mb-6 rotate-2">
                  <Package className="size-16 stroke-[3px] text-white" />
                </div>
                <p className="text-sm font-bold uppercase tracking-widest text-zinc-600 bg-yellow-400 px-3 py-1 border-2 border-black">BẠN CHƯA CÓ TRẢI NGHIỆM NÀO ĐỂ ĐÁNH GIÁ.</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  {reviewedData.content.map((review) => (
                    <ReviewedItemCard key={review.id} review={review} />
                  ))}
                </div>
                <Pagination 
                  current={reviewedData.number} 
                  total={reviewedData.totalPages} 
                  onPageChange={(p) => fetchReviewed(p)} 
                />
              </>
            )}
          </TabsContent>
        </Tabs>
      </main>
      </div>
    </div>
  );
}
