import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusConfig = {
  PENDING: {
    label: "CHỜ XỬ LÝ",
    className: "bg-yellow-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  CONFIRMED: {
    label: "ĐÃ XÁC NHẬN",
    className: "bg-cyan-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  SHIPPING: {
    label: "ĐANG GIAO",
    className: "bg-purple-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  DELIVERED: {
    label: "ĐÃ GIAO",
    className: "bg-green-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  CANCELLED: {
    label: "ĐÃ HỦY",
    className: "bg-rose-500 text-white border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
};

export function OrderStatusBadge({ status, className }) {
  const config = statusConfig[status] || { label: status, className: "bg-white text-black border-2 border-black shadow-[2px_2px_0_0_#000]" };
  return (
    <div
      className={cn("px-2 py-1 font-black uppercase text-[10px] sm:text-xs tracking-widest inline-flex items-center justify-center -rotate-1 hover:rotate-0 transition-transform", config.className, className)}
    >
      {config.label}
    </div>
  );
}
