import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getReviewsByProduct } from "@/services/reviewApi";
import { Star, ThumbsUp, MessageSquare, Image as ImageIcon, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const RATING_FILTERS = [
    { value: null, label: "Tất cả" },
    { value: 5, label: "5 Sao" },
    { value: 4, label: "4 Sao" },
    { value: 3, label: "3 Sao" },
    { value: 2, label: "2 Sao" },
    { value: 1, label: "1 Sao" },
];

export default function ProductReviewSection({ productId }) {
    const [page, setPage] = useState(0);
    const size = 5;
    const [ratingFilter, setRatingFilter] = useState(null);
    const [hasImage, setHasImage] = useState(false);
    const [hasComment, setHasComment] = useState(false);

    const { data: reviewData, isLoading, isError } = useQuery({
        queryKey: ["reviews", productId, ratingFilter, hasImage, hasComment, page],
        queryFn: () => getReviewsByProduct(productId, { rating: ratingFilter, hasImage, hasComment, page, size }),
        keepPreviousData: true,
    });

    const stats = reviewData?.statistics;
    const reviews = reviewData?.reviews || [];
    const totalPages = reviewData?.totalPages || 0;

    const parseDate = (dateString) => {
        try {
            return format(new Date(dateString), "dd MMM yyyy 'lúc' HH:mm", { locale: vi });
        } catch (e) {
            return dateString;
        }
    };

    if (isLoading && !reviewData) {
        return (
            <div className="space-y-8 animate-pulse">
                <Skeleton className="h-40 w-full rounded-2xl" />
                <div className="space-y-4">
                    <Skeleton className="h-32 w-full rounded-2xl" />
                    <Skeleton className="h-32 w-full rounded-2xl" />
                </div>
            </div>
        );
    }

    if (isError) {
        return <div className="text-center text-muted-foreground py-8">Lỗi tải đánh giá sản phẩm.</div>;
    }

    return (
        <div className="space-y-8">
            <h2 className="text-2xl font-bold tracking-tight">Đánh Giá Sản Phẩm</h2>

            {/* Statistics Banner */}
            <div className="grid md:grid-cols-12 gap-8 items-center bg-primary/5 p-6 rounded-3xl border border-primary/10">
                {/* Score */}
                <div className="md:col-span-3 lg:col-span-2 flex flex-col items-center justify-center space-y-2 border-b md:border-b-0 md:border-r border-primary/20 pb-6 md:pb-0 md:pr-6">
                    <div className="text-5xl font-black text-primary">
                        {stats?.averageRating?.toFixed(1) || "0.0"}
                        <span className="text-2xl text-muted-foreground font-semibold">/5</span>
                    </div>
                    <div className="flex gap-1 text-yellow-400">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Star key={star} className={`size-5 ${star <= Math.round(stats?.averageRating || 0) ? "fill-current" : "text-muted/40 stroke-muted-foreground/30"}`} />
                        ))}
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">{stats?.totalReviews || 0} đánh giá</p>
                </div>

                {/* Filters */}
                <div className="md:col-span-9 lg:col-span-10 flex flex-wrap gap-3">
                    {RATING_FILTERS.map((filter) => (
                        <Button
                            key={filter.label}
                            variant={ratingFilter === filter.value ? "default" : "outline"}
                            className="rounded-full shadow-sm"
                            onClick={() => {
                                setRatingFilter(filter.value);
                                setPage(0);
                            }}
                        >
                            {filter.label}
                            {filter.value === null && ` (${stats?.totalReviews || 0})`}
                            {filter.value === 5 && ` (${stats?.count5Star || 0})`}
                            {filter.value === 4 && ` (${stats?.count4Star || 0})`}
                            {filter.value === 3 && ` (${stats?.count3Star || 0})`}
                            {filter.value === 2 && ` (${stats?.count2Star || 0})`}
                            {filter.value === 1 && ` (${stats?.count1Star || 0})`}
                        </Button>
                    ))}
                    <Button
                        variant={hasComment ? "default" : "outline"}
                        className="rounded-full shadow-sm"
                        onClick={() => {
                            setHasComment(!hasComment);
                            setPage(0);
                        }}
                    >
                        <MessageSquare className="mr-2 size-4" /> Có Bình luận ({stats?.countWithComments || 0})
                    </Button>
                    <Button
                        variant={hasImage ? "default" : "outline"}
                        className="rounded-full shadow-sm"
                        onClick={() => {
                            setHasImage(!hasImage);
                            setPage(0);
                        }}
                    >
                        <ImageIcon className="mr-2 size-4" /> Có Hình ảnh ({stats?.countWithImages || 0})
                    </Button>
                </div>
            </div>

            {/* Review List */}
            <div className="space-y-6">
                {reviews.length === 0 ? (
                    <div className="text-center py-16 bg-muted/20 rounded-3xl border border-dashed">
                        <MessageSquare className="size-12 animate-pulse text-muted-foreground/50 mx-auto mb-4" />
                        <h3 className="text-lg font-bold">Chưa có đánh giá nào</h3>
                        <p className="text-sm text-muted-foreground mt-1">Hãy là người đầu tiên trải nghiệm và đánh giá sản phẩm này.</p>
                    </div>
                ) : (
                    reviews.map((review) => (
                        <div key={review.id} className="flex gap-4 p-6 rounded-3xl bg-background border shadow-sm hover:shadow-md transition-all">
                            <Avatar className="size-12 border shadow-sm">
                                <AvatarImage src={review.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${review.fullName}`} />
                                <AvatarFallback>{review.fullName?.charAt(0) || "U"}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1 space-y-3">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h4 className="font-semibold text-base">{review.fullName || "Người dùng ẩn danh"}</h4>
                                    </div>
                                    <div className="flex items-center gap-2 mt-1">
                                        <div className="flex text-yellow-500">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star key={star} className={`size-3.5 ${star <= review.rating ? "fill-current" : "text-muted"}`} />
                                            ))}
                                        </div>
                                        <span className="text-xs text-muted-foreground">·</span>
                                        <span className="text-xs text-muted-foreground">{parseDate(review.createdAt)}</span>
                                    </div>
                                    {review.variantName && (
                                        <p className="text-xs font-medium text-muted-foreground mt-1">Phân loại: {review.variantName}</p>
                                    )}
                                </div>

                                {review.comment && (
                                    <p className="text-sm leading-relaxed text-foreground/90">{review.comment}</p>
                                )}

                                {review.images && review.images.length > 0 && (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        {review.images.map((img, i) => (
                                            <div key={i} className="relative size-20 rounded-xl overflow-hidden border cursor-zoom-in hover:opacity-90 transition-opacity">
                                                <img src={img} alt="Review attachment" className="w-full h-full object-cover" />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-6">
                    <Button
                        variant="outline"
                        disabled={page === 0}
                        onClick={() => setPage(p => Math.max(0, p - 1))}
                        className="rounded-full px-6"
                    >
                        Trang trước
                    </Button>
                    <span className="text-sm font-medium px-4">Trang {page + 1} / {totalPages}</span>
                    <Button
                        variant="outline"
                        disabled={page >= totalPages - 1}
                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                        className="rounded-full px-6"
                    >
                        Trang kế tiếp
                    </Button>
                </div>
            )}
        </div>
    );
}
