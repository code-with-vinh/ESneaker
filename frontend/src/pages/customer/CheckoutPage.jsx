import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link, useLocation, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    CreditCard,
    Truck,
    ShoppingBag,
    Ticket,
    CheckCircle2,
    ArrowRight,
    Loader2,
    MapPin,
    Phone,
    User,
    FileText,
    Wallet,
    QrCode,
    Mail,
    ArrowLeft
} from "lucide-react";
import {
    Card,
    CardContent,
    CardFooter,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { fetchCart } from "@/store/cartSlice";
import orderApi from "@/services/orderApi";
import { getProvinces, getDistricts, getWards } from "@/services/ghnApi";

const CURRENCY_FORMATTER = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
});

const formatCurrency = (amount) => CURRENCY_FORMATTER.format(amount);

const INITIAL_FORM_DATA = {
    fullName: "",
    phone: "",
    email: "",
    shippingAddress: "",
    note: "",
};

const QUOTE_DEBOUNCE_MS = 400;
const VOUCHER_ERROR_CODES = new Set([
    "VOUCHER_NOT_FOUND",
    "VOUCHER_INACTIVE",
    "VOUCHER_NOT_STARTED",
    "VOUCHER_EXPIRED",
    "VOUCHER_LIMIT_REACHED",
    "VOUCHER_MIN_ORDER_NOT_MET",
]);

const generateIdempotencyKey = () => {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }

    return `checkout_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export default function CheckoutPage() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const cartState = useSelector((state) => state.cart) || {};
    const allItems = cartState.items || [];
    const cartLoading = cartState.loading || false;
    const isFromCart = Boolean(location.state?.fromCart);
    const selectedItemIds = location.state?.selectedItemIds || [];

    const items = useMemo(() => {
        if (selectedItemIds.length > 0) {
            return allItems.filter(item => selectedItemIds.includes(item.id));
        }
        return allItems;
    }, [allItems, selectedItemIds]);

    const totalPrice = useMemo(() => {
        return items.reduce((sum, item) => sum + (item.subTotal ?? (item.price * item.quantity)), 0);
    }, [items]);

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [voucherCode, setVoucherCode] = useState("");
    const [appliedVoucherCode, setAppliedVoucherCode] = useState("");
    const [voucherFeedbackPending, setVoucherFeedbackPending] = useState(false);
    const [paymentMethod, setPaymentMethod] = useState("COD"); // COD or BANK_TRANSFER
    const [quote, setQuote] = useState(null);
    const [quoteError, setQuoteError] = useState("");
    const [quoteLoading, setQuoteLoading] = useState(false);
    const quoteAbortRef = useRef(null);
    const quoteTimeoutRef = useRef(null);
    const createOrderKeyRef = useRef(generateIdempotencyKey());

    const [formData, setFormData] = useState(() => INITIAL_FORM_DATA);

    // Province/District/Ward Selection (GHN API)
    const [provinces, setProvinces] = useState([]);
    const [districts, setDistricts] = useState([]);
    const [communes, setCommunes] = useState([]);
    const [selectedProvince, setSelectedProvince] = useState("");
    const [selectedDistrict, setSelectedDistrict] = useState("");
    const [selectedCommune, setSelectedCommune] = useState("");
    const [detailAddress, setDetailAddress] = useState("");
    const hasQuoteRequirements = selectedDistrict && selectedCommune && items.length > 0;

    useEffect(() => {
        getProvinces()
            .then(data => setProvinces(data || []))
            .catch(err => console.error("Error fetching provinces:", err));
    }, []);

    useEffect(() => {
        if (selectedProvince) {
            getDistricts(selectedProvince)
                .then(data => {
                    setDistricts(data || []);
                    setSelectedDistrict("");
                    setCommunes([]);
                    setSelectedCommune("");
                })
                .catch(err => console.error("Error fetching districts:", err));
        } else {
            setDistricts([]);
            setCommunes([]);
        }
    }, [selectedProvince]);

    useEffect(() => {
        if (selectedDistrict) {
            getWards(selectedDistrict)
                .then(data => {
                    setCommunes(data || []);
                    setSelectedCommune("");
                })
                .catch(err => console.error("Error fetching wards:", err));
        } else {
            setCommunes([]);
        }
    }, [selectedDistrict]);

    useEffect(() => {
        dispatch(fetchCart());
    }, [dispatch]);

    const handleInputChange = (e) => {
        const { id, value } = e.target;
        setFormData((prev) => ({ ...prev, [id]: value }));
    };

    const buildOrderRequest = (voucherOverride = appliedVoucherCode) => ({
        ...formData,
        paymentMethod,
        voucherCode: voucherOverride || "",
        toDistrictId: selectedDistrict ? Number(selectedDistrict) : null,
        toWardCode: selectedCommune ? String(selectedCommune) : null,
        items: items.map(item => ({
            productVariantId: item.variantId,
            quantity: item.quantity,
        })),
    });

    const requestQuote = async ({
        voucher = appliedVoucherCode,
        showVoucherFeedback = false,
        showError = true,
        signal,
        requestController,
    } = {}) => {
        if (!selectedDistrict || !selectedCommune || items.length === 0) {
            setQuote(null);
            setQuoteError("");
            return null;
        }

        setQuoteLoading(true);
        setQuoteError("");
        try {
            const nextQuote = await orderApi.quoteOrder(buildOrderRequest(voucher), { signal });
            setQuote(nextQuote);
            setQuoteError("");

            if (showVoucherFeedback && voucher) {
                toast.success(`Đã áp dụng mã: ${nextQuote?.voucher?.code || voucher}`);
            }

            return nextQuote;
        } catch (error) {
            if (error?.code === "ERR_CANCELED") {
                return null;
            }

            const message = error.response?.data?.message || "Không thể tính đơn hàng lúc này";
            const errorCode = error.response?.data?.code;
            const status = error.response?.status;

            if (status === 401 || status === 403) {
                setQuoteError("Cần đăng nhập lại để tính phí vận chuyển");
            } else {
                setQuoteError(message);
            }

            if (voucher && VOUCHER_ERROR_CODES.has(errorCode)) {
                setAppliedVoucherCode("");
                if (showVoucherFeedback) {
                    toast.error(message);
                }
            } else if (showError) {
                toast.error(message);
            }

            setQuote(null);
            return null;
        } finally {
            if (!requestController || quoteAbortRef.current === requestController || quoteAbortRef.current === null) {
                setQuoteLoading(false);
            }
        }
    };

    useEffect(() => {
        if (provinces.length === 0) return;
        const provinceName = provinces.find(p => p.ProvinceID == selectedProvince)?.ProvinceName || "";
        const districtName = districts.find(d => d.DistrictID == selectedDistrict)?.DistrictName || "";
        const communeName = communes.find(c => c.WardCode == selectedCommune)?.WardName || "";

        const combinedAddress = [detailAddress, communeName, districtName, provinceName]
            .filter(Boolean)
            .join(", ");

        if (combinedAddress && combinedAddress !== formData.shippingAddress) {
            setFormData(prev => ({ ...prev, shippingAddress: combinedAddress }));
        }
    }, [selectedProvince, selectedDistrict, selectedCommune, detailAddress, provinces, districts, communes, formData.shippingAddress]);

    useEffect(() => {
        if (!selectedDistrict || !selectedCommune || items.length === 0) {
            if (quoteTimeoutRef.current) {
                clearTimeout(quoteTimeoutRef.current);
                quoteTimeoutRef.current = null;
            }
            if (quoteAbortRef.current) {
                quoteAbortRef.current.abort();
                quoteAbortRef.current = null;
            }
            setQuote(null);
            setQuoteError("");
            setQuoteLoading(false);
            return;
        }

        setQuote(null);
        setQuoteLoading(true);

        if (quoteTimeoutRef.current) {
            clearTimeout(quoteTimeoutRef.current);
        }
        if (quoteAbortRef.current) {
            quoteAbortRef.current.abort();
        }

        const abortController = new AbortController();
        quoteAbortRef.current = abortController;
        quoteTimeoutRef.current = setTimeout(() => {
            requestQuote({
                voucher: appliedVoucherCode,
                showVoucherFeedback: voucherFeedbackPending,
                showError: false,
                signal: abortController.signal,
                requestController: abortController,
            }).finally(() => {
                if (quoteAbortRef.current === abortController) {
                    quoteAbortRef.current = null;
                }
                if (voucherFeedbackPending) {
                    setVoucherFeedbackPending(false);
                }
            });
        }, QUOTE_DEBOUNCE_MS);

        return () => {
            if (quoteTimeoutRef.current) {
                clearTimeout(quoteTimeoutRef.current);
                quoteTimeoutRef.current = null;
            }
            abortController.abort();
            if (quoteAbortRef.current === abortController) {
                quoteAbortRef.current = null;
            }
        };
    }, [selectedDistrict, selectedCommune, items, appliedVoucherCode, voucherFeedbackPending, paymentMethod]);

    useEffect(() => () => {
        if (quoteTimeoutRef.current) {
            clearTimeout(quoteTimeoutRef.current);
        }
        if (quoteAbortRef.current) {
            quoteAbortRef.current.abort();
        }
    }, []);

    const handleApplyVoucher = () => {
        const normalizedCode = voucherCode.trim().toUpperCase();
        if (!normalizedCode) return;
        if (!selectedDistrict || !selectedCommune) {
            toast.error("Vui lòng chọn địa chỉ giao hàng trước khi áp dụng voucher");
            return;
        }

        setQuote(null);
        setAppliedVoucherCode(normalizedCode);
        setVoucherFeedbackPending(true);
    };

    const handleRemoveVoucher = () => {
        if (hasQuoteRequirements) {
            setQuote(null);
            setQuoteLoading(true);
        }
        setAppliedVoucherCode("");
        setVoucherCode("");
        setVoucherFeedbackPending(false);
    };

    const subtotal = Number(quote?.subtotal ?? totalPrice);
    const shippingFee = Number(quote?.shippingFee || 0);
    const discount = Number(quote?.discount || 0);
    const finalTotal = Number(quote?.finalTotal ?? totalPrice);
    const appliedVoucher = quote?.voucher || null;
    const isApplyingVoucher = quoteLoading && voucherFeedbackPending;

    const handleSubmitOrder = async () => {
        if (!formData.fullName || !formData.phone || !formData.email || !formData.shippingAddress) {
            toast.error("Vui lòng điền đầy đủ thông tin giao hàng và email");
            return;
        }
        if (!selectedDistrict || !selectedCommune) {
            toast.error("Vui lòng chọn đầy đủ địa chỉ giao hàng");
            return;
        }
        if (!quote) {
            toast.error("Đơn hàng chưa được tính lại từ server. Vui lòng kiểm tra địa chỉ và thử lại.");
            return;
        }
        if (quoteLoading || voucherFeedbackPending) {
            toast.error("Đơn hàng đang được tính lại. Vui lòng đợi trong giây lát.");
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await orderApi.createOrder(
                buildOrderRequest(appliedVoucher?.code || ""),
                { idempotencyKey: createOrderKeyRef.current },
            );
            toast.success("Đặt hàng thành công!");
            createOrderKeyRef.current = generateIdempotencyKey();

            dispatch(fetchCart());

            navigate(`/my-orders/${response.orderCode}`, { state: { showSuccess: true } });
        } catch (error) {
            toast.error(error.response?.data?.message || "Có lỗi xảy ra khi đặt hàng");
        } finally {
            setIsSubmitting(false);
        }
    };



    if (cartLoading) {
        return (
            <div className="flex h-[60vh] items-center justify-center">
                <Loader2 className="size-8 animate-spin text-indigo-600" />
            </div>
        );
    }

    if (!isFromCart) {
        return <Navigate to="/cart" replace />;
    }

    if (items.length === 0) {
        return (
            <div className="flex h-[60vh] flex-col items-center justify-center gap-4">
                <ShoppingBag className="size-16 text-muted-foreground opacity-20" />
                <h2 className="text-xl font-medium">Giỏ hàng của bạn đang trống</h2>
                <Button onClick={() => navigate("/")}>Tiếp tục mua sắm</Button>
            </div>
        );
    }

    return (
        <div className="relative min-h-screen bg-zinc-50 font-sans text-black pb-16 overflow-hidden">
            {/* Dotted texture overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply pointer-events-none"></div>

            <div className="container mx-auto px-4 py-16 lg:py-20 max-w-7xl relative z-10">
                {/* Nút quay lại shop */}
                <div className="sticky top-[104px] z-40 mb-12 w-fit pointer-events-none">
                    <Link
                        to="/products"
                        className="pointer-events-auto inline-flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black bg-white px-5 py-3 rounded-none overflow-hidden border-4 border-black shadow-[4px_4px_0_0_#000] transition-all hover:bg-yellow-400 hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] active:translate-x-1 active:translate-y-1 active:shadow-none -rotate-1 hover:rotate-0"
                    >
                        <ArrowLeft className="size-5 stroke-[4px]" />
                        QUAY LẠI CỬA HÀNG
                    </Link>
                </div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12"
                >
                    {/* Left Column: Information */}
                    <div className="lg:col-span-7 space-y-8">
                        {/* Header */}
                        <div className="flex items-center gap-3 mb-6 bg-white border-4 border-black p-4 shadow-[4px_4px_0_0_#000] w-fit rotate-1">
                            <ShoppingBag className="size-8 text-rose-500 stroke-[3px]" />
                            <h1 className="text-3xl font-black uppercase tracking-widest text-black">
                                THANH TOÁN
                            </h1>
                        </div>

                    {/* Shipping Info */}
                    <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] -rotate-1 relative z-10">
                        <CardHeader className="border-b-4 border-black bg-yellow-400 p-6">
                            <CardTitle className="text-xl font-black uppercase tracking-widest text-black flex items-center gap-3">
                                <Truck className="size-6 stroke-[3px]" />
                                THÔNG TIN GIAO HÀNG
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-5 pt-6 bg-white p-6 md:p-8">
                            <div className="grid gap-2">
                                <Label htmlFor="fullName" className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black">
                                    <User className="size-4 stroke-[3px]" />
                                    Họ và tên
                                </Label>
                                <Input
                                    id="fullName"
                                    placeholder="VÍ DỤ: NGUYỄN VĂN A"
                                    value={formData.fullName}
                                    onChange={handleInputChange}
                                    className="h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all"
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="grid gap-2">
                                    <Label htmlFor="phone" className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black">
                                        <Phone className="size-4 stroke-[3px]" />
                                        Số điện thoại
                                    </Label>
                                    <Input
                                        id="phone"
                                        placeholder="0912345678"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        className="h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all"
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="email" className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black">
                                        <Mail className="size-4 stroke-[3px]" />
                                        Email
                                    </Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="YOU@EMAIL.COM"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                        className="h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all"
                                    />
                                </div>
                            </div>
                            {/* Detailed Address Selection */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-2">
                                    <Label className="text-sm font-black uppercase tracking-widest text-black">Tỉnh / Thành phố</Label>
                                    <Select
                                        onValueChange={(val) => setSelectedProvince(val == null ? "" : String(val))}
                                        value={selectedProvince || ""}
                                    >
                                        <SelectTrigger className="h-14 w-full min-w-0 [&>span]:truncate [&>span]:text-left rounded-none border-4 border-black bg-white focus:ring-0 focus:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all">
                                            <SelectValue placeholder="CHỌN TỈNH/TP">
                                                {selectedProvince ? provinces.find(p => p.ProvinceID == selectedProvince)?.ProvinceName : "CHỌN TỈNH/TP"}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-none border-4 border-black shadow-[4px_4px_0_0_#000]">
                                            {provinces.map(p => (
                                                <SelectItem key={p.ProvinceID} value={p.ProvinceID.toString()} className="font-bold uppercase focus:bg-yellow-400 focus:text-black">
                                                    {p.ProvinceName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-black uppercase tracking-widest text-black">Quận / Huyện</Label>
                                    <Select
                                        onValueChange={(val) => setSelectedDistrict(val == null ? "" : String(val))}
                                        value={selectedDistrict || ""}
                                        disabled={!selectedProvince}
                                    >
                                        <SelectTrigger className="h-14 w-full min-w-0 [&>span]:truncate [&>span]:text-left rounded-none border-4 border-black bg-white focus:ring-0 focus:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all disabled:opacity-50">
                                            <SelectValue placeholder="CHỌN QUẬN/HUYỆN">
                                                {selectedDistrict ? districts.find(d => d.DistrictID == selectedDistrict)?.DistrictName : "CHỌN QUẬN/HUYỆN"}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-none border-4 border-black shadow-[4px_4px_0_0_#000]">
                                            {districts.map(d => (
                                                <SelectItem key={d.DistrictID} value={d.DistrictID.toString()} className="font-bold uppercase focus:bg-yellow-400 focus:text-black">
                                                    {d.DistrictName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2 md:col-span-2">
                                    <Label className="text-sm font-black uppercase tracking-widest text-black">Phường / Xã</Label>
                                    <Select
                                        onValueChange={(val) => setSelectedCommune(val == null ? "" : String(val))}
                                        value={selectedCommune || ""}
                                        disabled={!selectedDistrict}
                                    >
                                        <SelectTrigger className="h-14 w-full min-w-0 [&>span]:truncate [&>span]:text-left rounded-none border-4 border-black bg-white focus:ring-0 focus:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all disabled:opacity-50">
                                            <SelectValue placeholder="CHỌN PHƯỜNG/XÃ">
                                                {selectedCommune ? communes.find(c => c.WardCode == selectedCommune)?.WardName : "CHỌN PHƯỜNG/XÃ"}
                                            </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent className="rounded-none border-4 border-black shadow-[4px_4px_0_0_#000]">
                                            {communes.map(w => (
                                                <SelectItem key={w.WardCode} value={w.WardCode.toString()} className="font-bold uppercase focus:bg-yellow-400 focus:text-black">
                                                    {w.WardName}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="detailAddress" className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black">
                                    <MapPin className="size-4 stroke-[3px]" />
                                    Địa chỉ chi tiết (Số nhà, tên đường...)
                                </Label>
                                <Input
                                    id="detailAddress"
                                    placeholder="SỐ 123, ĐƯỜNG ABC..."
                                    value={detailAddress}
                                    onChange={(e) => setDetailAddress(e.target.value)}
                                    className="h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="note" className="flex items-center gap-2 text-sm font-black uppercase tracking-widest text-black">
                                    <FileText className="size-4 stroke-[3px]" />
                                    Ghi chú (tùy chọn)
                                </Label>
                                <Input
                                    id="note"
                                    placeholder="GIAO GIỜ HÀNH CHÍNH..."
                                    value={formData.note}
                                    onChange={handleInputChange}
                                    className="h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Payment Method */}
                    <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] rotate-1 relative z-10 mt-12">
                        <CardHeader className="border-b-4 border-black bg-cyan-400 p-6">
                            <CardTitle className="text-xl font-black uppercase tracking-widest text-black flex items-center gap-3">
                                <CreditCard className="size-6 stroke-[3px]" />
                                PHƯƠNG THỨC THANH TOÁN
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-8 pt-8 p-6 md:p-8 bg-white">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div
                                    onClick={() => setPaymentMethod("COD")}
                                    className={`cursor-pointer border-4 p-4 rounded-none flex items-center gap-4 transition-all duration-200 ${paymentMethod === "COD"
                                        ? "border-black bg-yellow-400 shadow-[4px_4px_0_0_#000] translate-x-[2px] translate-y-[2px]"
                                        : "border-black bg-white shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000]"
                                        }`}
                                >
                                    <div className={`p-3 rounded-none border-2 border-black shadow-[2px_2px_0_0_#000] ${paymentMethod === "COD" ? "bg-black text-white" : "bg-white text-black"}`}>
                                        <Wallet className="size-6 stroke-[3px]" />
                                    </div>
                                    <div>
                                        <p className="font-black uppercase tracking-widest text-sm text-black">Thanh toán khi nhận</p>
                                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-700 mt-1">TIỀN MẶT (COD)</p>
                                    </div>
                                    {paymentMethod === "COD" && <CheckCircle2 className="size-6 stroke-[3px] text-black ml-auto" />}
                                </div>

                                <div
                                    onClick={() => setPaymentMethod("BANK_TRANSFER")}
                                    className={`cursor-pointer border-4 p-4 rounded-none flex items-center gap-4 transition-all duration-200 ${paymentMethod === "BANK_TRANSFER"
                                        ? "border-black bg-yellow-400 shadow-[4px_4px_0_0_#000] translate-x-[2px] translate-y-[2px]"
                                        : "border-black bg-white shadow-[6px_6px_0_0_#000] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[4px_4px_0_0_#000]"
                                        }`}
                                >
                                    <div className={`p-3 rounded-none border-2 border-black shadow-[2px_2px_0_0_#000] ${paymentMethod === "BANK_TRANSFER" ? "bg-black text-white" : "bg-white text-black"}`}>
                                        <QrCode className="size-6 stroke-[3px]" />
                                    </div>
                                    <div>
                                        <p className="font-black uppercase tracking-widest text-sm text-black">Chuyển khoản</p>
                                        <p className="text-xs font-bold uppercase tracking-widest text-zinc-700 mt-1">VIETQR / SEPAY</p>
                                    </div>
                                    {paymentMethod === "BANK_TRANSFER" && <CheckCircle2 className="size-6 stroke-[3px] text-black ml-auto" />}
                                </div>
                            </div>

                            <AnimatePresence>
                                {paymentMethod === "BANK_TRANSFER" && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        className="overflow-hidden bg-rose-500 rounded-none p-4 text-sm text-white border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-1 origin-top-left"
                                    >
                                        <p className="font-black uppercase tracking-widest mb-2 text-white bg-black w-fit px-2 border-2 border-black rotate-1">LƯU Ý:</p>
                                        <ul className="list-disc list-inside space-y-1 text-xs font-bold uppercase tracking-wide">
                                            <li>Một mã QR động sẽ được tạo khi bạn bấm xác nhận.</li>
                                            <li>Dữ liệu thanh toán đồng bộ tự động qua SEPAY.</li>
                                            <li>Vui lòng chuyển đúng số tiền và nội dung ghi chú.</li>
                                        </ul>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Summary */}
                <div className="lg:col-span-5 relative z-20">
                    <div className="sticky top-24 space-y-6">
                        <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] rotate-1">
                            <CardHeader className="bg-rose-500 border-b-4 border-black p-4">
                                <CardTitle className="text-xl font-black uppercase tracking-widest text-black flex justify-between items-center">
                                    <span className="bg-white px-2 border-2 border-black rotate-1 shadow-[2px_2px_0_0_#000]">ĐƠN HÀNG</span>
                                    <Badge variant="secondary" className="bg-black text-white rounded-none border-2 border-white shadow-[2px_2px_0_0_#fff] text-sm font-black px-3 py-1 -rotate-2">
                                        {items.length} MÓN
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-0 bg-white">
                                <div className="max-h-[300px] overflow-y-auto p-4 space-y-4">
                                    {items.map((item, i) => (
                                        <div key={i} className="flex gap-4 p-3 border-4 border-black shadow-[4px_4px_0_0_#000] bg-zinc-50 hover:-rotate-1 transition-transform">
                                            <div className="size-20 rounded-none overflow-hidden border-2 border-black shrink-0 bg-white shadow-[2px_2px_0_0_#000]">
                                                <img
                                                    src={item.thumbnail || "https://placehold.co/100"}
                                                    alt={item.productName}
                                                    className="size-full object-cover mix-blend-multiply"
                                                />
                                            </div>
                                            <div className="flex-1 min-w-0 flex flex-col justify-between">
                                                <div>
                                                    <p className="font-black uppercase tracking-wider text-sm text-black truncate">{item.productName}</p>
                                                    <p className="text-xs font-bold uppercase text-zinc-600 mt-1 bg-yellow-400 inline-block px-1 border-2 border-black">
                                                        {item.variantName}
                                                    </p>
                                                </div>
                                                <div className="flex justify-between items-center mt-2">
                                                    <span className="text-sm font-black text-black">x{item.quantity}</span>
                                                    <span className="text-base font-black text-rose-500 bg-black px-2 py-0.5 border-2 border-black shadow-[2px_2px_0_0_#000]">
                                                        {formatCurrency(item.subTotal || (item.price * item.quantity))}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <Separator className="bg-black h-1" />

                                <div className="p-4 space-y-6">
                                    {/* Voucher Section */}
                                    <div className="space-y-3">
                                        <Label className="text-sm font-black text-black uppercase tracking-widest bg-yellow-400 px-2 rotate-1 inline-block border-2 border-black shadow-[2px_2px_0_0_#000]">MÃ GIẢM GIÁ</Label>
                                        <div className="flex gap-3">
                                            <div className="relative flex-1">
                                                <Ticket className="absolute left-3 top-1/2 -translate-y-1/2 size-5 stroke-[3px] text-black" />
                                                <Input
                                                    placeholder="NHẬP VOUCHER..."
                                                    className="pl-10 h-14 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all placeholder:text-zinc-400"
                                                    value={voucherCode}
                                                    onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                                                />
                                            </div>
                                            <Button
                                                variant="outline"
                                                onClick={handleApplyVoucher}
                                                disabled={isApplyingVoucher}
                                                className="h-14 px-6 rounded-none border-4 border-black bg-cyan-400 text-black font-black uppercase tracking-widest shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                                {isApplyingVoucher ? "CHỜ..." : "ÁP DỤNG"}
                                            </Button>
                                        </div>
                                        {appliedVoucher && (
                                            <div className="flex items-center justify-between bg-yellow-300 text-black px-3 py-3 rounded-none border-4 border-black shadow-[4px_4px_0_0_#000] -rotate-1 relative overflow-hidden group hover:rotate-0 transition-transform">
                                                <div className="absolute inset-0 bg-[#000] opacity-5 [mask-image:repeating-linear-gradient(45deg,#000,#000_2px,transparent_2px,transparent_8px)]"></div>
                                                <div className="flex items-center gap-2 relative z-10">
                                                    <CheckCircle2 className="size-5 stroke-[3px]" />
                                                    <span className="font-black uppercase tracking-wide text-sm">ĐÃ ÁP MÃ: {appliedVoucher.code}</span>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 px-3 rounded-none bg-rose-500 text-white font-black uppercase border-2 border-black shadow-[2px_2px_0_0_#000] hover:bg-rose-600 hover:text-white relative z-10 hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none transition-all"
                                                    onClick={handleRemoveVoucher}
                                                >
                                                    GỠ
                                                </Button>
                                            </div>
                                        )}
                                    </div>

                                    {/* Financials */}
                                    <div className="space-y-3 pt-4 border-t-4 border-dashed border-black">
                                        <div className="flex justify-between text-base">
                                            <span className="font-black uppercase tracking-widest text-zinc-600">TẠM TÍNH</span>
                                            <span className="font-black text-black">{formatCurrency(subtotal)}</span>
                                        </div>
                                        <div className="flex justify-between text-base">
                                            <span className="font-black uppercase tracking-widest text-zinc-600">VẬN CHUYỂN</span>
                                            {quoteLoading ? (
                                                <span className="font-black text-rose-500 animate-pulse uppercase">ĐANG TÍNH...</span>
                                            ) : !selectedDistrict || !selectedCommune ? (
                                                <span className="font-black text-zinc-400 uppercase">CHỌN ĐỊA CHỈ</span>
                                            ) : !quote ? (
                                                <span className="font-black text-amber-500 uppercase">
                                                    {quoteError || "CHƯA TÍNH ĐƯỢC"}
                                                </span>
                                            ) : shippingFee > 0 ? (
                                                <span className="font-black text-black">{formatCurrency(shippingFee)}</span>
                                            ) : (
                                                <span className="font-black text-white bg-rose-500 px-2 border-2 border-black rotate-2 shadow-[2px_2px_0_0_#000] uppercase tracking-widest">FREE SHIP</span>
                                            )}
                                        </div>
                                        {appliedVoucher && (
                                            <div className="flex justify-between text-base text-cyan-500">
                                                <span className="font-black uppercase tracking-widest flex items-center gap-1">VOUCHER <Ticket className="size-4" /></span>
                                                <span className="font-black">-{formatCurrency(discount)}</span>
                                            </div>
                                        )}
                                        
                                        <div className="mt-6 pt-4 border-t-4 border-black">
                                            <div className="flex justify-between items-end">
                                                <div>
                                                    <p className="text-xl font-black uppercase tracking-widest text-black bg-yellow-400 px-2 inline-block border-2 border-black shadow-[2px_2px_0_0_#000] -rotate-2">TỔNG CỘNG</p>
                                                    <p className="text-xs font-bold text-zinc-500 mt-2 uppercase tracking-wide">ĐÃ GỒM VAT</p>
                                                </div>
                                                <div className="text-3xl font-black text-rose-500 tracking-tighter bg-black px-3 py-1 border-4 border-black shadow-[4px_4px_0_0_rose-500] rotate-1">
                                                    {formatCurrency(finalTotal)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                            <CardFooter className="p-6 pt-0 border-t-0 bg-white">
                                <Button
                                    className="w-full h-16 text-xl font-black uppercase tracking-widest bg-yellow-400 text-black border-4 border-black rounded-none shadow-[6px_6px_0_0_#000] hover:bg-yellow-300 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-70 disabled:cursor-not-allowed group"
                                    onClick={handleSubmitOrder}
                                    disabled={isSubmitting || quoteLoading || voucherFeedbackPending || !quote}
                                >
                                    {isSubmitting ? (
                                        <>
                                            <Loader2 className="mr-3 h-6 w-6 animate-spin stroke-[3px]" />
                                            ĐANG XỬ LÝ...
                                        </>
                                    ) : (
                                        <>
                                            CHỐT ĐƠN!
                                            <ArrowRight className="ml-3 size-6 stroke-[3px] group-hover:translate-x-2 transition-transform" />
                                        </>
                                    )}
                                </Button>
                            </CardFooter>
                        </Card>

                        {/* Security Badge */}
                        <div className="flex items-center justify-center gap-2 mt-6">
                            <div className="h-1 flex-1 bg-black rounded-none w-10 shrink-0"></div>
                            <span className="text-xs font-black uppercase tracking-widest text-black bg-white px-3 py-1 border-2 border-black shadow-[2px_2px_0_0_#000]">
                                THANH TOÁN AN TOÀN - BẢO MẬT 100%
                            </span>
                            <div className="h-1 flex-1 bg-black rounded-none w-10 shrink-0"></div>
                        </div>
                    </div>
                </div>
            </motion.div>
            </div>
        </div>
    );
}
