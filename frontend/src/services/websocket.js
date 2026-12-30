import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

// ============================================================
// WebSocket Service – Real-time order status updates via STOMP
// ============================================================

let listeners = [];
let stompClient = null;

/**
 * Subscribe to order status change events.
 * Returns an unsubscribe function.
 */
export function onOrderStatusChange(callback) {
  listeners.push(callback);
  return () => {
    listeners = listeners.filter((cb) => cb !== callback);
  };
}

/** Broadcast an event to all internal listeners */
export function broadcastInternal(event) {
  listeners.forEach((cb) => cb(event));
}

/** 
 * Legacy export for compatibility with orderSlice.js 
 * Alias for broadcastInternal
 */
export const broadcastOrderStatusChange = broadcastInternal;

/**
 * Connect to the WebSocket stream via STOMP/SockJS.
 */
export function connect() {
  if (stompClient && stompClient.connected) return;

  const wsUrl = import.meta.env.VITE_WS_URL || "http://localhost:8080/ws";
  const topic = import.meta.env.VITE_WS_TOPIC || "/topic/orders";
  
  console.log(`[WS] Connecting to ${wsUrl}...`);
  
  stompClient = new Client({
    webSocketFactory: () => new SockJS(wsUrl),
    debug: (str) => {
      console.log("[STOMP Debug] " + str);
    },
    reconnectDelay: 5000,
    heartbeatIncoming: 4000,
    heartbeatOutgoing: 4000,
  });

  stompClient.onConnect = (frame) => {
    console.log("[WS] Connected to STOMP Broker");
    
    // Subscribe to order topics
    stompClient.subscribe(topic, (message) => {
      try {
        const data = JSON.parse(message.body);
        console.log("[WS] Received message:", data);

        if (data.type === "PAYMENT_SUCCESS") {
          broadcastInternal({
            type: "PAYMENT_SUCCESS",
            orderId: data.orderCode || data.orderId,
            newStatus: data.newStatus || "CONFIRMED",
          });
        } else if (data.type === "NEW_ORDER") {
          broadcastInternal({
            type: "NEW_ORDER",
            orderId: data.orderCode || data.orderId,
            newStatus: "PENDING",
          });
        } else if (data.type === "ORDER_STATUS_UPDATE") {
          broadcastInternal({
            type: "STATUS_UPDATE",
            orderId: data.orderCode || data.orderId,
            newStatus: data.newStatus
          });
        } else if (data.newStatus === "CONFIRMED" && (data.orderCode || data.orderId)) {
          broadcastInternal({
            type: "PAYMENT_SUCCESS",
            orderId: data.orderCode || data.orderId,
            newStatus: data.newStatus,
          });
        }
      } catch (err) {
        console.error("[WS] Parse error:", err, message.body);
      }
    });
  };

  stompClient.onStompError = (frame) => {
    console.error("[WS] Broker reported error: " + frame.headers["message"]);
    console.error("[WS] Additional details: " + frame.body);
  };

  stompClient.activate();
}

/** Disconnect and clean up */
export function disconnect() {
  if (stompClient) {
    stompClient.deactivate();
    stompClient = null;
  }
  listeners = [];
  console.log("[WS] Disconnected and cleaned up");
}
