import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
    getAllVouchers,
    createVoucher,
    updateVoucher,
    toggleVoucherStatus,
    deleteVoucher as removeVoucherApi,
} from "@/services/voucherApi";

export const fetchVouchers = createAsyncThunk(
    "vouchers/fetchAll",
    async () => await getAllVouchers()
);

export const addVoucher = createAsyncThunk(
    "vouchers/add",
    async (data) => await createVoucher(data)
);

export const editVoucher = createAsyncThunk(
    "vouchers/edit",
    async ({ id, data }) => await updateVoucher(id, data)
);

export const toggleVoucher = createAsyncThunk(
    "vouchers/toggle",
    async (id) => {
        await toggleVoucherStatus(id);
        return id;
    }
);

export const deleteVoucherAction = createAsyncThunk(
    "vouchers/delete",
    async (id) => {
        await removeVoucherApi(id);
        return id;
    }
);

const voucherSlice = createSlice({
    name: "vouchers",
    initialState: {
        list: [],
        loading: false,
        error: null,
    },
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(fetchVouchers.pending, (state) => {
                state.loading = true;
            })
            .addCase(fetchVouchers.fulfilled, (state, action) => {
                state.loading = false;
                state.list = action.payload;
            })
            .addCase(fetchVouchers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.error.message;
            })
            .addCase(addVoucher.fulfilled, (state, action) => {
                state.list.unshift(action.payload);
            })
            .addCase(editVoucher.fulfilled, (state, action) => {
                const idx = state.list.findIndex((v) => v.id === action.payload.id);
                if (idx !== -1) state.list[idx] = action.payload;
            })
            .addCase(toggleVoucher.fulfilled, (state, action) => {
                const idx = state.list.findIndex((v) => v.id === action.payload);
                if (idx !== -1) state.list[idx].isActive = !state.list[idx].isActive;
            })
            .addCase(deleteVoucherAction.fulfilled, (state, action) => {
                state.list = state.list.filter((v) => v.id !== action.payload);
            });
    },
});

export default voucherSlice.reducer;
