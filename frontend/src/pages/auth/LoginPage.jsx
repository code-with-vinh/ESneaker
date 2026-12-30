import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useDispatch } from "react-redux";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { loginFailure, loginStart, loginSuccess } from "@/store/authSlice";
import { fetchCart } from "@/store/cartSlice";
import { authService } from "@/services/authService";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Captcha } from "@/components/ui/Captcha";

const loginSchema = z.object({
  email: z.string().email({ message: "Vui lòng nhập email hợp lệ" }),
  password: z.string().min(6, { message: "Mật khẩu phải có ít nhất 6 ký tự" }),
});

export default function LoginPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    if (!isCaptchaValid) {
      setCaptchaError(true);
      return;
    }
    setCaptchaError(false);
    setIsSubmitting(true);
    setApiError("");
    dispatch(loginStart());

    try {
      const response = await authService.login(data);

      const userPayload = {
        id: response.id,
        email: response.email,
        fullName: response.fullName,
        role: response.role,
        avatar: response.avatar,
      };

      dispatch(loginSuccess({ user: userPayload, token: response.token }));
      dispatch(fetchCart());

      if (["ROLE_ADMIN", "ROLE_MANAGER"].includes(response.role)) {
        navigate("/admin/dashboard");
      } else if (response.role === "ROLE_STAFF") {
        navigate("/admin/products");
      } else {
        navigate("/");
      }
    } catch (error) {
      console.error("Login Error", error);
      const errMsg =
        error.response?.data?.message ||
        "Đăng nhập thất bại. Vui lòng kiểm tra lại.";
      setApiError(errMsg);
      dispatch(loginFailure(errMsg));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-none bg-yellow-400 border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-widest text-black shadow-[2px_2px_0_0_#000] -rotate-2">
          <ShieldCheck className="size-4 stroke-[3px]" />
          BẢO MẬT & NHANH GỌN
        </div>
        <div className="space-y-2">
          <h3 className="text-4xl font-black uppercase tracking-widest text-black">
            ĐĂNG NHẬP
          </h3>
          <p className="max-w-md text-sm font-bold uppercase tracking-wide text-zinc-500">
            Tiếp tục mua sắm, theo dõi đơn hàng và đồng bộ danh sách yêu thích của bạn trên eSneaker.
          </p>
        </div>
      </div>

      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        {apiError && (
          <div className="rounded-none border-4 border-black bg-rose-500 px-4 py-3 text-sm font-black uppercase tracking-widest text-white shadow-[4px_4px_0_0_#000] rotate-1">
            {apiError}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="email" className="text-sm font-black uppercase tracking-widest text-black">
            ĐỊA CHỈ EMAIL
          </Label>
          <div className="relative">
            <Mail className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
            <Input
              id="email"
              type="email"
              autoComplete="email"
              {...register("email")}
              className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.email ? "border-rose-500 bg-rose-50" : ""}`}
              placeholder="YOU@EMAIL.COM"
            />
          </div>
          {errors.email && (
            <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.email.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-sm font-black uppercase tracking-widest text-black">
              MẬT KHẨU
            </Label>
            <a
              href="#"
              className="text-xs font-black uppercase tracking-widest text-zinc-500 hover:text-black border-b-2 border-transparent hover:border-black transition-colors"
            >
              QUÊN MẬT KHẨU?
            </a>
          </div>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
              className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.password ? "border-rose-500 bg-rose-50" : ""}`}
              placeholder="NHẬP MẬT KHẨU"
            />
          </div>
          {errors.password && (
            <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.password.message}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border-4 border-black bg-zinc-100 px-4 py-3 shadow-[4px_4px_0_0_#000]">
          <div className="flex items-center">
            <input
              id="remember-me"
              name="remember-me"
              type="checkbox"
              className="size-5 cursor-pointer rounded-none border-4 border-black accent-black shadow-[2px_2px_0_0_#000] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_0_#000] transition-all"
            />
            <label
              htmlFor="remember-me"
              className="ml-3 block cursor-pointer text-sm font-black uppercase tracking-widest text-black select-none"
            >
              GHI NHỚ TÀI KHOẢN
            </label>
          </div>
          <p className="text-xs font-bold uppercase text-zinc-500">DÀNH CHO THIẾT BỊ CÁ NHÂN</p>
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-black uppercase tracking-widest text-black">
            MÃ XÁC THỰC
          </Label>
          <div className="rounded-none border-4 border-black bg-white p-4 shadow-[4px_4px_0_0_#000]">
            <Captcha onVerify={setIsCaptchaValid} />
          </div>
          {captchaError && !isCaptchaValid && (
            <p className="text-xs font-black uppercase tracking-widest text-rose-500">
              VUI LÒNG XÁC THỰC MÃ CAPTCHA CHÍNH XÁC
            </p>
          )}
        </div>

        <div className="space-y-4 pt-4">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-16 w-full rounded-none border-4 border-black bg-cyan-400 text-lg font-black uppercase tracking-widest text-black shadow-[6px_6px_0_0_#000] hover:bg-cyan-300 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all disabled:opacity-50"
          >
            {isSubmitting ? (
              "ĐANG XỬ LÝ..."
            ) : (
              <>
                ĐĂNG NHẬP NGAY
                <ArrowRight className="ml-3 size-5 stroke-[4px]" />
              </>
            )}
          </Button>

          <p className="text-xs font-bold uppercase leading-5 text-zinc-500 text-center">
            BẰNG VIỆC TIẾP TỤC, BẠN ĐỒNG Ý VỚI ĐIỀU KHOẢN SỬ DỤNG VÀ CHÍNH SÁCH BẢO MẬT CỦA ESNEAKER.
          </p>
        </div>
      </form>

      <div className="border-t-4 border-dashed border-black pt-6 text-center text-sm font-black uppercase tracking-widest">
        <span className="text-black">CHƯA CÓ TÀI KHOẢN? </span>
        <Link
          to="/register"
          className="text-rose-500 transition hover:text-black border-b-2 border-transparent hover:border-black ml-1"
        >
          ĐĂNG KÝ MIỄN PHÍ
        </Link>
      </div>
    </div>
  );
}
