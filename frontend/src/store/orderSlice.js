import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  updateOrderTrackingCode,
} from "@/services/orderApi";
import { addAuditLog } from "@/services/auditLogApi";
import { broadcastOrderStatusChange } from "@/services/websocket";

// ── Async Thunks ─────────────────────────────────────────────
export const fetchMyOrders = createAsyncThunk(
  "orders/fetchMyOrders",
  async (customerId) => await getMyOrders(customerId),
);

export const fetchOrderDetail = createAsyncThunk(
  "orders/fetchOrderDetail",
  async (orderId) => await getOrderById(orderId),
);

export const fetchAllOrders = createAsyncThunk(
  "orders/fetchAllOrders",
  async (statusFilter) => await getAllOrders(statusFilter),
);

export const changeOrderStatus = createAsyncThunk(
  "orders/changeOrderStatus",
  async ({ orderCode, newStatus }, { dispatch }) => {
    const result = await updateOrderStatus(orderCode, newStatus);

    try {
      // Log the change
      addAuditLog({
        user: "admin@esneaker.com",
        action: "UPDATE_STATUS",
        entity: "Order",
        entityId: orderCode,
        oldValue: result.oldStatus,
        newValue: result.newStatus,
        description: `Cập nhật trạng thái: ${result.oldStatus} → ${result.newStatus}`,
      });
    } catch (error) {
       console.error("Audit log failed", error);
    }

    try {
      // Broadcast real-time event
      broadcastOrderStatusChange({
        orderId: orderCode,
        oldStatus: result.oldStatus,
        newStatus: result.newStatus,
        orderTotal: result.order?.totalPrice || 0,
        customerName: result.order?.user?.fullName || "Khách",
      });
    } catch (error) {
       console.error("Broadcast failed", error);
    }

    return result;
  },
);

export const updateTrackingCode = createAsyncThunk(
  "orders/updateTrackingCode",
  async ({ orderCode, trackingCode }) => {
    return await updateOrderTrackingCode(orderCode, trackingCode);
  }
);

// ── Slice ────────────────────────────────────────────────────
const orderSlice = createSlice({
  name: "orders",
  initialState: {
    // Customer
    myOrders: [],
    myOrdersLoading: false,
    // Detail
    currentOrder: null,
    currentOrderLoading: false,
    // Admin
    allOrders: [],
    allOrdersLoading: false,
    // Status update
    statusUpdating: false,
    error: null,
  },
  reducers: {
    clearCurrentOrder(state) {
      state.currentOrder = null;
    },
    clearError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // ── My Orders ──
      .addCase(fetchMyOrders.pending, (s) => {
        s.myOrdersLoading = true;
        s.error = null;
      })
      .addCase(fetchMyOrders.fulfilled, (s, a) => {
        s.myOrdersLoading = false;
        s.myOrders = a.payload;
      })
      .addCase(fetchMyOrders.rejected, (s, a) => {
        s.myOrdersLoading = false;
        s.error = a.error.message;
      })
      // ── Order Detail ──
      .addCase(fetchOrderDetail.pending, (s) => {
        s.currentOrderLoading = true;
        s.error = null;
      })
      .addCase(fetchOrderDetail.fulfilled, (s, a) => {
        s.currentOrderLoading = false;
        s.currentOrder = a.payload;
      })
      .addCase(fetchOrderDetail.rejected, (s, a) => {
        s.currentOrderLoading = false;
        s.error = a.error.message;
      })
      // ── All Orders (Admin) ──
      .addCase(fetchAllOrders.pending, (s) => {
        s.allOrdersLoading = true;
        s.error = null;
      })
      .addCase(fetchAllOrders.fulfilled, (s, a) => {
        s.allOrdersLoading = false;
        s.allOrders = a.payload;
      })
      .addCase(fetchAllOrders.rejected, (s, a) => {
        s.allOrdersLoading = false;
        s.error = a.error.message;
      })
      // ── Change Status ──
      .addCase(changeOrderStatus.pending, (s) => {
        s.statusUpdating = true;
      })
      .addCase(changeOrderStatus.fulfilled, (s, a) => {
        s.statusUpdating = false;
        const updated = a.payload.order;
        // Update in allOrders
        const idx = s.allOrders.findIndex((o) => o.orderCode === updated.orderCode);
        if (idx !== -1) s.allOrders[idx] = updated;
        // Update in myOrders
        const idx2 = s.myOrders.findIndex((o) => o.orderCode === updated.orderCode);
        if (idx2 !== -1) s.myOrders[idx2] = updated;
        // Update current
        if (s.currentOrder?.orderCode === updated.orderCode) s.currentOrder = updated;
      })
      .addCase(changeOrderStatus.rejected, (s, a) => {
        s.statusUpdating = false;
        s.error = a.error.message;
      })
      // ── Update Tracking Code ──
      .addCase(updateTrackingCode.fulfilled, (s, a) => {
        const updated = a.payload;
        const idx = s.allOrders.findIndex((o) => o.orderCode === updated.orderCode);
        if (idx !== -1) s.allOrders[idx] = updated;
        if (s.currentOrder?.orderCode === updated.orderCode) s.currentOrder = updated;
      });
  },
});

export const { clearCurrentOrder, clearError } = orderSlice.actions;
export default orderSlice.reducer;
