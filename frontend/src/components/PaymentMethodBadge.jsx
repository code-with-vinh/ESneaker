import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Banknote, CreditCard, Building2, Wallet } from "lucide-react";

const methodConfig = {
  COD: {
    label: "COD",
    icon: Banknote,
    className: "bg-green-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  CREDIT_CARD: {
    label: "THẺ TÍN DỤNG",
    icon: CreditCard,
    className: "bg-blue-400 text-white border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  BANK_TRANSFER: {
    label: "CHUYỂN KHOẢN",
    icon: Building2,
    className: "bg-cyan-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
  E_WALLET: {
    label: "VÍ ĐIỆN TỬ",
    icon: Wallet,
    className: "bg-yellow-400 text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  },
};

export function PaymentMethodBadge({ method, className }) {
  const config = methodConfig[method] || {
    label: method,
    icon: Banknote,
    className: "bg-white text-black border-2 border-black shadow-[2px_2px_0_0_#000]",
  };
  const Icon = config.icon;
  return (
    <div
      className={cn("px-2 py-1 font-black uppercase text-[10px] sm:text-xs tracking-widest gap-1 inline-flex items-center justify-center rotate-1 hover:rotate-0 transition-transform", config.className, className)}
    >
      <Icon className="size-3.5 stroke-[3px]" />
      {config.label}
    </div>
  );
}
