import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Star, Loader2, ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { postReview, getReviewByOrderAndProduct } from "@/services/reviewApi";
import { Textarea } from "@/components/ui/textarea";

export function ReviewDialog({ isOpen, onClose, orderId, product, onSuccess }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [images, setImages] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingReview, setIsLoadingReview] = useState(false);

  // Fetch existing review if in view mode
  useEffect(() => {
    if (isOpen && product?.isViewMode && orderId && product?.productId) {
      const fetchReview = async () => {
        setIsLoadingReview(true);
        try {
          const data = await getReviewByOrderAndProduct(orderId, product.productId);
          setRating(data.rating || 5);
          setComment(data.comment || "");
          setImages(data.images || []);
        } catch (error) {
          toast.error("Không thể tải thông tin đánh giá.");
          onClose();
        } finally {
          setIsLoadingReview(false);
        }
      };
      fetchReview();
    } else if (isOpen && !product?.isViewMode) {
      // Reset form for create mode
      setRating(5);
      setComment("");
      setImages([]);
      setImageUrlInput("");
    }
  }, [isOpen, product, orderId, onClose]);

  // Add image by URL (Cloudinary upload should be here in a real app)
  const handleAddImage = () => {
    if (!imageUrlInput.trim()) return;
    if (images.length >= 5) {
      toast.error("Chỉ được tải lên tối đa 5 ảnh");
      return;
    }
    setImages([...images, imageUrlInput.trim()]);
    setImageUrlInput("");
  };

  const removeImage = (index) => {
    if (product?.isViewMode) return;
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (rating < 1 || rating > 5) {
      toast.error("Vui lòng chọn mức độ đánh giá (từ 1 đến 5 sao)");
      return;
    }
    
    setIsSubmitting(true);
    try {
      await postReview({
        orderId: orderId,
        productId: product.productId,
        rating,
        comment,
        images,
      });
      toast.success("Cảm ơn bạn đã đánh giá sản phẩm!");
      if (onSuccess) onSuccess(product.productId);
      
      // Reset form
      setRating(5);
      setComment("");
      setImages([]);
      onClose();
    } catch (error) {
      // Backend throws if already reviewed or not delivered
      toast.error(error.response?.data?.message || "Không thể gửi đánh giá. Vui lòng thử lại.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isViewMode = product?.isViewMode;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0 overflow-hidden bg-white/95 backdrop-blur-md border-indigo-100">
        <DialogHeader className="p-6 pb-4 border-b border-slate-100 bg-slate-50">
          <DialogTitle className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            {isViewMode ? "Chi tiết đánh giá" : "Đánh giá sản phẩm"}
          </DialogTitle>
        </DialogHeader>

        {isLoadingReview ? (
          <div className="p-12 flex flex-col items-center justify-center space-y-4">
            <Loader2 className="size-8 animate-spin text-indigo-500" />
            <p className="text-sm text-slate-500 font-medium">Đang tải đánh giá...</p>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* Product Info */}
            {product && (
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <img 
                  src={product.image || "https://placehold.co/100"} 
                  alt={product.name} 
                  className="size-16 rounded-xl object-cover border shadow-sm"
                />
                <div>
                  <h4 className="font-semibold text-slate-800 line-clamp-1">{product.name}</h4>
                  <p className="text-sm text-slate-500 mt-1">
                    Đơn hàng: <span className="font-mono text-xs">{orderId}</span>
                  </p>
                </div>
              </div>
            )}

            {/* Star Rating */}
            <div className="flex flex-col items-center gap-3">
              <span className="text-sm font-semibold text-slate-600 uppercase tracking-wider">
                Chất lượng sản phẩm
              </span>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => !isViewMode && setRating(star)}
                    disabled={isViewMode}
                    className={`transition-transform focus:outline-none ${!isViewMode && "hover:scale-110 active:scale-95"}`}
                  >
                    <Star 
                      className={`size-10 transition-colors ${
                        star <= rating 
                          ? "text-amber-400 fill-amber-400 drop-shadow-sm" 
                          : "text-slate-200"
                      } ${!isViewMode && star > rating && "hover:text-amber-200"}`} 
                    />
                  </button>
                ))}
              </div>
              <span className="text-sm font-medium text-amber-600">
                {rating === 5 ? "Tuyệt vời" : rating === 4 ? "Hài lòng" : rating === 3 ? "Bình thường" : rating === 2 ? "Tạm được" : "Rất tệ"}
              </span>
            </div>

            {/* Comment */}
            {(comment || !isViewMode) && (
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700">Nhận xét của bạn</label>
                <Textarea 
                  value={comment}
                  onChange={(e) => !isViewMode && setComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm về sản phẩm (chất liệu, màu sắc, độ vừa vặn...)"
                  className="resize-none h-28 bg-slate-50 border-slate-200 focus-visible:ring-indigo-500/50 rounded-xl"
                  maxLength={500}
                  readOnly={isViewMode}
                />
                {!isViewMode && <p className="text-xs text-slate-400 text-right">{comment.length}/500</p>}
              </div>
            )}

            {/* Images */}
            {(images.length > 0 || !isViewMode) && (
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700 flex items-center justify-between">
                  Hình ảnh đính kèm
                  {!isViewMode && <span className="text-xs font-normal text-slate-400">({images.length}/5)</span>}
                </label>
                
                {/* Input to add URL */}
                {!isViewMode && images.length < 5 && (
                  <div className="flex gap-2">
                    <input 
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Dán link ảnh vào đây (https://...)"
                      className="flex-1 text-sm px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    <Button 
                      onClick={handleAddImage}
                      variant="outline"
                      className="rounded-xl border-dashed"
                    >
                      <ImagePlus className="size-4 mr-2" /> Thêm
                    </Button>
                  </div>
                )}

                {/* Display added images */}
                {images.length > 0 && (
                  <div className="flex gap-3 overflow-x-auto pb-2">
                    {images.map((img, idx) => (
                      <div key={idx} className="relative shrink-0 group">
                        <img src={img} alt="Review" className="size-20 rounded-xl object-cover border border-slate-200" />
                        {!isViewMode && (
                          <button 
                            onClick={() => removeImage(idx)}
                            className="absolute -top-2 -right-2 bg-red-500 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-600"
                          >
                            <X className="size-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <div className="p-6 pt-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          {isViewMode ? (
            <Button onClick={onClose} className="rounded-xl px-8 font-medium">
              Đóng
            </Button>
          ) : (
            <>
              <Button variant="ghost" onClick={onClose} disabled={isSubmitting} className="rounded-xl font-medium">
                Hủy bỏ
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-8 font-semibold shadow-md shadow-indigo-600/20"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang gửi...
                  </>
                ) : (
                  "Gửi đánh giá"
                )}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
