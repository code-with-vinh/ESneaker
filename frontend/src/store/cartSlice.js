import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { getCart, addToCart, removeFromCart, clearCart, updateCartQuantity, mergeGuestCart } from "@/services/cartApi";

export const fetchCart = createAsyncThunk(
    "cart/fetch",
    async () => await getCart()
);

export const addItemToCart = createAsyncThunk(
    "cart/addItem",
    async (data) => await addToCart(data)
);

export const removeItemFromCart = createAsyncThunk(
    "cart/removeItem",
    async (itemId) => await removeFromCart(itemId)
);

export const updateItemQuantity = createAsyncThunk(
    "cart/updateQuantity",
    async ({ variantId, delta }) => await addToCart({ productVariantId: variantId, quantity: delta })
);

export const mergeCartWithUser = createAsyncThunk(
    "cart/merge",
    async () => await mergeGuestCart()
);

export const clearItemsFromCart = createAsyncThunk(
    "cart/clearItems",
    async () => await clearCart()
);

export const clearCartAction = createAsyncThunk(
    "cart/clear",
    async () => await clearCart()
);

const cartSlice = createSlice({
    name: "cart",
    initialState: {
        items: [],
        totalPrice: 0,
        loading: false,
        error: null,
    },
    reducers: {
        clearCartState: (state) => {
            state.items = [];
            state.totalPrice = 0;
            state.loading = false;
            state.error = null;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchCart.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchCart.fulfilled, (state, action) => {
                state.loading = false;
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            })
            .addCase(fetchCart.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            .addCase(addItemToCart.fulfilled, (state, action) => {
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            })
            .addCase(updateItemQuantity.fulfilled, (state, action) => {
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            })
            .addCase(removeItemFromCart.fulfilled, (state, action) => {
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            })
            .addCase(mergeCartWithUser.fulfilled, (state, action) => {
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            })
            .addCase(clearItemsFromCart.fulfilled, (state, action) => {
                state.items = action.payload.items || [];
                state.totalPrice = action.payload.totalAmount || 0;
            });
    },
});

export const { clearCartState } = cartSlice.actions;

export default cartSlice.reducer;
