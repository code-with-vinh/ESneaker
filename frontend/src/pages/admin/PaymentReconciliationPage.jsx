import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BadgeAlert,
  BanknoteArrowDown,
  CheckCircle2,
  Clock3,
  RefreshCcw,
  Search,
  ShieldCheck,
} from "lucide-react";

import {
  getPaymentReconciliations,
  getPaymentTransactions,
  ignorePaymentReconciliation,
  matchPaymentReconciliation,
  syncSePayTransactions,
} from "@/services/paymentReconciliationApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

const reconciliationStatusOptions = [
  { value: "ALL", label: "Tất cả trạng thái" },
  { value: "OPEN", label: "Đang chờ" },
  { value: "MATCHED", label: "Đã gán tay" },
  { value: "IGNORED", label: "Bỏ qua" },
];

const reconciliationReasonOptions = [
  { value: "ALL", label: "Tất cả lý do" },
  { value: "MISSING_CODE", label: "Thiếu mã thanh toán" },
  { value: "ORDER_NOT_FOUND", label: "Không tìm thấy đơn" },
  { value: "ORDER_CANCELLED", label: "Đơn đã hủy" },
  { value: "INSUFFICIENT_AMOUNT", label: "Chuyển thiếu tiền" },
];

const transactionMethodOptions = [
  { value: "ALL", label: "Tất cả phương thức" },
  { value: "BANK_TRANSFER", label: "Chuyển khoản" },
  { value: "COD", label: "COD" },
  { value: "VNPAY", label: "VNPAY" },
  { value: "MOMO", label: "MoMo" },
  { value: "CREDIT_CARD", label: "Thẻ" },
];

const transactionStatusOptions = [
  { value: "ALL", label: "Tất cả trạng thái" },
  { value: "PAID", label: "Đã thanh toán" },
  { value: "UNPAID", label: "Chưa thanh toán" },
  { value: "FAILED", label: "Thất bại" },
  { value: "REFUNDED", label: "Hoàn tiền" },
];

const reconciliationStatusMeta = {
  OPEN: { label: "Đang chờ", className: "bg-amber-500/15 text-amber-700 border-amber-500/25" },
  MATCHED: { label: "Đã gán tay", className: "bg-emerald-500/15 text-emerald-700 border-emerald-500/25" },
  IGNORED: { label: "Bỏ qua", className: "bg-slate-500/15 text-slate-700 border-slate-500/25" },
};

const reconciliationReasonMeta = {
  MISSING_CODE: { label: "Thiếu mã thanh toán" },
  ORDER_NOT_FOUND: { label: "Không tìm thấy đơn" },
  ORDER_CANCELLED: { label: "Đơn đã hủy" },
  INSUFFICIENT_AMOUNT: { label: "Chuyển thiếu tiền" },
};

const transactionStatusMeta = {
  PAID: { label: "Đã thanh toán", className: "bg-emerald-500/15 text-emerald-700 border-emerald-500/25" },
  UNPAID: { label: "Chưa thanh toán", className: "bg-slate-500/15 text-slate-700 border-slate-500/25" },
  FAILED: { label: "Thất bại", className: "bg-red-500/15 text-red-700 border-red-500/25" },
  REFUNDED: { label: "Hoàn tiền", className: "bg-blue-500/15 text-blue-700 border-blue-500/25" },
};

function formatCurrency(value) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildQuery(filters) {
  const params = { page: filters.page, limit: 10 };
  if (filters.keyword.trim()) params.keyword = filters.keyword.trim();
  if (filters.status !== "ALL") params.status = filters.status;
  if (filters.reason && filters.reason !== "ALL") params.reason = filters.reason;
  if (filters.paymentMethod && filters.paymentMethod !== "ALL") params.paymentMethod = filters.paymentMethod;
  return params;
}

export default function PaymentReconciliationPage() {
  const [activeTab, setActiveTab] = useState("unmatched");

  const [reconciliationFilters, setReconciliationFilters] = useState({
    keyword: "",
    status: "OPEN",
    reason: "ALL",
    page: 0,
  });
  const [transactionFilters, setTransactionFilters] = useState({
    keyword: "",
    status: "PAID",
    paymentMethod: "BANK_TRANSFER",
    page: 0,
  });

  const [reconciliations, setReconciliations] = useState([]);
  const [reconciliationTotalPages, setReconciliationTotalPages] = useState(0);
  const [reconciliationLoading, setReconciliationLoading] = useState(true);

  const [transactions, setTransactions] = useState([]);
  const [transactionTotalPages, setTransactionTotalPages] = useState(0);
  const [transactionLoading, setTransactionLoading] = useState(true);

  const [selectedRecord, setSelectedRecord] = useState(null);
  const [orderCode, setOrderCode] = useState("");
  const [resolutionNote, setResolutionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadReconciliations = async (filters = reconciliationFilters) => {
    setReconciliationLoading(true);
    try {
      const data = await getPaymentReconciliations(buildQuery(filters));
      const items = data.content || [];
      setReconciliations(items);
      setReconciliationTotalPages(data.totalPages || 0);

      setSelectedRecord((prev) => {
        if (!items.length) {
          setOrderCode("");
          setResolutionNote("");
          return null;
        }

        const nextRecord = prev
          ? items.find((item) => item.id === prev.id) || items[0]
          : items[0];

        setOrderCode(nextRecord?.matchedOrderCode || nextRecord?.paymentCode || "");
        setResolutionNote(nextRecord?.resolutionNote || "");
        return nextRecord;
      });
    } catch (error) {
      console.error("Failed to load reconciliation records", error);
      toast.error("Không tải được danh sách khoản tiền cần đối soát");
    } finally {
      setReconciliationLoading(false);
    }
  };

  const loadTransactions = async (filters = transactionFilters) => {
    setTransactionLoading(true);
    try {
      const data = await getPaymentTransactions(buildQuery(filters));
      setTransactions(data.content || []);
      setTransactionTotalPages(data.totalPages || 0);
    } catch (error) {
      console.error("Failed to load payment transactions", error);
      toast.error("Không tải được danh sách giao dịch");
    } finally {
      setTransactionLoading(false);
    }
  };

  useEffect(() => {
    loadReconciliations();
  }, [reconciliationFilters]);

  useEffect(() => {
    loadTransactions();
  }, [transactionFilters]);

  const handleSelectRecord = (record) => {
    setSelectedRecord(record);
    setOrderCode(record?.matchedOrderCode || record?.paymentCode || "");
    setResolutionNote(record?.resolutionNote || "");
  };

  const handleMatch = async () => {
    if (!selectedRecord) return;
    if (!orderCode.trim()) {
      toast.error("Nhập mã đơn hàng trước khi gán tay");
      return;
    }

    setSubmitting(true);
    try {
      const updated = await matchPaymentReconciliation(selectedRecord.id, {
        orderCode: orderCode.trim(),
        note: resolutionNote.trim() || null,
      });
      setSelectedRecord(updated);
      toast.success("Đã gán giao dịch vào đơn hàng");
      await Promise.all([loadReconciliations(), loadTransactions()]);
    } catch (error) {
      console.error("Match payment failed", error);
      toast.error(error.response?.data?.message || "Không thể gán giao dịch vào đơn");
    } finally {
      setSubmitting(false);
    }
  };

  const handleIgnore = async () => {
    if (!selectedRecord) return;

    setSubmitting(true);
    try {
      const updated = await ignorePaymentReconciliation(selectedRecord.id, {
        note: resolutionNote.trim() || null,
      });
      setSelectedRecord(updated);
      toast.success("Đã đánh dấu bỏ qua");
      await loadReconciliations();
    } catch (error) {
      console.error("Ignore payment failed", error);
      toast.error(error.response?.data?.message || "Không thể bỏ qua khoản tiền này");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSyncFromSePay = async () => {
    setSyncing(true);
    try {
      const result = await syncSePayTransactions({ minutes: 180, limit: 100 });
      toast.success(
        `Đã sync ${result.fetchedCount} giao dịch, auto xử lý ${result.processedCount}, đưa vào queue ${result.queuedCount}.`,
      );
      await Promise.all([loadReconciliations(), loadTransactions()]);
    } catch (error) {
      console.error("SePay sync failed", error);
      toast.error(error.response?.data?.message || "Không thể đồng bộ giao dịch từ SePay API");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600">
          <ShieldCheck className="size-5" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Đối soát thanh toán</h1>
          <p className="text-sm text-muted-foreground">
            Theo dõi payment transactions và các khoản tiền SePay chưa tự match được.
          </p>
        </div>
        <Button variant="outline" onClick={handleSyncFromSePay} disabled={syncing}>
          <RefreshCcw className={`size-4 ${syncing ? "animate-spin" : ""}`} />
          Đồng bộ SePay API
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="unmatched">Khoản tiền cần đối soát</TabsTrigger>
          <TabsTrigger value="transactions">Payment transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="unmatched" className="space-y-4">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-6 lg:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={reconciliationFilters.keyword}
                  onChange={(event) =>
                    setReconciliationFilters((prev) => ({
                      ...prev,
                      keyword: event.target.value,
                      page: 0,
                    }))
                  }
                  placeholder="Tìm theo mã đơn, transaction ref, reference code..."
                  className="pl-9"
                />
              </div>
              <Select
                value={reconciliationFilters.status}
                onValueChange={(value) =>
                  setReconciliationFilters((prev) => ({ ...prev, status: value, page: 0 }))
                }
              >
                <SelectTrigger className="w-full lg:w-[180px]">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  {reconciliationStatusOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={reconciliationFilters.reason}
                onValueChange={(value) =>
                  setReconciliationFilters((prev) => ({ ...prev, reason: value, page: 0 }))
                }
              >
                <SelectTrigger className="w-full lg:w-[220px]">
                  <SelectValue placeholder="Lý do" />
                </SelectTrigger>
                <SelectContent>
                  {reconciliationReasonOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <div className="grid gap-4 xl:grid-cols-[1.35fr_0.95fr]">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <BadgeAlert className="size-4" />
                  Hàng chờ đối soát
                </CardTitle>
                <CardDescription>
                  Các webhook SePay chưa thể auto-confirm order.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                {reconciliationLoading ? (
                  <div className="space-y-3 p-4">
                    {Array.from({ length: 6 }).map((_, index) => (
                      <Skeleton key={index} className="h-14 w-full rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Thời gian</TableHead>
                            <TableHead>Transaction</TableHead>
                            <TableHead>Số tiền</TableHead>
                            <TableHead>Lý do</TableHead>
                            <TableHead>Trạng thái</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reconciliations.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={5} className="h-28 text-center text-sm text-muted-foreground">
                                Không có khoản tiền nào trong hàng chờ.
                              </TableCell>
                            </TableRow>
                          ) : (
                            reconciliations.map((record) => {
                              const statusMeta = reconciliationStatusMeta[record.status] || {
                                label: record.status,
                                className: "",
                              };
                              return (
                                <TableRow
                                  key={record.id}
                                  onClick={() => handleSelectRecord(record)}
                                  className={selectedRecord?.id === record.id ? "bg-muted/40" : "cursor-pointer"}
                                >
                                  <TableCell className="text-xs text-muted-foreground">
                                    {formatDate(record.createdAt)}
                                  </TableCell>
                                  <TableCell>
                                    <div className="space-y-1">
                                      <p className="font-mono text-xs font-medium">{record.transactionRef}</p>
                                      <p className="text-xs text-muted-foreground">{record.paymentCode || "Không có code"}</p>
                                    </div>
                                  </TableCell>
                                  <TableCell className="font-medium">{formatCurrency(record.transferAmount)}</TableCell>
                                  <TableCell className="text-sm">
                                    {reconciliationReasonMeta[record.reason]?.label || record.reason}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className={statusMeta.className}>
                                      {statusMeta.label}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="flex items-center justify-between border-t px-4 py-3">
                      <p className="text-sm text-muted-foreground">
                        Trang <span className="font-medium">{reconciliationFilters.page + 1}</span> / {reconciliationTotalPages || 1}
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={reconciliationFilters.page === 0 || reconciliationLoading}
                          onClick={() =>
                            setReconciliationFilters((prev) => ({
                              ...prev,
                              page: Math.max(0, prev.page - 1),
                            }))
                          }
                        >
                          Trước
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={reconciliationFilters.page >= reconciliationTotalPages - 1 || reconciliationLoading}
                          onClick={() =>
                            setReconciliationFilters((prev) => ({
                              ...prev,
                              page: prev.page + 1,
                            }))
                          }
                        >
                          Sau
                        </Button>
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock3 className="size-4" />
                  Chi tiết đối soát
                </CardTitle>
                <CardDescription>
                  Chọn một dòng ở bảng bên trái để xem và xử lý.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!selectedRecord ? (
                  <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
                    Chưa có khoản tiền nào được chọn.
                  </div>
                ) : (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <InfoItem label="Transaction ref" value={selectedRecord.transactionRef} mono />
                      <InfoItem label="Reference code" value={selectedRecord.referenceCode} />
                      <InfoItem label="Số tiền" value={formatCurrency(selectedRecord.transferAmount)} />
                      <InfoItem label="Mã thanh toán" value={selectedRecord.paymentCode || "Không có"} mono />
                      <InfoItem label="Gateway" value={selectedRecord.gateway || "—"} />
                      <InfoItem label="Số tài khoản" value={selectedRecord.accountNumber || "—"} mono />
                    </div>

                    <div className="rounded-xl border bg-muted/20 p-3 text-sm">
                      <p className="mb-1 font-medium">Nội dung chuyển khoản</p>
                      <p className="text-muted-foreground">{selectedRecord.content || "Không có nội dung"}</p>
                    </div>

                    <div className="rounded-xl border bg-muted/20 p-3 text-sm">
                      <p className="mb-1 font-medium">Raw payload</p>
                      <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-all text-xs text-muted-foreground">
                        {selectedRecord.rawPayload || "Không có payload"}
                      </pre>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Mã đơn hàng cần gán</label>
                      <Input
                        value={orderCode}
                        onChange={(event) => setOrderCode(event.target.value)}
                        placeholder="ORD..."
                        disabled={selectedRecord.status !== "OPEN"}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Ghi chú xử lý</label>
                      <Textarea
                        value={resolutionNote}
                        onChange={(event) => setResolutionNote(event.target.value)}
                        placeholder="Ghi lại lý do match tay hoặc bỏ qua"
                        disabled={selectedRecord.status !== "OPEN"}
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={handleMatch}
                        disabled={selectedRecord.status !== "OPEN" || submitting}
                      >
                        <CheckCircle2 className="size-4" />
                        Gán vào đơn hàng
                      </Button>
                      <Button
                        variant="outline"
                        onClick={handleIgnore}
                        disabled={selectedRecord.status !== "OPEN" || submitting}
                      >
                        Bỏ qua
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card>
            <CardContent className="flex flex-col gap-3 pt-6 lg:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={transactionFilters.keyword}
                  onChange={(event) =>
                    setTransactionFilters((prev) => ({
                      ...prev,
                      keyword: event.target.value,
                      page: 0,
                    }))
                  }
                  placeholder="Tìm theo order code hoặc transaction ref..."
                  className="pl-9"
                />
              </div>
              <Select
                value={transactionFilters.paymentMethod}
                onValueChange={(value) =>
                  setTransactionFilters((prev) => ({ ...prev, paymentMethod: value, page: 0 }))
                }
              >
                <SelectTrigger className="w-full lg:w-[180px]">
                  <SelectValue placeholder="Phương thức" />
                </SelectTrigger>
                <SelectContent>
                  {transactionMethodOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={transactionFilters.status}
                onValueChange={(value) =>
                  setTransactionFilters((prev) => ({ ...prev, status: value, page: 0 }))
                }
              >
                <SelectTrigger className="w-full lg:w-[180px]">
                  <SelectValue placeholder="Trạng thái" />
                </SelectTrigger>
                <SelectContent>
                  {transactionStatusOptions.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BanknoteArrowDown className="size-4" />
                Giao dịch đã ghi nhận
              </CardTitle>
              <CardDescription>
                Dữ liệu từ bảng payment transactions, tách riêng khỏi order list.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {transactionLoading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} className="h-14 w-full rounded-lg" />
                  ))}
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Thời gian</TableHead>
                          <TableHead>Order</TableHead>
                          <TableHead>Transaction</TableHead>
                          <TableHead>Số tiền</TableHead>
                          <TableHead>Phương thức</TableHead>
                          <TableHead>Trạng thái</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {transactions.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="h-28 text-center text-sm text-muted-foreground">
                              Chưa có payment transaction nào theo bộ lọc hiện tại.
                            </TableCell>
                          </TableRow>
                        ) : (
                          transactions.map((transaction) => {
                            const meta = transactionStatusMeta[transaction.status] || {
                              label: transaction.status,
                              className: "",
                            };

                            return (
                              <TableRow key={transaction.id}>
                                <TableCell className="text-xs text-muted-foreground">
                                  {formatDate(transaction.createdAt || transaction.paymentTime)}
                                </TableCell>
                                <TableCell className="font-mono text-xs font-medium">
                                  {transaction.orderCode}
                                </TableCell>
                                <TableCell>
                                  <div className="space-y-1">
                                    <p className="font-mono text-xs">{transaction.transactionRef}</p>
                                    <p className="text-xs text-muted-foreground">{transaction.gatewayResponseCode || "—"}</p>
                                  </div>
                                </TableCell>
                                <TableCell className="font-medium">{formatCurrency(transaction.amount)}</TableCell>
                                <TableCell>{transaction.paymentMethod}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className={meta.className}>
                                    {meta.label}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  <div className="flex items-center justify-between border-t px-4 py-3">
                    <p className="text-sm text-muted-foreground">
                      Trang <span className="font-medium">{transactionFilters.page + 1}</span> / {transactionTotalPages || 1}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={transactionFilters.page === 0 || transactionLoading}
                        onClick={() =>
                          setTransactionFilters((prev) => ({
                            ...prev,
                            page: Math.max(0, prev.page - 1),
                          }))
                        }
                      >
                        Trước
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={transactionFilters.page >= transactionTotalPages - 1 || transactionLoading}
                        onClick={() =>
                          setTransactionFilters((prev) => ({
                            ...prev,
                            page: prev.page + 1,
                          }))
                        }
                      >
                        Sau
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoItem({ label, value, mono = false }) {
  return (
    <div className="rounded-xl border bg-muted/20 p-3">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={mono ? "font-mono text-sm font-medium" : "text-sm font-medium"}>{value || "—"}</p>
    </div>
  );
}
