import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function OtpScreen({
  otp,
  setOtp,
  onSubmit,
  isSubmitting,
  onBack,
}) {
  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <div className="rounded-none border-4 border-black bg-zinc-100 p-5 shadow-[4px_4px_0_0_#000]">
        <Label htmlFor="otp" className="mb-2 block text-sm font-black uppercase tracking-widest text-black">
          NHẬP MÃ OTP GỒM 6 SỐ
        </Label>
        <p className="mb-4 text-xs font-bold uppercase tracking-wide text-zinc-500">
          KIỂM TRA EMAIL CỦA BẠN VÀ NHẬP MÃ ĐỂ HOÀN TẤT TẠO TÀI KHOẢN.
        </p>
        <Input
          id="otp"
          type="text"
          maxLength={6}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
          className="h-16 rounded-none border-4 border-black bg-white px-5 text-center font-black text-3xl tracking-[0.45em] text-black shadow-[4px_4px_0_0_#000] focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] transition-all"
          placeholder="000000"
        />
      </div>

      <div className="space-y-4 pt-4">
        <Button
          type="submit"
          disabled={isSubmitting || otp.length !== 6}
          className="h-16 w-full rounded-none border-4 border-black bg-yellow-400 text-lg font-black uppercase tracking-widest text-black shadow-[6px_6px_0_0_#000] hover:bg-yellow-300 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all disabled:opacity-50"
        >
          {isSubmitting ? (
            "ĐANG XÁC NHẬN..."
          ) : (
            <>
              HOÀN TẤT ĐĂNG KÝ
              <ArrowRight className="ml-3 size-5 stroke-[4px]" />
            </>
          )}
        </Button>
        <Button
          type="button"
          className="h-16 w-full rounded-none border-4 border-black bg-white text-base font-black uppercase tracking-widest text-black shadow-[6px_6px_0_0_#000] hover:bg-zinc-100 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000] active:translate-x-[6px] active:translate-y-[6px] active:shadow-none transition-all disabled:opacity-50"
          onClick={onBack}
          disabled={isSubmitting}
        >
          <ArrowLeft className="mr-3 size-5 stroke-[4px]" />
          QUAY LẠI CHỈNH THÔNG TIN
        </Button>
      </div>
    </form>
  );
}
