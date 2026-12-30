import { useEffect, useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchVouchers, addVoucher, editVoucher, toggleVoucher, deleteVoucherAction } from "@/store/voucherSlice";
import { DataTableToolbar } from "@/components/DataTableToolbar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { Ticket, Plus, Edit2, RefreshCw, Calendar, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";

const CURRENCY_FORMATTER = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
});

const DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
});

const formatCurrency = (n) => CURRENCY_FORMATTER.format(n);
const formatDate = (d) => (d ? DATE_FORMATTER.format(new Date(d)) : "N/A");

const INITIAL_FORM_STATE = {
    code: "",
    type: "PERCENTAGE",
    discountAmount: 0,
    discountPercent: 0,
    maxDiscountAmount: 0,
    minOrderValue: 0,
    startDate: "",
    endDate: "",
    usageLimit: 100,
    isActive: true,
};

const FILTER_LABELS = {
    ALL: "Tất cả Voucher",
    VALID: "Còn hạn & Khả dụng",
    ACTIVE: "Đang bật",
    INACTIVE: "Đã tắt",
    EXPIRED: "Đã hết hạn",
};

const TYPE_LABELS = {
    PERCENTAGE: "Phần trăm (%)",
    FIXED_AMOUNT: "Số tiền cố định (VND)",
};

const toNullableNumber = (value) => {
    if (value === "" || value === null || value === undefined) {
        return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
};

export default function VoucherManagementPage() {
    const dispatch = useDispatch();
    const { list: vouchers = [], loading = false } = useSelector((s) => s.vouchers) || {};

    const [search, setSearch] = useState("");
    const [filterType, setFilterType] = useState("ALL");
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [voucherToDelete, setVoucherToDelete] = useState(null);
    const [editingVoucher, setEditingVoucher] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [formData, setFormData] = useState(() => INITIAL_FORM_STATE);

    useEffect(() => {
        dispatch(fetchVouchers());
    }, [dispatch]);

    const filtered = useMemo(() => {
        const q = search.toLowerCase();
        const now = new Date();
        return vouchers.filter(v => {
            const matchesSearch = v.code.toLowerCase().includes(q);
            if (!matchesSearch) return false;

            if (filterType === "ACTIVE") return v.isActive;
            if (filterType === "INACTIVE") return !v.isActive;
            
            if (filterType === "VALID") {
                const end = new Date(v.endDate);
                return v.isActive && end > now && v.usageCount < v.usageLimit;
            }
            if (filterType === "EXPIRED") {
                const end = new Date(v.endDate);
                return end <= now;
            }

            return true;
        });
    }, [vouchers, search, filterType]);

    const itemsPerPage = 6;
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    const currentItems = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    useEffect(() => {
        setCurrentPage(1);
    }, [search, filterType, vouchers]);

    const handleOpenDialog = (voucher = null) => {
        if (voucher) {
            setEditingVoucher(voucher);
            setFormData({
                code: voucher.code,
                type: voucher.type,
                discountAmount: voucher.discountAmount || 0,
                discountPercent: voucher.discountPercent || 0,
                maxDiscountAmount: voucher.maxDiscountAmount || 0,
                minOrderValue: voucher.minOrderValue || 0,
                startDate: voucher.startDate ? voucher.startDate.slice(0, 16) : "",
                endDate: voucher.endDate ? voucher.endDate.slice(0, 16) : "",
                usageLimit: voucher.usageLimit || 0,
                isActive: voucher.isActive,
            });
        } else {
            setEditingVoucher(null);
            setFormData(INITIAL_FORM_STATE);
        }
        setIsDialogOpen(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const start = new Date(formData.startDate);
        const end = new Date(formData.endDate);
        const now = new Date();
        
        // Allow a small 1-minute buffer for form filling time
        now.setMinutes(now.getMinutes() - 1);

        if (start < now) {
            toast.error("Ngày bắt đầu không được ở trong quá khứ.");
            return;
        }
        if (end <= start) {
            toast.error("Ngày kết thúc phải lớn hơn ngày bắt đầu.");
            return;
        }

        if (formData.type === "PERCENTAGE" && (!Number.isFinite(Number(formData.discountPercent)) || Number(formData.discountPercent) <= 0)) {
            toast.error("Phần trăm giảm giá phải lớn hơn 0.");
            return;
        }

        if (formData.type === "FIXED_AMOUNT" && (!Number.isFinite(Number(formData.discountAmount)) || Number(formData.discountAmount) <= 0)) {
            toast.error("Số tiền giảm phải lớn hơn 0.");
            return;
        }

        const voucherPayload = {
            ...formData,
            usageLimit: toNullableNumber(formData.usageLimit) ?? 0,
            minOrderValue: toNullableNumber(formData.minOrderValue) ?? 0,
            maxDiscountAmount: toNullableNumber(formData.maxDiscountAmount) ?? 0,
            discountAmount: formData.type === "FIXED_AMOUNT"
                ? toNullableNumber(formData.discountAmount)
                : null,
            discountPercent: formData.type === "PERCENTAGE"
                ? toNullableNumber(formData.discountPercent)
                : null,
        };

        setSubmitting(true);
        try {
            if (editingVoucher) {
                await dispatch(editVoucher({ id: editingVoucher.id, data: voucherPayload })).unwrap();
                toast.success("Cập nhật voucher thành công");
            } else {
                await dispatch(addVoucher(voucherPayload)).unwrap();
                toast.success("Tạo voucher mới thành công");
            }
            setIsDialogOpen(false);
        } catch (err) {
            toast.error(err.message || "Đã có lỗi xảy ra");
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggle = async (id) => {
        try {
            await dispatch(toggleVoucher(id)).unwrap();
            toast.success("Thay đổi trạng thái voucher thành công");
        } catch (err) {
            toast.error("Không thể thay đổi trạng thái");
        }
    };

    const openDeleteConfirm = (id) => {
        setVoucherToDelete(id);
        setIsDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (!voucherToDelete) return;
        try {
            await dispatch(deleteVoucherAction(voucherToDelete)).unwrap();
            toast.success("Xoá voucher thành công");
            setIsDeleteDialogOpen(false);
            setVoucherToDelete(null);
        } catch (err) {
            toast.error("Không thể xoá voucher do đã có người sử dụng.");
        }
    };



    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex gap-3 items-center">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600">
                        <Ticket className="size-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Quản lý Voucher</h1>
                        <p className="text-sm text-muted-foreground">Tạo và quản lý các chương trình khuyến mãi</p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <Select value={filterType} onValueChange={setFilterType}>
                        <SelectTrigger className="w-[200px] bg-background">
                            <SelectValue>{FILTER_LABELS[filterType]}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                            {Object.entries(FILTER_LABELS).map(([val, label]) => (
                                <SelectItem key={val} value={val}>
                                    {label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Button onClick={() => handleOpenDialog()} className="gap-2">
                        <Plus className="size-4" />
                        Tạo Voucher
                    </Button>
                </div>
            </div>

            <DataTableToolbar
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Tìm mã voucher..."
                filterOptions={[]}
            />

            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="p-6 space-y-4">
                            {[...Array(5)].map((_, i) => (
                                <Skeleton key={i} className="h-16 w-full rounded-lg" />
                            ))}
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Mã Code</TableHead>
                                    <TableHead>Loại</TableHead>
                                    <TableHead>Giảm giá</TableHead>
                                    <TableHead className="hidden md:table-cell">Hạn dùng</TableHead>
                                    <TableHead className="hidden lg:table-cell">Sử dụng</TableHead>
                                    <TableHead>Trạng thái</TableHead>
                                    <TableHead className="text-right">Thao tác</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                <AnimatePresence>
                                    {currentItems.map((v, idx) => (
                                        <motion.tr
                                            key={v.id}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.05 }}
                                            className="group border-b last:border-0 hover:bg-muted/50"
                                        >
                                            <TableCell className="font-bold font-mono text-indigo-600 dark:text-indigo-400">
                                                {v.code}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="font-normal">
                                                    {v.type === "PERCENTAGE" ? "Phần trăm" : "Cố định"}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <span className="font-medium">
                                                    {v.type === "PERCENTAGE" ? `${v.discountPercent}%` : formatCurrency(v.discountAmount)}
                                                </span>
                                                {v.type === "PERCENTAGE" && v.maxDiscountAmount > 0 && (
                                                    <p className="text-[10px] text-muted-foreground">Tối đa {formatCurrency(v.maxDiscountAmount)}</p>
                                                )}
                                            </TableCell>
                                            <TableCell className="hidden md:table-cell">
                                                <div className="flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                                        <Calendar className="size-3" />
                                                        {formatDate(v.startDate)} - {formatDate(v.endDate)}
                                                    </div>
                                                </div>
                                            </TableCell>
                                            <TableCell className="hidden lg:table-cell">
                                                <div className="text-xs">
                                                    <span className="font-medium text-foreground">{v.usageCount}</span>
                                                    <span className="text-muted-foreground"> / {v.usageLimit}</span>
                                                </div>
                                                <div className="w-24 h-1.5 bg-secondary rounded-full mt-1.5 overflow-hidden">
                                                    <div
                                                        className="h-full bg-indigo-500 rounded-full"
                                                        style={{ width: `${Math.min((v.usageCount / v.usageLimit) * 100, 100)}%` }}
                                                    />
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Switch
                                                    checked={!!v.isActive}
                                                    onCheckedChange={() => handleToggle(v.id)}
                                                />
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleOpenDialog(v)}
                                                >
                                                    <Edit2 className="size-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                    onClick={() => openDeleteConfirm(v.id)}
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            </TableCell>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
                {totalPages > 0 && (
                    <div className="flex items-center justify-between px-6 py-4 border-t">
                        <div className="text-sm text-muted-foreground">
                            Hiển thị {filtered.length === 0 ? 0 : ((currentPage - 1) * itemsPerPage) + 1} - {Math.min(currentPage * itemsPerPage, filtered.length)} trong {filtered.length} voucher
                        </div>
                        <div className="flex items-center space-x-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                disabled={currentPage === 1}
                            >
                                Trước
                            </Button>
                            <div className="text-sm font-medium">
                                Trang {currentPage} / {totalPages}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                disabled={currentPage === totalPages || totalPages === 0}
                            >
                                Sau
                            </Button>
                        </div>
                    </div>
                )}
            </Card>

            {/* ── Dialog Form ──────────────────────────────────── */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-xl sm:max-h-[90vh] overflow-y-auto">
                    <form onSubmit={handleSubmit}>
                        <DialogHeader>
                            <DialogTitle>{editingVoucher ? "Chỉnh sửa Voucher" : "Thêm Voucher mới"}</DialogTitle>
                            <DialogDescription>
                                Nhập các thông tin chi tiết cho chương trình khuyến mãi.
                            </DialogDescription>
                        </DialogHeader>

                        <div className="grid gap-6 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="code">Mã Voucher</Label>
                                <div className="relative">
                                    <Tag className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                                    <Input
                                        id="code"
                                        value={formData.code}
                                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                                        placeholder="VD: GIAMGIA10"
                                        className="pl-9 font-mono uppercase"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Loại Voucher</Label>
                                    <Select
                                        value={formData.type}
                                        onValueChange={(v) => setFormData(prev => ({ ...prev, type: v }))}
                                    >
                                        <SelectTrigger>
                                            <SelectValue>{TYPE_LABELS[formData.type]}</SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PERCENTAGE">Phần trăm (%)</SelectItem>
                                            <SelectItem value="FIXED_AMOUNT">Số tiền cố định (VND)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid gap-2">
                                    <Label>Giới hạn sử dụng</Label>
                                    <Input
                                        type="number"
                                        value={formData.usageLimit}
                                        onChange={(e) => setFormData({ ...formData, usageLimit: parseInt(e.target.value) })}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                {formData.type === "PERCENTAGE" ? (
                                    <>
                                        <div className="grid gap-2">
                                            <Label>% Giảm giá</Label>
                                            <Input
                                                type="number"
                                                value={formData.discountPercent}
                                                onChange={(e) => setFormData({ ...formData, discountPercent: parseInt(e.target.value) })}
                                                max={100}
                                                min={1}
                                                required
                                            />
                                        </div>
                                        <div className="grid gap-2">
                                            <Label>Giảm tối đa (VND)</Label>
                                            <Input
                                                type="number"
                                                value={formData.maxDiscountAmount}
                                                onChange={(e) => setFormData({ ...formData, maxDiscountAmount: parseInt(e.target.value) })}
                                                required
                                            />
                                        </div>
                                    </>
                                ) : (
                                    <div className="grid gap-2 col-span-2">
                                        <Label>Số tiền giảm (VND)</Label>
                                        <Input
                                            type="number"
                                            value={formData.discountAmount}
                                            onChange={(e) => setFormData({ ...formData, discountAmount: parseInt(e.target.value) })}
                                            min={1}
                                            required
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label>Giá trị đơn hàng tối thiểu (VND)</Label>
                                <Input
                                    type="number"
                                    value={formData.minOrderValue}
                                    onChange={(e) => setFormData({ ...formData, minOrderValue: parseInt(e.target.value) })}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label>Ngày bắt đầu</Label>
                                    <Input
                                        type="datetime-local"
                                        value={formData.startDate}
                                        onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label>Ngày kết thúc</Label>
                                    <Input
                                        type="datetime-local"
                                        value={formData.endDate}
                                        onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                        required
                                    />
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Hủy</Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting && <RefreshCw className="mr-2 size-4 animate-spin" />}
                                {editingVoucher ? "Cập nhật" : "Tạo mới"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* ── Dialog Xác Nhận Xoá ──────────────────────────────────── */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Xác nhận xoá Voucher</DialogTitle>
                        <DialogDescription className="text-destructive">
                            Bạn có chắc chắn muốn xoá voucher này không? Dữ liệu bị xoá sẽ không thể khôi phục lại.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="gap-2 sm:gap-0 mt-4">
                        <Button type="button" variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
                            Huỷ
                        </Button>
                        <Button type="button" variant="destructive" onClick={confirmDelete}>
                            Xác nhận Xoá
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

