import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useLoaderData } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getProductBySlug, getProductImage } from "@/services/productApi";
import { addItemToCart } from "@/store/cartSlice";
import { toggleWishlist, getWishlistIds } from "@/services/wishlistApi";
import { useQuery } from "@tanstack/react-query";
import { getProductReviews } from "@/services/reviewApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Star, Package, ArrowLeft, Check, Loader2, Heart } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import graffiti5 from "@/assets/grafitypic/graffiti_bg_5.png";
import graffiti8 from "@/assets/grafitypic/graffiti_bg_6.png";
import graffiti4 from "@/assets/grafitypic/graffiti_bg_4.png";

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSelector((state) => state.auth) || {};

  // Retrieve data pre-fetched by the route loader
  const { product: productReview, reviewData } = useLoaderData() || {};

  // No longer need loading state for the page itself since loader blocks transition
  const [addingToCart, setAddingToCart] = useState(false);
  const [togglingWishlist, setTogglingWishlist] = useState(false);

  // Reviews state (initialized from loader)
  const [reviews, setReviews] = useState(reviewData?.reviews ?? reviewData?.content ?? []);
  const [reviewMeta, setReviewMeta] = useState({
    averageRating: reviewData?.statistics?.averageRating ?? 0,
    totalReviews: reviewData?.statistics?.totalReviews ?? 0,
    stats: reviewData?.statistics ?? {}
  });
  const [reviewFilter, setReviewFilter] = useState(null); // null = all, 1-5 = star filter
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewPage, setReviewPage] = useState(0);

  // States for variants processing

  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        const productData = await getProductBySlug(slug);
        setProduct(productData);

        const imageData = await getProductImage(productData.id);
        setImages(imageData || []);

        if (productData.variants?.length > 0) {
          setSelectedColor(productData.variants[0].color);
        }


      } catch (error) {
        toast.error("Không tìm thấy sản phẩm");
        navigate("/products");
      } finally {
        setLoading(false);
      }
    };

    if (slug) fetchData();
  }, [slug, navigate]);

  // Use React Query's global wishlist cache
  const { data: wishlistIdsData = [] } = useQuery({
    queryKey: ["wishlistIds"],
    queryFn: getWishlistIds,
    enabled: !!isAuthenticated,
  });
  const wishlistIds = isAuthenticated ? wishlistIdsData : [];

  const isCurrentlyWishlisted = product?.id ? wishlistIds.includes(product.id) : false;

  // Colors
  const colors = useMemo(() => {
    if (!product?.variants) return [];
    return [...new Set(product.variants.map(v => v.color))];
  }, [product]);

  const sizesForSelectedColor = useMemo(() => {
    if (!product?.variants || !selectedColor) return [];
    return product.variants.filter(v => v.color === selectedColor);
  }, [product, selectedColor]);

  const currentVariant = useMemo(() => {
    if (!selectedColor || !selectedSize) return null;

    return product?.variants?.find(
      v => v.color === selectedColor && v.size === selectedSize
    );
  }, [product, selectedColor, selectedSize]);

  // Auto select size
  // Set default selection (color & size) when product loads
  useEffect(() => {
    if (colors.length > 0 && !selectedColor) {
      setSelectedColor(colors[0]);
    }
  }, [colors, selectedColor]);

  // Reset size when color changes
  useEffect(() => {
    if (sizesForSelectedColor.length > 0) {
      const available = sizesForSelectedColor.find(v => v.stockQuantity > 0);
      setSelectedSize(available ? available.size : sizesForSelectedColor[0].size);
    } else {
      setSelectedSize(null);
    }
  }, [sizesForSelectedColor]);

  const handleAddToCart = async () => {
    if (!currentVariant) {
      toast.error("Vui lòng chọn màu sắc và kích thước");
      return;
    }
    if (currentVariant.stockQuantity <= 0) {
      toast.error("Sản phẩm đã hết hàng cho phân loại này");
      return;
    }
    setAddingToCart(true);
    try {
      await dispatch(addItemToCart({
        productVariantId: currentVariant.id,
        quantity: 1
      })).unwrap();
      toast.success(`Đã thêm vào giỏ hàng! Size: ${selectedSize}`);
    } catch (error) {
      toast.error(error.message || "Lỗi khi thêm vào giỏ hàng");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) { toast.error("Vui lòng đăng nhập để lưu yêu thích"); return; }
    setTogglingWishlist(true);

    // Optimistic UI update
    queryClient.setQueryData(["wishlistIds"], (old) => {
      if (!old) return [product.id];
      return old.includes(product.id) ? old.filter(id => id !== product.id) : [...old, product.id];
    });

    try {
      const response = await toggleWishlist(product.id);

      let isAdded;
      if (typeof response === 'object' && response !== null && 'added' in response) {
        isAdded = response.added;
      } else {
        // Fallback if backend hasn't been recompiled yet and returns a String
        isAdded = !isCurrentlyWishlisted;
      }

      toast.success(isAdded ? "Đã thêm vào yêu thích ❤️" : "Đã hủy yêu thích");
      queryClient.invalidateQueries(["wishlistIds"]);
    } catch {
      toast.error("Không thể cập nhật yêu thích");
    } finally {
      setTogglingWishlist(false);
    }
  };

  // Fetch reviews ONLY when filter or page changes (initial data comes from loader)
  useEffect(() => {
    if (!product?.id) return;
    // Skip fetching if we're on page 0 with no filter (handled by loader)
    if (reviewPage === 0 && reviewFilter === null && reviews.length > 0) return;

    const fetchReviews = async () => {
      setReviewLoading(true);
      try {
        const data = await getProductReviews(product.id, { rating: reviewFilter, page: reviewPage, size: 5 });
        setReviews(data?.reviews ?? data?.content ?? []);
        setReviewMeta({
          averageRating: data?.statistics?.averageRating ?? 0,
          totalReviews: data?.statistics?.totalReviews ?? 0,
          stats: data?.statistics ?? {}
        });
      } catch {
        // reviews optional, don't notify
      } finally {
        setReviewLoading(false);
      }
    };
    fetchReviews();
  }, [product?.id, reviewFilter, reviewPage, reviews.length]);

  if (!product) return <div className="text-center py-32 text-slate-500 font-medium">Không tìm thấy sản phẩm</div>;

  return (
    <div className="space-y-8 -mb-8 relative isolate pb-12">
      {/* Graffiti Decorative Backgrounds */}
      <div className="absolute inset-x-0 -top-10 bottom-0 -z-10 overflow-hidden w-[100vw] ml-[calc(50%-50vw)] pointer-events-none">
        <img
          src={graffiti5}
          alt="Graffiti Art 5"
          draggable={false}
          className="select-none absolute top-[5%] -left-[10%] lg:-left-[7%] w-[300px] lg:w-[450px] -rotate-90 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti8}
          alt="Graffiti Art 6"
          draggable={false}
          className="select-none absolute top-[40%] right-[0%] lg:right-[-7%] w-[250px] lg:w-[400px] rotate-90 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti4}
          alt="Graffiti Art 4"
          draggable={false}
          className="select-none absolute top-[70%] left-[0%] lg:-left-[7%] w-[250px] lg:w-[400px] -rotate-90 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 mt-8 w-full">

        <div className="flex justify-start mb-6">
          <Button
            variant="outline"
            className="border-4 border-black rounded-none bg-white text-black font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all px-6 py-6"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="mr-3 size-5 stroke-[3px]" /> Quay lại
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 bg-white rounded-none p-6 md:p-10 shadow-[8px_8px_0_0_#000] border-4 border-black relative z-10">

          {/* Image Gallery */}
          <div className="space-y-4">

            <div className="aspect-square bg-zinc-100 rounded-none overflow-hidden border-4 border-black shadow-[4px_4px_0_0_#000] relative">
              {images.length > 0 ? (
                <img
                  src={images[selectedImage]?.imageUrl}
                  alt={product.name}
                  draggable={false}
                  className="select-none w-full h-full object-contain mix-blend-multiply"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-zinc-500 font-bold uppercase">
                  <Package className="size-20 mb-4 stroke-[3px]" />
                  <p>Lỗi hiển thị</p>
                </div>
              )}
            </div>

            {images.length > 1 && (
              <div className="grid grid-cols-5 gap-4">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(idx)}
                    className={`aspect-square rounded-none overflow-hidden border-4 border-black transition-all ${selectedImage === idx
                      ? "shadow-[2px_2px_0_0_#000] translate-x-1 translate-y-1 bg-yellow-400"
                      : "shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] bg-white"
                      }`}
                  >
                    <img
                      src={img.imageUrl}
                      alt={`thumb-${idx}`}
                      draggable={false}
                      className="select-none w-full h-full object-cover mix-blend-multiply"
                    />
                  </button>
                ))}
              </div>
            )}

          </div>

          {/* Product Info */}
          <div>

            <div className="mb-4 flex flex-wrap gap-3">
              <Badge className="bg-yellow-400 text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-xs px-3 py-1 shadow-[2px_2px_0_0_#000] hover:bg-yellow-300">
                {product.brandName}
              </Badge>
              <Badge variant="outline" className="bg-white text-black border-2 border-dashed border-black rounded-none uppercase font-bold text-xs px-3 py-1 shadow-[2px_2px_0_0_#000]">
                {product.categoryName}
              </Badge>
            </div>

            <h1 className="text-4xl lg:text-5xl font-black uppercase tracking-tight text-black leading-none mb-6">
              {product.name}
            </h1>



            <div className="mb-10 flex items-center gap-4 flex-wrap">
              {product.promotionalPrice && product.promotionalPrice < product.price ? (
                <>
                  <div className="text-3xl lg:text-4xl font-black bg-black text-white px-5 py-2 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 shadow-[4px_4px_0_0_#000]">
                    {product.promotionalPrice.toLocaleString()} đ
                  </div>
                  <div className="line-through text-zinc-500 font-bold text-xl decoration-4 decoration-rose-500">
                    {product.price.toLocaleString()} đ
                  </div>
                </>
              ) : (
                <div className="text-3xl lg:text-4xl font-black bg-black text-white px-5 py-2 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 shadow-[4px_4px_0_0_#000]">
                  {product.price.toLocaleString()} đ
                </div>
              )}
            </div>

            {/* Colors */}
            {colors.length > 0 && (
              <div className="mb-6">
                <h3 className="font-black uppercase tracking-widest text-lg mb-3"># Màu sắc</h3>
                <div className="flex gap-4 flex-wrap">
                  {colors.map(color => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`size-12 rounded-none border-4 transition-all ${selectedColor === color
                        ? "border-black shadow-[4px_4px_0_0_#000] scale-110 -rotate-6"
                        : "border-black opacity-40 hover:opacity-100 hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000]"
                        }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Sizes */}
            {sizesForSelectedColor.length > 0 && (
              <div className="mb-10">
                <h3 className="font-black uppercase tracking-widest text-lg mb-3"># Kích cỡ</h3>

                <div className="flex gap-3 flex-wrap">
                  {sizesForSelectedColor.map(v => {

                    const outOfStock = v.stockQuantity <= 0;

                    return (
                      <button
                        key={v.id}
                        onClick={() => setSelectedSize(v.size)}
                        disabled={outOfStock}
                        className={`px-5 py-3 border-4 border-black font-black uppercase text-lg transition-all rounded-none ${selectedSize === v.size
                          ? "bg-yellow-400 text-black shadow-[4px_4px_0_0_#000] translate-x-1 translate-y-1"
                          : outOfStock
                            ? "bg-zinc-200 text-zinc-400 cursor-not-allowed opacity-50"
                            : "bg-white text-black shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000]"
                          }`}
                      >
                        {v.size}
                      </button>
                    );
                  })}
                </div>

                {currentVariant && (
                  <div className={`mt-4 font-bold border-2 border-black inline-block px-3 py-1 rounded-none shadow-[2px_2px_0_0_#000] ${currentVariant.stockQuantity <= 0 ? "bg-rose-500 text-white" : "bg-cyan-100 text-black"}`}>
                    {currentVariant.stockQuantity > 0
                      ? `Kho: Còn ${currentVariant.stockQuantity} đôi`
                      : "CHÁY HÀNG"}
                  </div>
                )}
              </div>
            )}

            <div className="mt-auto space-y-4 pt-6">
              <div className="flex gap-3">
                <Button
                  size="lg"
                  className={`flex-1 h-[70px] text-xl font-black uppercase tracking-widest border-4 border-black rounded-none transition-all outline-none ${!currentVariant || currentVariant.stockQuantity <= 0 || addingToCart
                    ? "bg-zinc-300 text-zinc-500 cursor-not-allowed shadow-none translate-x-[4px] translate-y-[4px]"
                    : "bg-cyan-400 hover:bg-cyan-300 text-black shadow-[8px_8px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[6px_6px_0_0_#000] active:translate-x-[8px] active:translate-y-[8px] active:shadow-none"
                    }`}
                  disabled={!currentVariant || currentVariant.stockQuantity <= 0 || addingToCart}
                  onClick={handleAddToCart}
                >
                  {addingToCart ? (
                    <Loader2 className="mr-3 size-6 animate-spin stroke-[3px]" />
                  ) : (
                    <ShoppingCart className="mr-3 size-6 stroke-[3px]" />
                  )}
                  {!currentVariant
                    ? "CHỌN SIZE ĐÃ"
                    : currentVariant.stockQuantity <= 0
                      ? "SOLD OUT"
                      : addingToCart
                        ? "ĐANG BỎ GIỎ..."
                        : "CHO VÀO GIỎ!"}
                </Button>

                {/* Wishlist toggle */}
                <button
                  onClick={handleToggleWishlist}
                  disabled={togglingWishlist}
                  title={isCurrentlyWishlisted ? "Xóa khỏi yêu thích" : "Thêm vào yêu thích"}
                  className={`h-[70px] w-[70px] rounded-none border-4 border-black flex items-center justify-center shrink-0 transition-all outline-none ${isCurrentlyWishlisted
                    ? "bg-rose-500 text-white shadow-[8px_8px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[6px_6px_0_0_#000] active:translate-x-[8px] active:translate-y-[8px] active:shadow-none"
                    : "bg-white text-black shadow-[8px_8px_0_0_#000] hover:bg-rose-100 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[6px_6px_0_0_#000] hover:text-rose-500 active:translate-x-[8px] active:translate-y-[8px] active:shadow-none"
                    } disabled:opacity-50`}
                >
                  {togglingWishlist ? (
                    <Loader2 className="size-8 animate-spin stroke-[3px]" />
                  ) : (
                    <Heart className={`size-8 stroke-[3px] transition-all ${isCurrentlyWishlisted ? "fill-white" : ""}`} />
                  )}
                </button>
              </div>
            </div>

            {product.description && (
              <div className="mt-12 bg-zinc-100 p-6 border-4 border-black shadow-[6px_6px_0_0_#000] border-dashed">
                <h3 className="font-black uppercase tracking-widest text-xl mb-4 text-black bg-yellow-400 inline-block px-2 border-2 border-black rotate-2 shadow-[2px_2px_0_0_#000]">CHÚ THÍCH</h3>
                <div className="font-bold text-black/80 space-y-2">
                  {product.description.split("\n").map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* ── Reviews Section ──────────────────────────── */}
        <div className="mt-12 bg-white rounded-none p-6 md:p-10 shadow-[8px_8px_0_0_#000] border-4 border-black relative z-10 mb-12">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 pb-6 border-b-4 border-black">
            <h2 className="text-2xl lg:text-3xl font-black uppercase tracking-widest flex items-center gap-3">
              <Star className="size-8 text-black fill-yellow-400 stroke-[3px]" />
              Đánh giá sản phẩm
            </h2>
            {reviewMeta.totalReviews > 0 && (
              <div className="flex items-center gap-3 mt-4 md:mt-0 bg-yellow-400 px-4 py-2 border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-2 hover:rotate-0 transition-transform cursor-default">
                <span className="text-3xl font-black text-black">{Number(reviewMeta.averageRating).toFixed(1)}</span>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map(s => (
                    <Star key={s} className={`size-5 stroke-[3px] ${s <= Math.round(reviewMeta.averageRating) ? "text-black fill-black" : "text-black/20"
                      }`} />
                  ))}
                </div>
                <span className="font-bold text-black uppercase tracking-widest text-sm bg-white px-2 py-0.5 border-2 border-black shadow-sm ml-2">{reviewMeta.totalReviews} LƯỢT</span>
              </div>
            )}
          </div>

          {/* Star filter tabs */}
          <div className="flex gap-3 mb-8 flex-wrap">
            {[null, 5, 4, 3, 2, 1].map(star => {
              const count = star === null ? reviewMeta.totalReviews : reviewMeta.stats?.[`count${star}Star`] || 0;
              return (
                <button
                  key={star ?? "all"}
                  onClick={() => { setReviewFilter(star); setReviewPage(0); }}
                  className={`px-5 py-2 rounded-none text-sm lg:text-base font-black uppercase tracking-wider border-4 border-black shadow-[4px_4px_0_0_#000] transition-all flex items-center gap-2 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_0_#000] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none ${reviewFilter === star
                    ? "bg-cyan-400 text-black translate-x-[2px] translate-y-[2px] shadow-[2px_2px_0_0_#000]"
                    : "bg-white text-black hover:bg-zinc-100"
                    }`}
                >
                  {star ? `${star} ★` : "TẤT CẢ"}
                  <span className={`text-xs px-2 py-0.5 rounded-none border-2 border-black font-black ${reviewFilter === star ? "bg-white text-black" : "bg-black text-white"
                    }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Review list */}
          {reviewLoading ? (
            <div className="space-y-4">
              {[0, 1, 2].map(i => (
                <div key={i} className="flex gap-3">
                  <Skeleton className="size-10 rounded-full shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Star className="size-12 mx-auto mb-3 text-slate-200" strokeWidth={1} />
              <p className="font-medium">Chưa có đánh giá nào</p>
              <p className="text-sm mt-1">Hãy là người đánh giá đầu tiên!</p>
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map((r, idx) => (
                <div key={r.id ?? idx} className="flex gap-4 pb-6 border-b-4 border-dashed border-zinc-200 last:border-0 relative group">
                  <div className="size-12 rounded-none bg-yellow-400 flex items-center justify-center text-black font-black text-xl border-4 border-black shrink-0 shadow-[4px_4px_0_0_#000] rotate-3 group-hover:-rotate-3 transition-transform cursor-default">
                    {r.userName?.[0]?.toUpperCase() ?? "U"}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="font-black uppercase tracking-wider text-black">{r.userName ?? "Khách"}</span>
                      <div className="flex bg-black px-2 py-1 shadow-[2px_2px_0_0_#000]">
                        {[1, 2, 3, 4, 5].map(s => (
                          <Star key={s} className={`size-3.5 stroke-[3px] ${s <= r.rating ? "text-cyan-400 fill-cyan-400" : "text-zinc-600 stroke-zinc-600"
                            }`} />
                        ))}
                      </div>
                      {r.variantName && <Badge variant="outline" className="text-xs bg-white text-black font-bold uppercase rounded-none border-2 border-black shadow-sm">{r.variantName}</Badge>}
                    </div>
                    {r.comment && (
                      <p className="text-sm font-bold text-zinc-600 mt-2 leading-relaxed bg-zinc-100 p-3 border-2 border-black inline-block w-full">{r.comment}</p>
                    )}
                    <p className="text-xs font-black uppercase text-zinc-400 mt-2">
                      {r.createdAt ? new Date(r.createdAt).toLocaleDateString("vi-VN") : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  
  );
}

// Utility class to determine if hex text should be black or white
function isLightColor(color) {
  if (!color) return false;
  const hex = color.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  const brightness = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return brightness > 155;
}
