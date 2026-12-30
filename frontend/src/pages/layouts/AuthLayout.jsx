import { Link, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, Footprints, ShieldCheck, Sparkles } from "lucide-react";

import graffiti4 from "@/assets/grafitypic/graffiti_bg_4.png";
import graffiti8 from "@/assets/grafitypic/graffiti_bg_8.png";

export default function AuthLayout() {
  const location = useLocation();
  const isRegisterPage = location.pathname === "/register";

  return (
    <div className="relative min-h-screen overflow-hidden bg-zinc-50 text-black">
      {/* Decorative Backgrounds */}
      <div className="absolute inset-x-0 -top-10 bottom-0 z-0 overflow-hidden w-full pointer-events-none">
        <img src={graffiti4} alt="" className="select-none absolute top-[5%] -left-[5%] lg:-left-[2%] w-[300px] lg:w-[450px] rotate-12 mix-blend-multiply" />
        <img src={graffiti8} alt="" className="select-none absolute bottom-[10%] -right-[5%] lg:right-[0%] w-[350px] lg:w-[500px] -rotate-12 mix-blend-multiply" />
        {/* Dotted texture overlay */}
        <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply"></div>
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl items-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-[1.02fr_0.98fr]">
          <section className="hidden rounded-none border-4 border-black bg-cyan-400 p-8 shadow-[8px_8px_0_0_#000] lg:flex lg:min-h-[720px] lg:flex-col lg:justify-between -rotate-1">
            <div className="space-y-8 relative">
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-none border-4 border-black bg-white px-4 py-3 text-sm font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all hover:-translate-y-1 hover:-translate-x-1 hover:shadow-[6px_6px_0_0_#000] active:translate-x-1 active:translate-y-1 active:shadow-none rotate-2"
              >
                <ArrowLeft className="size-5 stroke-[4px]" />
                QUAY LẠI CỬA HÀNG
              </Link>

              <div className="space-y-6 mt-8">
                <span className="inline-flex items-center gap-2 rounded-none border-2 border-black bg-yellow-400 px-3 py-1 text-sm font-black uppercase tracking-widest text-black shadow-[2px_2px_0_0_#000] -rotate-3 w-fit">
                  <Sparkles className="size-5 stroke-[3px]" />
                  {isRegisterPage ? "GIA NHẬP CỘNG ĐỒNG ESNEAKER" : "CHÀO MỪNG QUAY TRỞ LẠI"}
                </span>
                <div className="space-y-4">
                  <h1 className="max-w-xl text-5xl font-black uppercase tracking-widest text-black leading-tight bg-white inline-block px-2 border-4 border-black shadow-[4px_4px_0_0_#000] rotate-1">
                    {isRegisterPage
                      ? "TẠO TÀI KHOẢN SĂN GIÀY HIẾM."
                      : "ĐĂNG NHẬP TIẾP TỤC HÀNH TRÌNH."}
                  </h1>
                  <p className="max-w-lg text-base font-bold uppercase tracking-wide text-black bg-white/80 p-4 border-4 border-black -rotate-1 shadow-[2px_2px_0_0_#000]">
                    ESNEAKER MANG TRẢI NGHIỆM MUA SẮM GỌN GÀNG, HIỆN ĐẠI VÀ ĐÁNG TIN CẬY, TỪ KHÁM PHÁ SẢN PHẨM ĐẾN TẬN TAY NGƯỜI NHẬN.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 mt-12 relative z-10">
              <div className="rounded-none border-4 border-black bg-white p-5 shadow-[4px_4px_0_0_#000] rotate-2 hover:-rotate-1 transition-transform">
                <ShieldCheck className="mb-4 size-10 text-rose-500 stroke-[3px]" />
                <p className="text-sm font-black uppercase tracking-widest text-black">BẢO MẬT</p>
                <p className="mt-2 text-xs font-bold uppercase leading-6 text-zinc-600">
                  ĐĂNG NHẬP AN TOÀN, XÁC THỰC EMAIL.
                </p>
              </div>
              <div className="rounded-none border-4 border-black bg-white p-5 shadow-[4px_4px_0_0_#000] -rotate-2 hover:rotate-1 transition-transform">
                <Footprints className="mb-4 size-10 text-yellow-500 stroke-[3px]" />
                <p className="text-sm font-black uppercase tracking-widest text-black">ĐỒNG NHẤT</p>
                <p className="mt-2 text-xs font-bold uppercase leading-6 text-zinc-600">
                  BÁM SÁT NGÔN NGỮ THIẾT KẾ ĐỘC ĐÁO.
                </p>
              </div>
              <div className="rounded-none border-4 border-black bg-white p-5 shadow-[4px_4px_0_0_#000] rotate-1 hover:-rotate-2 transition-transform">
                <Sparkles className="mb-4 size-10 text-cyan-500 stroke-[3px]" />
                <p className="text-sm font-black uppercase tracking-widest text-black">MƯỢT MÀ</p>
                <p className="mt-2 text-xs font-bold uppercase leading-6 text-zinc-600">
                  FORM RÕ RÀNG, DỄ DÀNG THAO TÁC.
                </p>
              </div>
            </div>
          </section>

          <div className="flex items-center justify-center">
            <div className="w-full max-w-xl rounded-none border-4 border-black bg-white p-5 text-black shadow-[8px_8px_0_0_#000] sm:p-8 rotate-1">
              <div className="mb-6 flex items-center justify-between lg:hidden">
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black hover:text-cyan-600 transition-colors border-b-4 border-transparent hover:border-black"
                >
                  <ArrowLeft className="size-5 stroke-[4px]" />
                  CỬA HÀNG
                </Link>
                <span className="rounded-none border-2 border-black bg-yellow-400 px-3 py-1 text-xs font-black uppercase tracking-[0.2em] text-black shadow-[2px_2px_0_0_#000] -rotate-2">
                  ESNEAKER
                </span>
              </div>

              <div className="mb-8 hidden items-center justify-between lg:flex">
                <div>
                  <p className="text-sm font-black uppercase tracking-[0.3em] text-zinc-400">
                    AUTHENTICATION
                  </p>
                  <h2 className="mt-2 text-3xl font-black uppercase tracking-widest text-black">
                    {isRegisterPage ? "TẠO TÀI KHOẢN" : "ĐĂNG NHẬP"}
                  </h2>
                </div>
                <span className="rounded-none border-2 border-black bg-yellow-400 px-4 py-2 text-xs font-black uppercase tracking-[0.2em] text-black shadow-[2px_2px_0_0_#000] rotate-2">
                  ESNEAKER
                </span>
              </div>

              <div className="-rotate-1">
                <Outlet />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
