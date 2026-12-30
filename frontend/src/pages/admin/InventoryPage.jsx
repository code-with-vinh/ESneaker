import { useEffect, useState, useRef } from "react";
import {
  importStock,
  exportStock,
  adjustStock,
  getLowStock,
} from "@/services/inventoryApi";
import {
  getAllVariants,
  exportStockExcel,
  importStockExcel,
} from "@/services/variantApi";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PackagePlus,
  PackageMinus,
  RefreshCcw,
  AlertTriangle,
  FileDown,
  FileUp,
  Loader2,
  Warehouse,
  Search,
  SlidersHorizontal,
  TrendingDown,
  BoxesIcon,
  ShieldAlert,
  ClipboardEdit,
  CheckCircle2,
  XCircle,
  Upload,
  FileSpreadsheet,
  Lock,
} from "lucide-react";
import { saveAs } from "file-saver";
import { read, utils } from "xlsx";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronDown } from "lucide-react";

// ─── Stats Card ──────────────────────────────────────────────────────────────
function StatCard({ title, value, icon: Icon, color, sub }) {
  return (
    <Card
      className={`border-l-4 ${color} shadow-sm hover:shadow-md transition-shadow`}
    >
      <CardContent className="p-5 flex items-center gap-4">
        <div
          className={`p-3 rounded-xl bg-opacity-10 ${color.replace("border-l-", "bg-").replace("-500", "-100")}`}
        >
          <Icon className={`size-6 ${color.replace("border-l-", "text-")}`} />
        </div>
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Stock Badge ─────────────────────────────────────────────────────────────
const LOW_STOCK_THRESHOLD = 10;

function StockBadge({ qty }) {
  if (qty === 0)
    return (
      <Badge variant="destructive" className="gap-1">
        <XCircle className="size-3" /> Hết hàng
      </Badge>
    );
  if (qty < LOW_STOCK_THRESHOLD)
    return (
      <Badge className="bg-amber-100 text-amber-800 border-amber-300 gap-1">
        <AlertTriangle className="size-3" /> Sắp hết ({qty})
      </Badge>
    );
  return (
    <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 gap-1">
      <CheckCircle2 className="size-3" /> Còn hàng ({qty})
    </Badge>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function InventoryPage() {
  const [lowStockItems, setLowStockItems] = useState([]);
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const size = 10;

  // Stock action form
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [openDialog, setOpenDialog] = useState(null); // "IMPORT" | "EXPORT" | "ADJUST"
  const [isVariantLocked, setIsVariantLocked] = useState(false);

  // Excel
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [isImportingExcel, setIsImportingExcel] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [importMode, setImportMode] = useState("ADJUST"); // "IMPORT" | "EXPORT" | "ADJUST"
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const fileInputRef = useRef(null);

  const importModeMeta = {
    IMPORT: {
      label: "Nhập hàng loạt (+)",
      description: "Tải file lên để cộng thêm số lượng vào tồn kho hiện tại.",
      color: "text-indigo-700",
      badgeClass: "bg-indigo-100 text-indigo-700 border-indigo-300",
      btnClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
    },
    EXPORT: {
      label: "Xuất hàng loạt (−)",
      description: "Tải file lên để trừ bớt số lượng khỏi tồn kho hiện tại.",
      color: "text-rose-700",
      badgeClass: "bg-rose-100 text-rose-700 border-rose-300",
      btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
    },
    ADJUST: {
      label: "Kiểm kê định kỳ (=)",
      description:
        "Tải file lên để chốt lại số tồn kho thực tế (ghi đè toàn bộ).",
      color: "text-amber-700",
      badgeClass: "bg-amber-100 text-amber-700 border-amber-300",
      btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
    },
  };

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchData = async () => {
    setLoading(true);
    try {
      const [lowStock, allVariants] = await Promise.all([
        getLowStock(LOW_STOCK_THRESHOLD),
        getAllVariants(page, size, search, filterStatus),
      ]);
      setLowStockItems(lowStock || []);
      setVariants(allVariants.content || []);
      setTotalPages(allVariants.totalPages || 0);
      setTotalElements(allVariants.totalElements || 0);
    } catch (error) {
      console.error("Failed to fetch inventory data:", error);
      toast.error("Không thể tải dữ liệu kho");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
    return () => clearTimeout(timer);
  }, [page, search, filterStatus]);

  useEffect(() => {
    setPage(0);
  }, [search, filterStatus]);

  // ── Stock Actions ──────────────────────────────────────────────────────────
  const handleStockAction = async (actionType) => {
    if (!selectedVariantId || !quantity || parseInt(quantity) <= 0) {
      toast.warning("Vui lòng chọn sản phẩm và nhập số lượng hợp lệ");
      return;
    }
    setIsSubmitting(true);
    try {
      if (actionType === "IMPORT") {
        await importStock({
          variantId: parseInt(selectedVariantId),
          quantity: parseInt(quantity)
        });
      } else if (actionType === "EXPORT") {
        await exportStock({
          variantId: parseInt(selectedVariantId),
          quantity: parseInt(quantity)
        });
      } else if (actionType === "ADJUST") {
        await adjustStock({
          variantId: parseInt(selectedVariantId),
          newStock: parseInt(quantity)
        });
      }

      toast.success("Thực hiện thành công!");
      setOpenDialog(null);
      setSelectedVariantId("");
      setQuantity("");
      setIsVariantLocked(false);
      fetchData();
    } catch (error) {
      toast.error(error?.response?.data?.message || "Thực hiện thất bại");
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Excel Preview Parser ─────────────────────────────────────────────────
  const parseExcelPreview = (file, mode) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const workbook = read(e.target.result, { type: "array" });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const raw = utils.sheet_to_json(sheet, { header: 1, defval: "" });
        const rows = raw
          .slice(1)
          .map((r) => {
            const productName = String(r[0] ?? "").trim();
            const sku = String(r[1] ?? "").trim();
            const size = String(r[2] ?? "").trim();
            const color = String(r[3] ?? "").trim();
            const qty = parseInt(String(r[4] ?? "0")) || 0;
            if (!sku) return null;
            const variant = variants.find((v) => v.sku === sku);
            const currentStock = variant?.stockQuantity ?? null;
            let projectedStock = null;
            let status = "ok";
            if (variant && currentStock !== null) {
              if (mode === "IMPORT") {
                projectedStock = currentStock + qty;
              } else if (mode === "EXPORT") {
                if (currentStock < qty) {
                  status = "skip";
                } else {
                  projectedStock = currentStock - qty;
                }
              } else {
                projectedStock = qty; // ADJUST
              }
              if (status !== "skip" && projectedStock !== null) {
                if (projectedStock === 0) status = "danger";
                else if (projectedStock < LOW_STOCK_THRESHOLD)
                  status = "warning";
              }
            } else {
              status = "notfound";
            }
            return {
              productName,
              sku,
              size,
              color,
              qty,
              currentStock,
              projectedStock,
              status,
            };
          })
          .filter(Boolean);
        setPreviewRows(rows);
      } catch {
        setPreviewRows([]);
        toast.error("Không thể đọc file Excel");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // ── Excel Export ───────────────────────────────────────────────────────────
  const handleExportExcel = async () => {
    setIsExportingExcel(true);
    try {
      const blob = await exportStockExcel();
      const fileName = `TonKho_ESneaker_${new Date().toISOString().split("T")[0]}.xlsx`;
      saveAs(blob, fileName);
      toast.success("Đã xuất file Excel thành công!");
    } catch (error) {
      toast.error("Lỗi khi xuất file Excel");
    } finally {
      setIsExportingExcel(false);
    }
  };

  // ── Excel Import ───────────────────────────────────────────────────────────
  const handleImportExcel = async () => {
    if (!selectedFile) {
      toast.warning("Vui lòng chọn file Excel");
      return;
    }
    setIsImportingExcel(true);
    try {
      await importStockExcel(selectedFile, importMode);
      toast.success("Thực hiện thành công!");
      setImportDialogOpen(false);
      setSelectedFile(null);
      setPreviewRows([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchData();
    } catch (error) {
      toast.error(error?.response?.data || "Lỗi khi nhập file Excel");
    } finally {
      setIsImportingExcel(false);
    }
  };

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalVariants = totalElements;
  const outOfStock = variants.filter((v) => v.stockQuantity === 0).length;
  const lowStock = variants.filter(
    (v) => v.stockQuantity > 0 && v.stockQuantity < LOW_STOCK_THRESHOLD,
  ).length;
  const totalStock = variants.reduce(
    (sum, v) => sum + (v.stockQuantity || 0),
    0,
  );

  // ── Dialog Action Label ────────────────────────────────────────────────────
  const dialogMeta = {
    IMPORT: {
      title: "Nhập kho",
      icon: PackagePlus,
      color: "text-indigo-600",
      btnClass: "bg-indigo-600 hover:bg-indigo-700 text-white",
      label: "Số lượng nhập",
    },
    EXPORT: {
      title: "Xuất kho",
      icon: PackageMinus,
      color: "text-rose-600",
      btnClass: "bg-rose-600 hover:bg-rose-700 text-white",
      label: "Số lượng xuất",
    },
    ADJUST: {
      title: "Điều chỉnh tồn kho",
      icon: ClipboardEdit,
      color: "text-amber-600",
      btnClass: "bg-amber-600 hover:bg-amber-700 text-white",
      label: "Tồn kho mới",
    },
  };

  return (
    <div className="space-y-6 p-1">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-slate-800">
            <Warehouse className="size-7 text-indigo-600" /> Quản lý tồn kho
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Theo dõi, nhập xuất và điều chỉnh số lượng sản phẩm trong kho
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            disabled={loading}
          >
            <RefreshCcw
              className={`mr-2 size-4 ${loading ? "animate-spin" : ""}`}
            />
            Làm mới
          </Button>

          {/* Export Excel */}
          <Button
            variant="outline"
            size="sm"
            className="border-emerald-300 text-emerald-700 hover:bg-emerald-50"
            onClick={handleExportExcel}
            disabled={isExportingExcel}
          >
            {isExportingExcel ? (
              <Loader2 className="mr-2 size-4 animate-spin" />
            ) : (
              <FileDown className="mr-2 size-4" />
            )}
            Xuất Excel
          </Button>

          {/* Excel Bulk Operations Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex items-center gap-1 h-8 px-3 text-sm rounded-md border border-violet-300 bg-background text-violet-700 hover:bg-violet-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
              <FileSpreadsheet className="size-4" />
              Thao tác Excel
              <ChevronDown className="size-3.5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="w-64">
              <div className="px-2 py-1.5 text-xs text-muted-foreground font-medium">
                Cập nhật tồn kho hàng loạt
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="gap-2 cursor-pointer"
                onClick={() => {
                  setImportMode("IMPORT");
                  setPreviewRows([]);
                  setSelectedFile(null);
                  setImportDialogOpen(true);
                }}
              >
                <PackagePlus className="size-4 text-indigo-600" />
                <div>
                  <p className="font-medium text-sm">Nhập hàng loạt (+)</p>
                  <p className="text-xs text-muted-foreground">
                    Cộng thêm tồn kho từ file
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 cursor-pointer"
                onClick={() => {
                  setImportMode("EXPORT");
                  setPreviewRows([]);
                  setSelectedFile(null);
                  setImportDialogOpen(true);
                }}
              >
                <PackageMinus className="size-4 text-rose-600" />
                <div>
                  <p className="font-medium text-sm">Xuất hàng loạt (−)</p>
                  <p className="text-xs text-muted-foreground">
                    Trừ bớt tồn kho từ file
                  </p>
                </div>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="gap-2 cursor-pointer"
                onClick={() => {
                  setImportMode("ADJUST");
                  setPreviewRows([]);
                  setSelectedFile(null);
                  setImportDialogOpen(true);
                }}
              >
                <ClipboardEdit className="size-4 text-amber-600" />
                <div>
                  <p className="font-medium text-sm">Kiểm kê định kỳ (=)</p>
                  <p className="text-xs text-muted-foreground">
                    Chốt số tồn kho thực tế
                  </p>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Stock Actions */}
          <Button
            size="sm"
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
            onClick={() => {
              setSelectedVariantId("");
              setIsVariantLocked(false);
              setOpenDialog("IMPORT");
            }}
          >
            <PackagePlus className="mr-2 size-4" /> Nhập kho
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="border-rose-300 text-rose-700 hover:bg-rose-50"
            onClick={() => {
              setSelectedVariantId("");
              setIsVariantLocked(false);
              setOpenDialog("EXPORT");
            }}
          >
            <PackageMinus className="mr-2 size-4" /> Xuất kho
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="border-amber-300 text-amber-700 hover:bg-amber-50"
            onClick={() => {
              setSelectedVariantId("");
              setIsVariantLocked(false);
              setOpenDialog("ADJUST");
            }}
          >
            <ClipboardEdit className="mr-2 size-4" /> Điều chỉnh
          </Button>
        </div>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tổng biến thể"
          value={totalVariants}
          icon={BoxesIcon}
          color="border-l-indigo-500"
          sub={`${variants.length} đang hiển thị (trang này)`}
        />
        <StatCard
          title="Tổng tồn kho"
          value={totalStock.toLocaleString()}
          icon={Warehouse}
          color="border-l-blue-500"
          sub="đơn vị"
        />
        <StatCard
          title="Sắp hết hàng"
          value={lowStock}
          icon={TrendingDown}
          color="border-l-amber-500"
          sub={`< ${LOW_STOCK_THRESHOLD} đơn vị`}
        />
        <StatCard
          title="Hết hàng"
          value={outOfStock}
          icon={ShieldAlert}
          color="border-l-rose-500"
          sub="cần nhập ngay"
        />
      </div>

      {/* ── Low Stock Alert ── */}
      {lowStockItems.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader className="pb-2 pt-4 px-5">
            <CardTitle className="text-sm font-semibold text-amber-800 flex items-center gap-2">
              <AlertTriangle className="size-4" /> Cảnh báo tồn kho thấp (
              {lowStockItems.length} biến thể)
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-4">
            <div className="flex flex-wrap gap-2">
              {lowStockItems.map((item) => (
                <Badge
                  key={item.variantId}
                  className="bg-amber-100 text-amber-800 border border-amber-300 text-xs px-2 py-1"
                >
                  {item.sku} — {item.productName} ({item.color}/{item.size}) ·{" "}
                  {item.stockQuantity} còn lại
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Table ── */}
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <CardTitle className="text-base font-semibold text-slate-700">
              Danh sách biến thể sản phẩm
            </CardTitle>
            <div className="flex gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
                <Input
                  placeholder="Tìm SKU, sản phẩm, màu, size..."
                  className="pl-9 h-9 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="h-9 w-36 text-sm">
                  <SlidersHorizontal className="size-3.5 mr-1.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Tất cả</SelectItem>
                  <SelectItem value="OK">Còn hàng</SelectItem>
                  <SelectItem value="LOW">Sắp hết</SelectItem>
                  <SelectItem value="OUT">Hết hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center h-48 gap-2 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" /> Đang tải dữ liệu...
            </div>
          ) : variants.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
              <BoxesIcon className="size-10 opacity-30" />
              <p className="text-sm">Không tìm thấy biến thể nào</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50 hover:bg-slate-50">
                    <TableHead className="w-16 text-center font-semibold">
                      ID
                    </TableHead>
                    <TableHead className="font-semibold">SKU</TableHead>
                    <TableHead className="font-semibold">Sản phẩm</TableHead>
                    <TableHead className="text-center font-semibold">
                      Màu sắc
                    </TableHead>
                    <TableHead className="text-center font-semibold">
                      Size
                    </TableHead>
                    <TableHead className="text-center font-semibold">
                      Trạng thái kho
                    </TableHead>
                    <TableHead className="text-center font-semibold">
                      Thao tác
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variants.map((v) => (
                    <TableRow
                      key={v.id}
                      className={
                        v.stockQuantity === 0
                          ? "bg-rose-50/40 hover:bg-rose-50"
                          : v.stockQuantity < LOW_STOCK_THRESHOLD
                            ? "bg-amber-50/40 hover:bg-amber-50"
                            : "hover:bg-slate-50/60"
                      }
                    >
                      <TableCell className="text-center text-muted-foreground text-sm">
                        {v.id}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">
                          {v.sku}
                        </span>
                      </TableCell>
                      <TableCell
                        className="max-w-[180px] truncate font-medium text-sm"
                        title={v.productName}
                      >
                        {v.productName}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span
                            className="size-3.5 rounded-full border border-slate-300 inline-block"
                            style={{ background: v.color?.toLowerCase() }}
                          />
                          <span className="text-sm">{v.color}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="outline" className="text-xs">
                          {v.size}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <StockBadge qty={v.stockQuantity} />
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-indigo-600 hover:bg-indigo-50"
                            title="Nhập kho"
                            onClick={() => {
                              setSelectedVariantId(String(v.id));
                              setIsVariantLocked(true);
                              setOpenDialog("IMPORT");
                            }}
                          >
                            <PackagePlus className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-rose-600 hover:bg-rose-50"
                            title="Xuất kho"
                            onClick={() => {
                              setSelectedVariantId(String(v.id));
                              setIsVariantLocked(true);
                              setOpenDialog("EXPORT");
                            }}
                          >
                            <PackageMinus className="size-3.5" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="size-7 text-amber-600 hover:bg-amber-50"
                            title="Điều chỉnh"
                            onClick={() => {
                              setSelectedVariantId(String(v.id));
                              setIsVariantLocked(true);
                              setOpenDialog("ADJUST");
                            }}
                          >
                            <ClipboardEdit className="size-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t text-sm">
            <div className="text-muted-foreground">
              Trang {page + 1} / {totalPages} (Tổng {totalElements} biến thể)
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
              >
                Trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
              >
                Sau
              </Button>
            </div>
          </div>
        )}
        {!loading && totalPages <= 1 && variants.length > 0 && (
          <div className="px-5 py-3 border-t text-xs text-muted-foreground">
            Hiển thị {variants.length} / {totalElements} biến thể
          </div>
        )}
      </Card>

      {/* ── Stock Action Dialog ── */}
      {["IMPORT", "EXPORT", "ADJUST"].map((type) => {
        const meta = dialogMeta[type];
        const ActionIcon = meta.icon;
        return (
          <Dialog
            key={type}
            open={openDialog === type}
            onOpenChange={(v) => {
              if (!v) {
                setOpenDialog(null);
                setSelectedVariantId("");
                setQuantity("");
                setIsVariantLocked(false);
              }
            }}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle
                  className={`flex items-center gap-2 ${meta.color}`}
                >
                  <ActionIcon className="size-5" /> {meta.title}
                </DialogTitle>
                <DialogDescription className="text-sm text-muted-foreground">
                  {type === "IMPORT" &&
                    "Nhập thêm hàng vào kho. Số lượng tồn kho sẽ tăng lên."}
                  {type === "EXPORT" &&
                    "Xuất hàng ra khỏi kho. Số lượng tồn kho sẽ giảm đi."}
                  {type === "ADJUST" &&
                    "Điều chỉnh tồn kho về số lượng chính xác (kiểm kê kho)."}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 pt-1">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    Biến thể sản phẩm
                    {isVariantLocked && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground font-normal">
                        <Lock className="size-3" /> Đã khoá
                      </span>
                    )}
                  </Label>
                  {isVariantLocked ? (
                    <Input
                      readOnly
                      value={(() => {
                        const v = variants.find(
                          (x) => String(x.id) === selectedVariantId,
                        );
                        return v
                          ? `${v.sku} — ${v.productName} (${v.color}/${v.size})`
                          : "";
                      })()}
                      className="bg-slate-50 text-slate-700 cursor-not-allowed font-medium"
                    />
                  ) : (
                    <Select
                      value={selectedVariantId}
                      onValueChange={setSelectedVariantId}
                    >
                      <SelectTrigger className="w-full">
                        {selectedVariantId ? (
                          <span className="text-sm truncate">
                            {(() => {
                              const v = variants.find(
                                (x) => String(x.id) === selectedVariantId,
                              );
                              return v
                                ? `${v.sku} — ${v.productName} (${v.color}/${v.size})`
                                : "Chọn biến thể...";
                            })()}
                          </span>
                        ) : (
                          <SelectValue placeholder="Chọn biến thể..." />
                        )}
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {variants.map((v) => (
                          <SelectItem key={v.id} value={String(v.id)}>
                            <span className="font-mono text-xs mr-2 text-muted-foreground">
                              {v.sku}
                            </span>
                            {v.productName} — {v.color}/{v.size}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>Tồn kho hiện tại</Label>
                  <Input
                    readOnly
                    value={
                      selectedVariantId
                        ? (variants.find(
                            (x) => String(x.id) === selectedVariantId,
                          )?.stockQuantity ?? "")
                        : ""
                    }
                    placeholder="—"
                    className="bg-slate-50 text-muted-foreground cursor-not-allowed"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{meta.label}</Label>
                  <Input
                    type="number"
                    min={type === "ADJUST" ? 0 : 1}
                    placeholder="Nhập số lượng..."
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>

              </div>
              <DialogFooter className="mt-2">
                <Button
                  variant="outline"
                  onClick={() => setOpenDialog(null)}
                  disabled={isSubmitting}
                >
                  Huỷ
                </Button>
                <Button
                  className={meta.btnClass}
                  onClick={() => handleStockAction(type)}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" /> Đang xử
                      lý...
                    </>
                  ) : (
                    <>
                      <ActionIcon className="mr-2 size-4" /> {meta.title}
                    </>
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        );
      })}

      {/* ── Import Excel Dialog ── */}
      <Dialog
        open={importDialogOpen}
        onOpenChange={(open) => {
          setImportDialogOpen(open);
          if (!open) {
            setSelectedFile(null);
            setPreviewRows([]);
          }
        }}
      >
        <DialogContent
          className={previewRows.length > 0 ? "sm:max-w-3xl" : "sm:max-w-md"}
        >
          <DialogHeader>
            <DialogTitle
              className={`flex items-center gap-2 ${importModeMeta[importMode].color}`}
            >
              <FileUp className="size-5" /> {importModeMeta[importMode].label}
            </DialogTitle>
            <DialogDescription>
              {importModeMeta[importMode].description} Định dạng file cần khớp
              với mẫu xuất ra từ hệ thống.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-1">
            {/* Download template hint */}
            <div className="flex items-center justify-between rounded-lg border border-dashed border-blue-200 bg-blue-50/50 p-3 text-sm">
              <span className="text-blue-700">Chưa có file mẫu?</span>
              <Button
                variant="link"
                size="sm"
                className="text-blue-600 h-auto p-0"
                onClick={handleExportExcel}
                disabled={isExportingExcel}
              >
                {isExportingExcel ? (
                  <Loader2 className="mr-1 size-3.5 animate-spin" />
                ) : (
                  <FileDown className="mr-1 size-3.5" />
                )}
                Tải file mẫu
              </Button>
            </div>

            {/* File drop zone */}
            <div
              className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
                selectedFile
                  ? "border-blue-400 bg-blue-50"
                  : "border-slate-200 hover:border-blue-300 hover:bg-blue-50/30"
              }`}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0] || null;
                  setSelectedFile(f);
                  if (f) parseExcelPreview(f, importMode);
                  else setPreviewRows([]);
                }}
              />
              {selectedFile ? (
                <div className="space-y-1">
                  <CheckCircle2 className="size-8 text-blue-500 mx-auto" />
                  <p className="text-sm font-medium text-blue-700">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(selectedFile.size / 1024).toFixed(1)} KB — nhấn để đổi
                    file
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <Upload className="size-8 text-muted-foreground mx-auto opacity-50" />
                  <p className="text-sm text-muted-foreground">
                    Nhấn để chọn file Excel
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Hỗ trợ .xlsx, .xls
                  </p>
                </div>
              )}
            </div>

            {/* ── Preview Table ── */}
            {previewRows.length > 0 &&
              (() => {
                const skipped = previewRows.filter(
                  (r) => r.status === "skip" || r.status === "notfound",
                ).length;
                const ok = previewRows.length - skipped;
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-700">
                        Xem trước thay đổi
                      </p>
                      <div className="flex gap-1.5 text-xs">
                        <span className="rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5 font-medium">
                          {ok} hàng áp dụng
                        </span>
                        {skipped > 0 && (
                          <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 font-medium">
                            {skipped} bỏ qua
                          </span>
                        )}
                      </div>
                    </div>
                    <ScrollArea className="h-56 rounded-lg border border-slate-200">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="border-b">
                            <th className="text-left px-3 py-2 font-semibold text-slate-600">
                              SKU
                            </th>
                            <th className="text-left px-3 py-2 font-semibold text-slate-600">
                              Sản phẩm
                            </th>
                            <th className="text-center px-2 py-2 font-semibold text-slate-600">
                              Size/Màu
                            </th>
                            <th className="text-center px-2 py-2 font-semibold text-slate-600">
                              {importMode === "IMPORT"
                                ? "+ Nhập"
                                : importMode === "EXPORT"
                                  ? "− Xuất"
                                  : "Chốt SL"}
                            </th>
                            <th className="text-center px-2 py-2 font-semibold text-slate-600">
                              Hiện tại
                            </th>
                            <th className="text-center px-2 py-2 font-semibold text-slate-600">
                              Sau khi áp dụng
                            </th>
                            <th className="text-center px-2 py-2 font-semibold text-slate-600">
                              Trạng thái
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {previewRows.map((row, i) => (
                            <tr
                              key={i}
                              className={`border-b last:border-0 ${
                                row.status === "skip" ||
                                row.status === "notfound"
                                  ? "bg-rose-50/60"
                                  : row.status === "danger"
                                    ? "bg-rose-50/40"
                                    : row.status === "warning"
                                      ? "bg-amber-50/40"
                                      : "hover:bg-slate-50/50"
                              }`}
                            >
                              <td className="px-3 py-1.5">
                                <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                                  {row.sku}
                                </span>
                              </td>
                              <td
                                className="px-3 py-1.5 max-w-[130px] truncate"
                                title={row.productName}
                              >
                                {row.productName}
                              </td>
                              <td className="px-2 py-1.5 text-center text-muted-foreground">
                                {row.size}/{row.color}
                              </td>
                              <td
                                className={`px-2 py-1.5 text-center font-semibold ${
                                  importMode === "IMPORT"
                                    ? "text-indigo-600"
                                    : importMode === "EXPORT"
                                      ? "text-rose-600"
                                      : "text-amber-600"
                                }`}
                              >
                                {importMode === "IMPORT"
                                  ? `+${row.qty}`
                                  : importMode === "EXPORT"
                                    ? `-${row.qty}`
                                    : row.qty}
                              </td>
                              <td className="px-2 py-1.5 text-center text-muted-foreground">
                                {row.currentStock ?? (
                                  <span className="text-rose-400">?</span>
                                )}
                              </td>
                              <td className="px-2 py-1.5 text-center font-bold">
                                {row.status === "skip" ||
                                row.status === "notfound" ? (
                                  <span className="text-muted-foreground">
                                    —
                                  </span>
                                ) : (
                                  <span
                                    className={
                                      row.projectedStock === 0
                                        ? "text-rose-600"
                                        : row.projectedStock <
                                            LOW_STOCK_THRESHOLD
                                          ? "text-amber-600"
                                          : "text-emerald-600"
                                    }
                                  >
                                    {row.projectedStock}
                                  </span>
                                )}
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                {row.status === "ok" && (
                                  <span className="rounded-full bg-emerald-100 text-emerald-700 px-2 py-0.5">
                                    OK
                                  </span>
                                )}
                                {row.status === "warning" && (
                                  <span className="rounded-full bg-amber-100 text-amber-700 px-2 py-0.5">
                                    Sắp hết
                                  </span>
                                )}
                                {row.status === "danger" && (
                                  <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5">
                                    Hết hàng
                                  </span>
                                )}
                                {row.status === "skip" && (
                                  <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5">
                                    Không đủ
                                  </span>
                                )}
                                {row.status === "notfound" && (
                                  <span className="rounded-full bg-slate-100 text-slate-500 px-2 py-0.5">
                                    Không tìm thấy
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </ScrollArea>
                  </div>
                );
              })()}
          </div>
          <DialogFooter className="mt-2">
            <Button
              variant="outline"
              onClick={() => {
                setImportDialogOpen(false);
                setSelectedFile(null);
                setPreviewRows([]);
              }}
              disabled={isImportingExcel}
            >
              Huỷ
            </Button>
            <Button
              className={importModeMeta[importMode].btnClass}
              onClick={handleImportExcel}
              disabled={!selectedFile || isImportingExcel}
            >
              {isImportingExcel ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" /> Đang xử lý...
                </>
              ) : (
                <>
                  <FileUp className="mr-2 size-4" /> Xác nhận
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
