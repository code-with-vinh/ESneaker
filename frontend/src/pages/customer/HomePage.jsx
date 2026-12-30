import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ShoppingBag,
  Sparkles,
  ShoppingCart,
  Loader2,
  Heart,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addItemToCart, fetchCart } from "@/store/cartSlice";
import { getAllProducts } from "@/services/productApi";
import { toggleWishlist, getWishlistIds } from "@/services/wishlistApi";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import graffiti1 from "@/assets/grafitypic/graffiti_bg_1.png";
import graffiti2 from "@/assets/grafitypic/graffiti_bg_2.png";
import graffiti3 from "@/assets/grafitypic/graffiti_bg_3.png";
import HeroBannerThumb from "@/assets/Herobanner_thumb.png";
import { Canvas } from "@react-three/fiber";
import {
  OrbitControls,
  useGLTF,
  Environment,
  ContactShadows,
  Center,
  Float,
} from "@react-three/drei";
import { Suspense } from "react";

function Sneaker3D() {
  const { scene } = useGLTF("/sneakerModel/scene.gltf");
  return (
    <Float speed={0.2} rotationIntensity={0.5} floatIntensity={1}>
      <Center>
        <primitive object={scene} scale={6} />
      </Center>
    </Float>
  );
}

const formatPrice = (n) => {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(n);
};

export default function HomePage() {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useSelector((state) => state.auth) || {};
  const [addingId, setAddingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const { data: productPage, isLoading } = useQuery({
    queryKey: ["featuredProducts"],
    queryFn: () => getAllProducts({ page: 0, limit: 8 }),
  });

  const { data: wishlistIdsData = [] } = useQuery({
    queryKey: ["wishlistIds"],
    queryFn: getWishlistIds,
    enabled: !!isAuthenticated,
  });
  const wishlistIds = isAuthenticated ? wishlistIdsData : [];

  const products = productPage?.content || [];

  const handleAddToCart = async (product) => {
    // We need a variant ID. For testing, we'll pick the first variant if exists.
    const variant = product.variants?.[0];
    if (!variant) {
      toast.error("Sản phẩm này hiện đang hết hàng hoặc không có size.");
      return;
    }

    setAddingId(product.id);
    try {
      await dispatch(
        addItemToCart({
          productVariantId: variant.id,
          quantity: 1,
        }),
      ).unwrap();

      toast.success(`Đã thêm ${product.name} vào giỏ hàng`);
      dispatch(fetchCart()); // Refresh cart count/total
    } catch (error) {
      toast.error("Không thể thêm vào giỏ hàng. Vui lòng thử lại.");
    } finally {
      setAddingId(null);
    }
  };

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
    <div className="flex flex-col gap-12 pb-12 -mt-8">
      {/* ── Hero Section ────────────────────────────────────────── */}
      <section
        className="relative overflow-hidden text-white shadow-xl isolate"
        style={{
          width: "100vw",
          marginLeft: "calc(50% - 50vw)",
          backgroundImage: `url(${HeroBannerThumb})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 -z-10 bg-black/40"></div>
        <div className="mx-auto max-w-7xl flex flex-col lg:flex-row items-center justify-between px-4 sm:px-6 lg:px-8 py-24 sm:py-32 lg:py-40 min-h-[75vh] lg:min-h-[85vh] relative">
          <div className="space-y-8 z-10 lg:w-1/2">
            <h1
              className="text-5xl sm:text-6xl lg:text-7xl xl:text-[5.5rem] tracking-wider leading-tight pb-2"
              style={{
                fontFamily: "'Sedgwick Ave Display', cursive",
                fontWeight: 400,
              }}
            >
              Nâng Tầm <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 leading-normal block pb-2">
                Phong Cách Sneaker Với Nhóm 1 nhá!
              </span>
            </h1>
          </div>
          {/* Unbound canvas space spanning full right side */}
          <div className="relative mt-12 lg:mt-0 h-[450px] sm:h-[550px] lg:h-full lg:absolute lg:top-0 lg:bottom-0 lg:right-[-10vw] lg:w-[65vw] w-[120vw] -ml-[10vw] flex justify-center items-center z-10">
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[600px] aspect-square bg-gradient-to-tr from-cyan-500/20 to-purple-500/20 blur-[100px] rounded-full"></div>
            <div className="absolute inset-0 w-full h-full z-10 cursor-grab active:cursor-grabbing">
              <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 4.5], fov: 40 }}>
                <ambientLight intensity={2} />
                <spotLight
                  position={[10, 10, 10]}
                  angle={0.2}
                  penumbra={1}
                  intensity={2.5}
                />
                <directionalLight position={[-5, 5, 5]} intensity={1.5} />
                <Environment preset="studio" />
                <Suspense fallback={null}>
                  <Sneaker3D />
                  <OrbitControls
                    enableZoom={false}
                    autoRotate
                    autoRotateSpeed={2.5}
                  />
                  <ContactShadows
                    position={[0, -2.5, 0]}
                    opacity={0.8}
                    scale={20}
                    blur={2}
                    far={4}
                    color="#000000"
                  />
                </Suspense>
              </Canvas>
            </div>
          </div>
        </div>
      </section>

      {/* ── Featured Products ─────────────────────────────────── */}
      <section className="space-y-6 relative isolate">
        {/* Graffiti Decorative Backgrounds */}
        <div className="absolute inset-y-[-50px] -z-10 overflow-hidden w-[100vw] ml-[calc(50%-50vw)] pointer-events-none">
          <img
            src={graffiti1}
            alt="Graffiti Art"
            draggable={false}
            className="select-none absolute top-16 lg:top-24 -left-[10%] lg:-left-[0%] w-[350px] lg:w-[700px] -rotate-6 drop-shadow-[0_20px_50px_rgba(0,0,0,0.2)] opacity-100"
          />
          <img
            src={graffiti2}
            alt="Graffiti Spray Can"
            draggable={false}
            className="select-none absolute bottom-10 lg:bottom-[15%] -right-[15%] lg:right-[-5%] w-[300px] lg:w-[500px] rotate-50 drop-shadow-[0_20px_50px_rgba(0,0,0,0.2)] opacity-100"
          />
          <img
            src={graffiti3}
            alt="Graffiti Art Component"
            draggable={false}
            className="select-none absolute bottom-[-20px] lg:bottom-35 -left-[10%] lg:left-[-5%] w-[250px] lg:w-[450px] -rotate-70 drop-shadow-[0_20px_50px_rgba(0,0,0,0.2)] opacity-90"
          />
          {/* Subtle dotted background to enhance the street art vibe */}
          <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-50 mix-blend-multiply"></div>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between relative z-10 gap-4">
          <div className="relative inline-block mb-4 sm:mb-0">
            {/* Spray paint effect behind text */}
            <div className="absolute -inset-2 bg-gradient-to-r from-cyan-400 to-transparent opacity-30 blur-xl"></div>
            <h2 
              className="text-4xl lg:text-5xl font-black tracking-wider text-black bg-white px-5 py-3 border-4 border-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] -rotate-2 inline-block relative z-10"
              style={{ fontFamily: "'Sedgwick Ave Display', cursive" }}
            >
              Sản Phẩm Nổi Bật
            </h2>
            <p className="text-zinc-500 font-extrabold uppercase tracking-widest mt-6 ml-2 text-sm bg-yellow-400 text-black px-2 py-0.5 inline-block rotate-1 border-2 border-black">
              Chất lịm từng nấc bước
            </p>
          </div>
          <Button
            className="hidden sm:flex bg-cyan-400 text-black border-4 border-black font-black uppercase tracking-widest py-6 px-6 hover:bg-cyan-300 shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition-all rounded-none"
            nativeButton={false}
            render={<Link to="/products" />}
          >
            Khám Phá Ngay <ArrowRight className="ml-3 size-5 stroke-[3px]" />
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isLoading
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col border-4 border-black shadow-[6px_6px_0_0_rgba(0,0,0,1)] bg-white p-4 gap-4">
                  <Skeleton className="h-[250px] w-full bg-zinc-200 rounded-none" />
                  <div className="space-y-4 mt-2">
                    <Skeleton className="h-6 w-3/4 bg-zinc-200 rounded-none" />
                    <Skeleton className="h-6 w-1/2 bg-zinc-200 rounded-none" />
                  </div>
                </div>
              ))
            : products?.map((product) => (
                <Card
                  key={product.id}
                  className="group overflow-visible border-4 border-black bg-white shadow-[6px_6px_0_0_rgba(0,0,0,1)] hover:-translate-y-2 hover:-translate-x-2 hover:shadow-[12px_12px_0_0_rgba(0,0,0,1)] rounded-none transition-all duration-300 flex flex-col"
                >
                  <Link
                    to={`/products/${product.slug || product.id}`}
                    className="relative aspect-square overflow-hidden bg-zinc-100 p-4 block border-b-4 border-black group-hover:bg-violet-100 transition-colors"
                  >
                    <img
                      src={product.thumbnail}
                      alt={product.name}
                      draggable={false}
                      className="select-none w-full h-full object-contain mix-blend-multiply drop-shadow-2xl group-hover:scale-110 group-hover:-rotate-3 group-hover:drop-shadow-[0_10px_20px_rgba(0,0,0,0.3)] transition-all duration-500"
                    />
                    <Badge className="absolute top-3 left-3 bg-yellow-400 text-black border-2 border-black rounded-none uppercase font-black tracking-widest text-[10px] w-fit shadow-[2px_2px_0_0_#000] -rotate-3 z-10 hover:bg-yellow-300">
                      {product.categoryName}
                    </Badge>
                    {/* Muted wrapper to prevent Link bubbling when clicking heart */}
                    <div
                      className="absolute top-3 right-3 z-10"
                      onClick={(e) => e.preventDefault()}
                    >
                      <button
                        onClick={(e) => handleToggleWishlist(e, product)}
                        disabled={togglingId === product.id}
                        className={`p-2 rounded-none border-2 border-black transition-all ${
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
                    </div>
                  </Link>
                  <CardContent className="p-5 flex-grow bg-white flex flex-col justify-between">
                    <Link to={`/products/${product.slug || product.id}`}>
                      <CardTitle className="line-clamp-2 h-[3.5rem] uppercase font-black tracking-tight leading-7 hover:text-violet-600 transition-colors text-[17px]">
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
                      Thêm giỏ hàng
                    </Button>
                  </CardFooter>
                </Card>
              ))}
        </div>
        <Button
          variant="outline"
          className="w-full sm:hidden"
          nativeButton={false}
          render={<Link to="/products" />}
        >
          Xem tất cả <ArrowRight className="ml-2 size-4" />
        </Button>
      </section>
    </div>
  );
}
