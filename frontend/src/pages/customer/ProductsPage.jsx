import { useState, useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  ShoppingCart,
  Loader2,
  Heart,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addItemToCart, fetchCart } from "@/store/cartSlice";
import { getAllProducts } from "@/services/productApi";
import { toggleWishlist, getWishlistIds } from "@/services/wishlistApi";
import categoryApi from "@/services/categoryApi";
import brandApi from "@/services/brandApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import graffiti4 from "@/assets/grafitypic/graffiti_bg_4.png";
import graffiti5 from "@/assets/grafitypic/graffiti_bg_5.png";
import graffiti6 from "@/assets/grafitypic/graffiti_bg_6.png";
import graffiti7 from "@/assets/grafitypic/graffiti_bg_7.png";
import graffiti8 from "@/assets/grafitypic/graffiti_bg_8.png";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
  SheetClose,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";

const formatPrice = (n) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(n);
};

export default function ProductsPage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSelector((state) => state.auth) || {};
  const [search, setSearch] = useState("");
  const [addingId, setAddingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  // Filter states
  const [categoryId, setCategoryId] = useState("all");
  const [brandId, setBrandId] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  // Pagination state
  const [page, setPage] = useState(0);
  const limit = 8;

  // Temporary filter states for the drawer
  const [tempCategoryId, setTempCategoryId] = useState("all");
  const [tempBrandId, setTempBrandId] = useState("all");
  const [tempMinPrice, setTempMinPrice] = useState("");
  const [tempMaxPrice, setTempMaxPrice] = useState("");

  // Fetch products with filters and pagination
  const {
    data: productPage,
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: [
      "products",
      search,
      categoryId,
      brandId,
      minPrice,
      maxPrice,
      page,
    ],
    queryFn: () =>
      getAllProducts({
        keyword: search,
        categoryId: categoryId === "all" ? null : categoryId,
        brandId: brandId === "all" ? null : brandId,
        minPrice: minPrice || null,
        maxPrice: maxPrice || null,
        page: page,
        limit: limit,
      }),
    placeholderData: keepPreviousData,
  });

  // Fetch categories and brands for filter options
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: categoryApi.getAllCategories,
  });

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: brandApi.getAllBrands,
  });

  const { data: wishlistIdsData = [] } = useQuery({
    queryKey: ["wishlistIds"],
    queryFn: getWishlistIds,
    enabled: !!isAuthenticated,
  });
  const wishlistIds = isAuthenticated ? wishlistIdsData : [];

  const products = productPage?.content || [];

  const handleApplyFilters = () => {
    setCategoryId(tempCategoryId);
    setBrandId(tempBrandId);
    setMinPrice(tempMinPrice);
    setMaxPrice(tempMaxPrice);
    setPage(0); // Reset to first page when filters change
  };

  const handleResetFilters = () => {
    setTempCategoryId("all");
    setTempBrandId("all");
    setTempMinPrice("");
    setTempMaxPrice("");
    setCategoryId("all");
    setBrandId("all");
    setMinPrice("");
    setMaxPrice("");
    setPage(0); // Reset to first page
  };

  const handleAddToCart = async (product) => {
    const variant = product.variants?.[0];
    if (!variant) {
      toast.error("Sản phẩm hiện đang hết hàng.");
      return;
    }
    setAddingId(product.id);
    try {
      await dispatch(
        addItemToCart({ productVariantId: variant.id, quantity: 1 }),
      ).unwrap();
      toast.success(`Đã thêm ${product.name} vào giỏ hàng`);
      dispatch(fetchCart());
    } catch {
      toast.error("Lỗi khi thêm vào giỏ hàng.");
    } finally {
      setAddingId(null);
    }
  };

  const renderFilterContent = (isMobile = false) => (
    <div className="space-y-6 py-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
            Danh mục
          </h3>
          {tempCategoryId !== "all" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0 text-xs text-primary hover:bg-transparent"
              onClick={() => setTempCategoryId("all")}
            >
              Xóa
            </Button>
          )}
        </div>
        <ScrollArea className={`${isMobile ? "h-[200px]" : "h-[250px]"} pr-4`}>
          <div className="space-y-3">
            <div
              className={`flex items-center space-x-2 rounded-md p-2 transition-colors cursor-pointer hover:bg-muted/50 ${tempCategoryId === "all" ? "bg-muted font-medium" : ""}`}
              onClick={() => setTempCategoryId("all")}
            >
              <Checkbox
                id="cat-all"
                checked={tempCategoryId === "all"}
                onCheckedChange={() => setTempCategoryId("all")}
              />
              <Label htmlFor="cat-all" className="flex-1 cursor-pointer">
                Tất cả danh mục
              </Label>
            </div>
            {categories.map((cat) => (
              <div
                key={cat.id}
                className={`flex items-center space-x-2 rounded-md p-2 transition-colors cursor-pointer hover:bg-muted/50 ${tempCategoryId.toString() === cat.id.toString() ? "bg-muted font-medium text-primary" : ""}`}
                onClick={() => setTempCategoryId(cat.id.toString())}
              >
                <Checkbox
                  id={`cat-${cat.id}`}
                  checked={tempCategoryId.toString() === cat.id.toString()}
                  onCheckedChange={() => setTempCategoryId(cat.id.toString())}
                />
                <Label
                  htmlFor={`cat-${cat.id}`}
                  className="flex-1 cursor-pointer"
                >
                  {cat.name}
                </Label>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <Separator />

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
            Thương hiệu
          </h3>
          {tempBrandId !== "all" && (
            <Button
              variant="ghost"
              size="sm"
              className="h-auto p-0 text-xs text-primary hover:bg-transparent"
              onClick={() => setTempBrandId("all")}
            >
              Xóa
            </Button>
          )}
        </div>
        <ScrollArea className={`${isMobile ? "h-[200px]" : "h-[250px]"} pr-4`}>
          <div className="space-y-3">
            <div
              className={`flex items-center space-x-2 rounded-md p-2 transition-colors cursor-pointer hover:bg-muted/50 ${tempBrandId === "all" ? "bg-muted font-medium" : ""}`}
              onClick={() => setTempBrandId("all")}
            >
              <Checkbox
                id="brand-all"
                checked={tempBrandId === "all"}
                onCheckedChange={() => setTempBrandId("all")}
              />
              <Label htmlFor="brand-all" className="flex-1 cursor-pointer">
                Tất cả thương hiệu
              </Label>
            </div>
            {brands.map((brand) => (
              <div
                key={brand.id}
                className={`flex items-center space-x-2 rounded-md p-2 transition-colors cursor-pointer hover:bg-muted/50 ${tempBrandId.toString() === brand.id.toString() ? "bg-muted font-medium text-primary" : ""}`}
                onClick={() => setTempBrandId(brand.id.toString())}
              >
                <Checkbox
                  id={`brand-${brand.id}`}
                  checked={tempBrandId.toString() === brand.id.toString()}
                  onCheckedChange={() => setTempBrandId(brand.id.toString())}
                />
                <Label
                  htmlFor={`brand-${brand.id}`}
                  className="flex-1 cursor-pointer"
                >
                  {brand.name}
                </Label>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      <Separator />

      <div className="space-y-4">
        <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">
          Khoảng giá (VND)
        </h3>
        <div className="flex items-center gap-2 px-1">
          <div className="relative flex-1">
            <Input
              type="number"
              placeholder="Từ"
              className="h-9 text-sm"
              value={tempMinPrice}
              onChange={(e) => setTempMinPrice(e.target.value)}
            />
          </div>
          <span className="text-muted-foreground">-</span>
          <div className="relative flex-1">
            <Input
              type="number"
              placeholder="Đến"
              className="h-9 text-sm"
              value={tempMaxPrice}
              onChange={(e) => setTempMaxPrice(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="pt-4 flex flex-col gap-2">
        <Button onClick={handleApplyFilters} className="w-full">
          {isMobile ? "Áp dụng bộ lọc" : "Lọc sản phẩm"}
        </Button>
        <Button
          variant="outline"
          onClick={handleResetFilters}
          className="w-full"
        >
          <X className="mr-2 h-4 w-4" />
          Đặt lại
        </Button>
      </div>
    </div>
  );

  const handleToggleWishlist = async (e, product) => {
    e.preventDefault(); // prevent Link navigation
    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập để lưu yêu thích");
      return;
    }
    setTogglingId(product.id);

    const isCurrentlyWishlisted = wishlistIds.includes(product.id);

    // Optimistic update
    queryClient.setQueryData(["wishlistIds"], (old) => {
      if (!old) return [product.id];
      return old.includes(product.id)
        ? old.filter((id) => id !== product.id)
        : [...old, product.id];
    });

    try {
      const response = await toggleWishlist(product.id);
      let isAdded;
      if (
        typeof response === "object" &&
        response !== null &&
        "added" in response
      ) {
        isAdded = response.added;
      } else {
        isAdded = !isCurrentlyWishlisted;
      }
      toast.success(
        isAdded ? "Đã thêm vào yêu thích ❤️" : "Đã xóa khỏi yêu thích",
      );
      queryClient.invalidateQueries(["wishlistIds"]);
    } catch {
      toast.error("Không thể cập nhật yêu thích");
      queryClient.invalidateQueries(["wishlistIds"]); // Revert on error
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-12 relative isolate">
      {/* Graffiti Decorative Backgrounds */}
      <div className="absolute inset-x-0 -top-10 bottom-0 -z-10 overflow-hidden w-[100vw] ml-[calc(50%-50vw)] pointer-events-none">
        <img
          src={graffiti4}
          alt="Graffiti Art 4"
          draggable={false}
          className="select-none absolute top-[2%] -right-[5%] lg:right-[5%] w-[300px] lg:w-[450px] -rotate-6 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti5}
          alt="Graffiti Art 5"
          draggable={false}
          className="select-none absolute top-[20%] -left-[10%] lg:-left-[7%] w-[250px] lg:w-[400px] rotate-270 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti6}
          alt="Graffiti Art 6"
          draggable={false}
          className="select-none absolute top-[45%] -right-[15%] lg:right-[-2%] w-[350px] lg:w-[500px] -rotate-12 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti7}
          alt="Graffiti Art 7"
          draggable={false}
          className="select-none absolute top-[70%] -left-[5%] lg:left-[-6%] w-[300px] lg:w-[450px] rotate-6 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        <img
          src={graffiti8}
          alt="Graffiti Art 8"
          draggable={false}
          className="select-none absolute bottom-[-2%] right-[5%] lg:right-[0%] w-[250px] lg:w-[400px] rotate-2 drop-shadow-[0_20px_50px_rgba(0,0,0,0.15)]"
        />
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
      </div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
        <div className="relative inline-block mt-4 md:mt-0">
          <div className="absolute -inset-2 bg-gradient-to-r from-violet-500 to-transparent opacity-30 blur-xl"></div>
          <h1
            className="text-4xl lg:text-5xl font-black tracking-wider text-black bg-white px-5 py-3 border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-2 inline-block relative z-10"
            style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}
          >
            Tất Cả Sản Phẩm
          </h1>
          <p className="text-zinc-500 font-extrabold uppercase tracking-widest mt-6 ml-2 text-sm bg-yellow-400 text-black px-2 py-0.5 inline-block rotate-1 border-2 border-black">
            Tìm kiếm phong cách của bạn
          </p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-80 h-14 focus-within:translate-x-[2px] focus-within:translate-y-[2px] focus-within:shadow-none shadow-[4px_4px_0_0_#000] focus-within:bg-black transition-all border-4 border-black bg-white rounded-none group z-20">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 min-w-5 h-5 w-5 stroke-[3px] stroke-black text-black group-focus-within:stroke-white group-focus-within:text-white transition-colors pointer-events-none z-10" />
            <Input
              placeholder="Tìm kiếm giày..."
              className="pl-12 h-full w-full bg-transparent border-none rounded-none shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 text-black group-focus-within:text-white font-extrabold uppercase placeholder:text-zinc-500 placeholder:normal-case transition-colors"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0); // Reset to first page on search
              }}
            />
          </div>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="relative lg:hidden h-11 w-11"
              >
                <SlidersHorizontal className="h-5 w-5" />
                {(categoryId !== "all" ||
                  brandId !== "all" ||
                  minPrice ||
                  maxPrice) && (
                  <span className="absolute -top-1 -right-1 flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] sm:w-[400px]">
              <SheetHeader className="border-b pb-4">
                <SheetTitle className="text-xl">Bộ lọc sản phẩm</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-[calc(100vh-180px)] mt-4">
                {renderFilterContent(true)}
              </ScrollArea>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 relative">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0">
          <div className="sticky top-24 border-4 border-black rounded-none p-6 bg-white shadow-[6px_6px_0_0_rgba(0,0,0,1)]">
            <div className="flex items-center gap-2 mb-6 pb-4 border-b-4 border-black">
              <SlidersHorizontal className="h-6 w-6 text-black" />
              <h2 className="text-xl font-black uppercase tracking-widest text-black">
                Bộ lọc
              </h2>
            </div>
            {renderFilterContent()}
          </div>
        </aside>

        <div className="flex-1 space-y-8">
          {/* Active Filters Display */}
          {(categoryId !== "all" ||
            brandId !== "all" ||
            minPrice ||
            maxPrice) && (
            <div className="flex flex-wrap gap-2 items-center bg-muted/30 p-3 rounded-xl border border-dashed">
              <span className="text-sm font-semibold text-muted-foreground mr-1">
                Bộ lọc đang bật:
              </span>
              {categoryId !== "all" && (
                <Badge
                  variant="secondary"
                  className="gap-1 pr-1 bg-white border shadow-sm py-1.5 px-3"
                >
                  {categories.find((c) => c.id.toString() === categoryId)?.name}
                  <X
                    className="h-3.5 w-3.5 cursor-pointer hover:text-destructive transition-colors ml-1"
                    onClick={() => setCategoryId("all")}
                  />
                </Badge>
              )}
              {brandId !== "all" && (
                <Badge
                  variant="secondary"
                  className="gap-1 pr-1 bg-white border shadow-sm py-1.5 px-3"
                >
                  {brands.find((b) => b.id.toString() === brandId)?.name}
                  <X
                    className="h-3.5 w-3.5 cursor-pointer hover:text-destructive transition-colors ml-1"
                    onClick={() => setBrandId("all")}
                  />
                </Badge>
              )}
              {(minPrice || maxPrice) && (
                <Badge
                  variant="secondary"
                  className="gap-1 pr-1 bg-white border shadow-sm py-1.5 px-3"
                >
                  {minPrice ? formatPrice(minPrice) : "0₫"} -{" "}
                  {maxPrice ? formatPrice(maxPrice) : "∞"}
                  <X
                    className="h-3.5 w-3.5 cursor-pointer hover:text-destructive transition-colors ml-1"
                    onClick={() => {
                      setMinPrice("");
                      setMaxPrice("");
                    }}
                  />
                </Badge>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="h-8 text-xs font-semibold hover:text-destructive ml-auto"
                onClick={handleResetFilters}
              >
                Xóa tất cả
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
            {isLoading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex flex-col border-4 border-black shadow-[6px_6px_0_0_rgba(0,0,0,1)] bg-white p-4 gap-4"
                  >
                    <Skeleton className="h-[250px] w-full bg-zinc-200 rounded-none" />
                    <div className="space-y-4 mt-2">
                      <Skeleton className="h-6 w-3/4 bg-zinc-200 rounded-none" />
                      <Skeleton className="h-6 w-1/2 bg-zinc-200 rounded-none" />
                    </div>
                  </div>
                ))
              : products.map((product) => (
                  <Card
                    key={product.id}
                    className="group overflow-visible border-4 border-black bg-white shadow-[6px_6px_0_0_rgba(0,0,0,1)] hover:-translate-y-2 hover:-translate-x-2 hover:shadow-[12px_12px_0_0_rgba(0,0,0,1)] rounded-none transition-all duration-300 flex flex-col"
                  >
                    <Link
                      to={`/products/${product.slug || product.id}`}
                      className="flex-grow flex flex-col relative aspect-square overflow-hidden bg-zinc-100 p-4 block border-b-4 border-black group-hover:bg-violet-100 transition-colors"
                    >
                      <img
                        src={
                          product.thumbnail ||
                          product.images?.[0] ||
                          "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80"
                        }
                        alt={product.name}
                        draggable={false}
                        className="select-none w-full h-full object-contain mix-blend-multiply drop-shadow-2xl group-hover:scale-110 group-hover:-rotate-3 group-hover:drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)] transition-all duration-500"
                      />
                      <Badge className="absolute top-3 left-3 bg-yellow-400 text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] w-fit shadow-[2px_2px_0_0_#000] -rotate-3 z-10 hover:bg-yellow-300">
                        {product.brandName || "Premium"}
                      </Badge>
                      {/* Wishlist heart button */}
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          handleToggleWishlist(e, product);
                        }}
                        disabled={togglingId === product.id}
                        className={`absolute top-3 right-3 p-2 rounded-none border-2 border-black transition-all z-20 ${
                          wishlistIds.includes(product.id)
                            ? "bg-rose-500 text-white shadow-[#000_2px_2px_0_0]"
                            : "bg-white text-black shadow-[#000_2px_2px_0_0] hover:bg-rose-100 hover:text-rose-500"
                        } disabled:opacity-50 active:translate-y-[2px] active:translate-x-[2px] active:shadow-none hover:rotate-12`}
                        title="Thêm vào yêu thích"
                      >
                        {togglingId === product.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Heart
                            className={`size-4 transition-all ${wishlistIds.includes(product.id) ? "fill-white" : ""}`}
                          />
                        )}
                      </button>
                    </Link>

                    <CardContent className="p-5 flex-grow bg-white flex flex-col justify-between">
                      <Link to={`/products/${product.slug || product.id}`}>
                        <div className="flex gap-2">
                          <Badge
                            variant="outline"
                            className="mb-2 border-black rounded-none uppercase font-bold text-[10px]"
                          >
                            {product.categoryName}
                          </Badge>
                        </div>
                        <CardTitle className="line-clamp-2 h-[3.5rem] uppercase font-black tracking-tight leading-7 hover:text-violet-600 transition-colors text-[17px] mt-2">
                          {product.name}
                        </CardTitle>
                      </Link>
                      <CardDescription className="font-black text-black mt-4 text-xl flex flex-col items-start justify-start gap-2">
                        {product.promotionalPrice && product.promotionalPrice < product.price ? (
                          <>
                            <span className="line-through text-zinc-500 text-sm font-bold decoration-2 decoration-rose-500">
                              {formatPrice(product.price)}
                            </span>
                            <span className="bg-black text-white px-3 py-1 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400">
                              {formatPrice(product.promotionalPrice)}
                            </span>
                          </>
                        ) : (
                          <span className="bg-black text-white px-3 py-1 inline-block -skew-x-12 border-b-4 border-r-4 border-cyan-400 mt-[1.35rem]">
                            {formatPrice(product.price)}
                          </span>
                        )}
                      </CardDescription>
                    </CardContent>
                    <CardFooter className="p-0 border-t-4 border-black">
                      <Button
                        className="w-full bg-cyan-400 text-black font-black uppercase tracking-widest py-6 hover:bg-cyan-300 rounded-none transition-all h-auto"
                        onClick={() => handleAddToCart(product)}
                        disabled={addingId === product.id}
                      >
                        {addingId === product.id ? (
                          <Loader2 className="mr-3 h-5 w-5 animate-spin" />
                        ) : (
                          <ShoppingCart className="mr-3 h-5 w-5 stroke-[3px]" />
                        )}
                        Thêm Giỏ Hàng
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
          </div>

          {!isLoading && products.length === 0 && (
            <div className="text-center py-24 bg-white rounded-none border-4 border-black shadow-[6px_6px_0_0_#000]">
              <p className="text-3xl font-black uppercase tracking-widest text-black">
                Ồ! Trống rỗng.
              </p>
              <p className="text-zinc-500 font-bold mt-2 uppercase tracking-wide">
                Không thể tìm thấy sản phẩm nào phù hợp.
              </p>
              <Button
                className="mt-6 font-sans bg-yellow-400 text-black border-4 border-black font-black uppercase tracking-widest hover:bg-yellow-300 shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all rounded-none px-8 py-6 h-auto"
                onClick={handleResetFilters}
              >
                Xóa Bộ Lọc Giùm!
              </Button>
            </div>
          )}

          {/* Pagination Controls Styled */}
          {!isLoading && productPage?.totalPages > 1 && (
            <div className="flex flex-col xl:flex-row items-center justify-between gap-6 mt-16 pt-8 border-t-8 border-black border-dashed">
              <div className="font-black uppercase tracking-widest text-black/60 bg-yellow-400 text-black px-4 py-2 border-4 border-black shadow-[4px_4px_0_0_#000] order-2 xl:order-1 text-xs md:text-sm">
                ĐANG XEM{" "}
                <span className="text-white bg-black px-2 py-0.5 border-2 border-black inline-block -rotate-2 ml-1 mr-1">
                  {products.length}
                </span>{" "}
                TRÊN TỔNG SỐ{" "}
                <span className="text-white bg-black px-2 py-0.5 border-2 border-black inline-block rotate-2 ml-1 mr-1">
                  {productPage.totalElements}
                </span>{" "}
                ĐÔI YÊU CẦU
              </div>

              <div className="flex items-center gap-2 md:gap-3 order-1 xl:order-2 font-sans">
                <button
                  className="size-10 md:size-14 border-4 border-black flex items-center justify-center transition-all bg-white text-black font-black disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:-translate-y-0 hover:bg-cyan-400 hover:-translate-y-1 shadow-[4px_4px_0_0_#000]"
                  onClick={() => {
                    setPage(0);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page === 0 || isFetching}
                >
                  <ChevronsLeft className="size-5 md:size-6 stroke-[4px]" />
                </button>
                <button
                  className="size-10 md:size-14 border-4 border-black flex items-center justify-center transition-all bg-white text-black font-black disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:-translate-y-0 hover:bg-cyan-400 hover:-translate-y-1 shadow-[4px_4px_0_0_#000]"
                  onClick={() => {
                    setPage((prev) => Math.max(0, prev - 1));
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page === 0 || isFetching}
                >
                  <ChevronLeft className="size-5 md:size-6 stroke-[4px]" />
                </button>

                <div className="px-4 md:px-6 h-10 md:h-14 flex items-center border-4 border-black bg-cyan-400 text-black font-black text-lg md:text-xl uppercase tracking-widest shadow-[4px_4px_0_0_#000]">
                  <span className="text-white bg-black px-2 md:px-3 py-1 mr-2">
                    {page + 1}
                  </span>{" "}
                  / <span className="ml-2">{productPage.totalPages}</span>
                </div>

                <button
                  className="size-10 md:size-14 border-4 border-black flex items-center justify-center transition-all bg-white text-black font-black disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:-translate-y-0 hover:bg-cyan-400 hover:-translate-y-1 shadow-[4px_4px_0_0_#000]"
                  onClick={() => {
                    setPage((prev) =>
                      Math.min(productPage.totalPages - 1, prev + 1),
                    );
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page >= productPage.totalPages - 1 || isFetching}
                >
                  <ChevronRight className="size-5 md:size-6 stroke-[4px]" />
                </button>
                <button
                  className="size-10 md:size-14 border-4 border-black flex items-center justify-center transition-all bg-white text-black font-black disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:-translate-y-0 hover:bg-cyan-400 hover:-translate-y-1 shadow-[4px_4px_0_0_#000]"
                  onClick={() => {
                    setPage(productPage.totalPages - 1);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  disabled={page >= productPage.totalPages - 1 || isFetching}
                >
                  <ChevronsRight className="size-5 md:size-6 stroke-[4px]" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
