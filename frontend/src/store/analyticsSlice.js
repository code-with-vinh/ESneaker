import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getRevenueStats,
  getOrderStatusStats,
  getPaymentMethodStats,
  getTopProducts,
  getDashboardStats,
} from "@/services/analyticsApi";

// ── Thunks ───────────────────────────────────────────────────
export const fetchDashboardData = createAsyncThunk(
  "analytics/fetchDashboardData",
  async () => {
    const [revenue, orderStatus, paymentMethod, topProducts, stats] =
      await Promise.all([
        getRevenueStats(),
        getOrderStatusStats(),
        getPaymentMethodStats(),
        getTopProducts(),
        getDashboardStats(),
      ]);
    return { revenue, orderStatus, paymentMethod, topProducts, stats };
  },
);

// ── Slice ────────────────────────────────────────────────────
const analyticsSlice = createSlice({
  name: "analytics",
  initialState: {
    revenue: [],
    orderStatus: [],
    paymentMethod: [],
    topProducts: [],
    stats: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardData.pending, (s) => {
        s.loading = true;
        s.error = null;
      })
      .addCase(fetchDashboardData.fulfilled, (s, a) => {
        s.loading = false;
        s.revenue = a.payload.revenue;
        s.orderStatus = a.payload.orderStatus;
        s.paymentMethod = a.payload.paymentMethod;
        s.topProducts = a.payload.topProducts;
        s.stats = a.payload.stats;
      })
      .addCase(fetchDashboardData.rejected, (s, a) => {
        s.loading = false;
        s.error = a.error.message;
      });
  },
});

export default analyticsSlice.reducer;
