import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { postReview } from "@/services/reviewApi";
import { Star, Loader2, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

export default function WriteReviewModal({ isOpen, onClose, product, orderId }) {
    const queryClient = useQueryClient();
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [comment, setComment] = useState("");
    const [images, setImages] = useState([]);
    const [imgInput, setImgInput] = useState("");

    const { mutate: submitReview, isPending } = useMutation({
        mutationFn: postReview,
        onSuccess: () => {
            toast.success("Đánh giá của bạn đã được gửi thành công!");
            // Invalidate queries to refresh order lists and product reviews
            queryClient.invalidateQueries(["orders"]);
            queryClient.invalidateQueries(["product-reviews", product?.id]);
            handleClose();
        },
        onError: (error) => {
            toast.error(error.response?.data?.message || error.message || "Có lỗi xảy ra khi gửi đánh giá.");
        }
    });

    const handleAddImage = () => {
        if (!imgInput.trim()) return;
        if (images.length >= 5) {
            toast.error("Chỉ được thêm tối đa 5 hình ảnh.");
            return;
        }
        setImages([...images, imgInput.trim()]);
        setImgInput("");
    };

    const handleRemoveImage = (index) => {
        setImages(images.filter((_, i) => i !== index));
    };

    const handleSubmit = () => {
        if (rating === 0) {
            toast.error("Vui lòng chọn số sao đánh giá!");
            return;
        }

        submitReview({
            productId: product.id,
            orderId: orderId,
            rating,
            comment,
            images
        });
    };

    const handleClose = () => {
        setRating(0);
        setHoverRating(0);
        setComment("");
        setImages([]);
        setImgInput("");
        onClose();
    };

    if (!product) return null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Đánh giá sản phẩm</DialogTitle>
                    <DialogDescription>
                        Trải nghiệm của bạn với <span className="font-semibold text-foreground">{product.name}</span> như thế nào?
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-6 py-4">
                    {/* Star Rating */}
                    <div className="flex flex-col items-center justify-center space-y-2">
                        <Label>Chọn số sao</Label>
                        <div className="flex gap-2">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`size-10 cursor-pointer transition-all ${(hoverRating || rating) >= star
                                            ? "fill-yellow-400 text-yellow-400 scale-110"
                                            : "text-muted-foreground hover:text-yellow-400"
                                        }`}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    onClick={() => setRating(star)}
                                />
                            ))}
                        </div>
                        <span className="text-sm font-medium text-muted-foreground mt-2">
                            {rating === 1 && "Tệ"}
                            {rating === 2 && "Kém"}
                            {rating === 3 && "Bình thường"}
                            {rating === 4 && "Tốt"}
                            {rating === 5 && "Tuyệt vời!"}
                        </span>
                    </div>

                    {/* Comment */}
                    <div className="space-y-2">
                        <Label htmlFor="comment">Nhận xét (Tùy chọn)</Label>
                        <Textarea
                            id="comment"
                            placeholder="Hãy chia sẻ nhận xét của bạn về sản phẩm này nhé..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="resize-none"
                            rows={4}
                        />
                    </div>

                    {/* Images (Fallback to URLs since file upload might need backend support) */}
                    <div className="space-y-2">
                        <Label>Hình ảnh minh họa (Link ảnh - Tùy chọn)</Label>
                        <div className="flex gap-2">
                            <Input
                                placeholder="https://example.com/image.jpg"
                                value={imgInput}
                                onChange={(e) => setImgInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddImage())}
                            />
                            <Button type="button" variant="secondary" onClick={handleAddImage}>
                                <ImagePlus className="size-4" />
                            </Button>
                        </div>

                        {images.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                                {images.map((img, i) => (
                                    <div key={i} className="relative size-16 rounded-xl overflow-hidden border group">
                                        <img src={img} alt="" className="w-full h-full object-cover" />
                                        <button
                                            onClick={() => handleRemoveImage(i)}
                                            className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={handleClose} disabled={isPending}>Hủy</Button>
                    <Button onClick={handleSubmit} disabled={isPending}>
                        {isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                        Gửi đánh giá
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
