import { useEffect } from "react";
import { toast } from "sonner";
import { onOrderStatusChange, connect, disconnect } from "@/services/websocket";

const statusLabels = {
  PENDING: "Chờ xử lý",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao hàng",
  DELIVERED: "Đã giao thành công",
  CANCELLED: "Đã hủy",
};

const statusEmoji = {
  PENDING: "🕐",
  CONFIRMED: "✅",
  SHIPPING: "🚚",
  DELIVERED: "🎉",
  CANCELLED: "❌",
};

/**
 * Hook that connects to the WebSocket and shows sonner toasts
 * when order statuses change in real-time.
 */
export function useOrderNotifications() {
  useEffect(() => {
    connect();

    const unsubscribe = onOrderStatusChange((event) => {
      const isPaymentSuccess = event.type === "PAYMENT_SUCCESS";
      const isStatusUpdate = event.type === "ORDER_STATUS_UPDATE";
      const status = event.newStatus;

      if (!isPaymentSuccess && !isStatusUpdate) return;

      const emoji = statusEmoji[status] || (isPaymentSuccess ? "✅" : "📦");
      const label = statusLabels[status] || (isPaymentSuccess ? "Đã xác nhận" : status);
      
      let description = "";
      if (isPaymentSuccess) {
        description = "Thanh toán thành công qua MBBank";
      } else {
        description = `Trạng thái mới: ${label}`;
      }

      toast(`${emoji} Đơn hàng ${event.orderId}`, {
        description: description,
        duration: 5000,
      });
    });

    return () => {
      unsubscribe();
      disconnect();
    };
  }, []);
}
