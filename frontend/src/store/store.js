import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import orderReducer from "./orderSlice";
import analyticsReducer from "./analyticsSlice";
import voucherReducer from "./voucherSlice";
import cartReducer from "./cartSlice";
import themeReducer from "./themeSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    orders: orderReducer,
    analytics: analyticsReducer,
    vouchers: voucherReducer,
    cart: cartReducer,
    theme: themeReducer,
  },
});
