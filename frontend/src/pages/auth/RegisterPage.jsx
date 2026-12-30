import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  ArrowLeft,
  ArrowRight,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { authService } from "@/services/authService";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Captcha } from "@/components/ui/Captcha";
import OtpScreen from "./components/OtpScreen";

const registerSchema = z
  .object({
    fullName: z.string().min(2, { message: "Tên phải có ít nhất 2 ký tự" }),
    email: z.string().email({ message: "Vui lòng nhập email hợp lệ" }),
    phone: z.string()
      .min(1, { message: "Số điện thoại là bắt buộc" })
      .regex(/^\d{10}$/, { message: "Số điện thoại phải gồm đúng 10 chữ số" }),
    password: z.string().min(6, { message: "Mật khẩu phải có ít nhất 6 ký tự" }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

export default function RegisterPage() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [step, setStep] = useState(1);
  const [isCaptchaValid, setIsCaptchaValid] = useState(false);
  const [captchaError, setCaptchaError] = useState(false);
  const [otp, setOtp] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
  });

  const onInitSubmit = async (data) => {
    if (!isCaptchaValid) {
      setCaptchaError(true);
      return;
    }
    setCaptchaError(false);
    setIsSubmitting(true);
    setApiError("");

    try {
      const payload = {
        email: data.email,
        password: data.password,
        fullName: data.fullName,
        phone: data.phone || "",
      };

      await authService.registerInit(payload);
      setRegisteredEmail(data.email);
      setStep(2);
    } catch (error) {
      console.error("Register Init Error", error);
      const errMsg =
        error.response?.data?.message ||
        "Đăng ký thất bại. Email có thể đã tồn tại hoặc bạn đang gửi OTP quá nhanh.";
      setApiError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const onConfirmSubmit = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      setApiError("Vui lòng nhập đủ 6 số OTP");
      return;
    }
    setIsSubmitting(true);
    setApiError("");

    try {
      await authService.registerConfirm({ email: registeredEmail, otp });
      alert("Đăng ký thành công! Đang chuyển hướng đến Đăng nhập...");
      navigate("/login");
    } catch (error) {
      console.error("Register Confirm Error", error);
      const errMsg =
        error.response?.data?.message ||
        "Xác nhận OTP thất bại. Mã có thể đã hết hạn hoặc bị sai.";
      setApiError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 rounded-none bg-yellow-400 border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-widest text-black shadow-[2px_2px_0_0_#000] -rotate-2">
          <ShieldCheck className="size-4 stroke-[3px]" />
          {step === 1 ? "KHỞI TẠO TÀI KHOẢN MỚI" : "BƯỚC XÁC MINH CUỐI CÙNG"}
        </div>
        <div className="space-y-2">
          <h3 className="text-4xl font-black uppercase tracking-widest text-black">
            {step === 1 ? "TẠO TÀI KHOẢN MỚI" : "XÁC NHẬN EMAIL"}
          </h3>
          <p className="max-w-md text-sm font-bold uppercase tracking-wide text-zinc-500">
            {step === 1
              ? "GIA NHẬP ESNEAKER ĐỂ LƯU WISHLIST, THEO DÕI ĐƠN HÀNG VÀ NHẬN CÁC ĐỢT MỞ BÁN MỚI."
              : `MÃ XÁC NHẬN GỒM 6 SỐ ĐÃ ĐƯỢC GỬI TỚI ${registeredEmail}.`}
          </p>
        </div>
      </div>

      {apiError && (
        <div className="rounded-none border-4 border-black bg-rose-500 px-4 py-3 text-sm font-black uppercase tracking-widest text-white shadow-[4px_4px_0_0_#000] rotate-1">
          {apiError}
        </div>
      )}

      {step === 1 ? (
        <form className="space-y-6" onSubmit={handleSubmit(onInitSubmit)}>
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="fullName" className="text-sm font-black uppercase tracking-widest text-black">
                HỌ VÀ TÊN
              </Label>
              <div className="relative">
                <UserRound className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
                <Input
                  id="fullName"
                  type="text"
                  {...register("fullName")}
                  className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.fullName ? "border-rose-500 bg-rose-50" : ""}`}
                  placeholder="NGUYỄN VĂN A"
                />
              </div>
              {errors.fullName && <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.fullName.message}</p>}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="email" className="text-sm font-black uppercase tracking-widest text-black">
                ĐỊA CHỈ EMAIL
              </Label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
                <Input
                  id="email"
                  type="email"
                  {...register("email")}
                  className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.email ? "border-rose-500 bg-rose-50" : ""}`}
                  placeholder="YOU@EMAIL.COM"
                />
              </div>
              {errors.email && <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.email.message}</p>}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="phone" className="text-sm font-black uppercase tracking-widest text-black">
                SỐ ĐIỆN THOẠI
              </Label>
              <div className="relative">
                <Phone className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
                <Input
                  id="phone"
                  type="tel"
                  {...register("phone")}
                  className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.phone ? "border-rose-500 bg-rose-50" : ""}`}
                  placeholder="0912345678"
                />
              </div>
              {errors.phone && <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.phone.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-black uppercase tracking-widest text-black">
                MẬT KHẨU
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
                <Input
                  id="password"
                  type="password"
                  {...register("password")}
                  className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.password ? "border-rose-500 bg-rose-50" : ""}`}
                  placeholder="TỐI THIỂU 6 KÝ TỰ"
                />
              </div>
              {errors.password && <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.password.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-sm font-black uppercase tracking-widest text-black">
                XÁC NHẬN MẬT KHẨU
              </Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-black stroke-[3px]" />
                <Input
                  id="confirmPassword"
                  type="password"
                  {...register("confirmPassword")}
                  className={`h-14 rounded-none border-4 border-black bg-white pl-12 pr-4 text-base font-bold text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all ${errors.confirmPassword ? "border-rose-500 bg-rose-50" : ""}`}
                  placeholder="NHẬP LẠI MẬT KHẨU"
                />
              </div>
              {errors.confirmPassword && <p className="text-xs font-black uppercase tracking-widest text-rose-500">{errors.confirmPassword.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-black uppercase tracking-widest text-black">MÃ XÁC THỰC</Label>
            <div className="rounded-none border-4 border-black bg-white p-4 shadow-[4px_4px_0_0_#000]">
              <Captcha onVerify={setIsCaptchaValid} />
            </div>
            {captchaError && !isCaptchaValid && (
              <p className="text-xs font-black uppercase tracking-widest text-rose-500">VUI LÒNG XÁC THỰC MÃ CAPTCHA CHÍNH XÁC</p>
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
                  TIẾP TỤC
                  <ArrowRight className="ml-3 size-5 stroke-[4px]" />
                </>
              )}
            </Button>
            <p className="text-xs font-bold uppercase leading-5 text-zinc-500 text-center">
              SAU BƯỚC NÀY, HỆ THỐNG SẼ GỬI OTP XÁC NHẬN TỚI EMAIL BẠN ĐÃ ĐĂNG KÝ.
            </p>
          </div>
        </form>
      ) : (
        <OtpScreen
          otp={otp}
          setOtp={setOtp}
          onSubmit={onConfirmSubmit}
          isSubmitting={isSubmitting}
          onBack={() => setStep(1)}
        />
      )}

      <div className="border-t-4 border-dashed border-black pt-6 text-center text-sm font-black uppercase tracking-widest">
        <span className="text-black">ĐÃ CÓ TÀI KHOẢN? </span>
        <Link
          to="/login"
          className="text-cyan-600 transition hover:text-black border-b-2 border-transparent hover:border-black ml-1"
        >
          ĐĂNG NHẬP NGAY
        </Link>
      </div>
    </div>
  );
}
