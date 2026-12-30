import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Check, Clock, Truck, Package, XCircle } from "lucide-react";

const statusIcons = {
  PENDING: Clock,
  CONFIRMED: Check,
  SHIPPING: Truck,
  DELIVERED: Package,
  CANCELLED: XCircle,
};

const statusColors = {
  PENDING: "text-amber-500 border-amber-500 bg-amber-500/10",
  CONFIRMED: "text-blue-500 border-blue-500 bg-blue-500/10",
  SHIPPING: "text-violet-500 border-violet-500 bg-violet-500/10",
  DELIVERED: "text-emerald-500 border-emerald-500 bg-emerald-500/10",
  CANCELLED: "text-red-500 border-red-500 bg-red-500/10",
};

const lineColors = {
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-blue-500",
  SHIPPING: "bg-violet-500",
  DELIVERED: "bg-emerald-500",
  CANCELLED: "bg-red-500",
};

function formatDate(iso) {
  const dt = new Date(iso);
  return dt.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ShippingTimeline({ events = [] }) {
  if (!events.length) return null;

  return (
    <div className="relative flex flex-col gap-0">
      {events.map((event, i) => {
        const Icon = statusIcons[event.status] || Package;
        const colorClass = statusColors[event.status] || "";
        const lineColor = lineColors[event.status] || "bg-muted";
        const isLast = i === events.length - 1;

        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.15, duration: 0.4, ease: "easeOut" }}
            className="relative flex gap-4 pb-8 last:pb-0"
          >
            {/* Vertical line */}
            {!isLast && (
              <div
                className={cn(
                  "absolute left-[17px] top-[36px] w-[2px] h-[calc(100%-20px)]",
                  lineColor,
                  "opacity-30",
                )}
              />
            )}

            {/* Icon circle */}
            <div
              className={cn(
                "relative z-10 flex items-center justify-center size-9 rounded-full border-2 shrink-0",
                colorClass,
              )}
            >
              <Icon className="size-4" />
            </div>

            {/* Text */}
            <div className="flex flex-col gap-0.5 pt-1">
              <p className="text-sm font-medium leading-tight">{event.label}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(event.date)}
              </p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
