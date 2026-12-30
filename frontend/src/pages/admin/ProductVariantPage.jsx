import { useEffect, useState, useMemo } from "react";
import {
  getAllVariants,
  updateVariant,
  deleteVariant,
  createVariant,
} from "@/services/variantApi";
import { getAllProducts } from "@/services/productApi";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Settings2, Trash2, Edit, Box, Hash, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ProductVariantPage() {
  const [variants, setVariants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const size = 10;
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newVariant, setNewVariant] = useState({
    productId: "",
    sku: "",
    color: "",
    size: "",
    stockQuantity: 0,
  });
  const [products, setProducts] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchProducts = async () => {
    try {
      const data = await getAllProducts();
      if (Array.isArray(data)) {
        setProducts(data);
      } else if (data && Array.isArray(data.content)) {
        setProducts(data.content);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
    }
  };
  const fetchVariants = async () => {
    setLoading(true);
    try {
      const data = await getAllVariants(page, size, search);
      setVariants(data.content || []);
      setTotalPages(data.totalPages || 0);
    } catch (error) {
      console.error("Failed to fetch variants:", error);
      toast.error("Không thể tải danh sách biến thể");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVariants();
    }, 500);
    return () => clearTimeout(timer);
  }, [page, search]);

  useEffect(() => {
    setPage(0);
  }, [search]);

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleDelete = async (id) => {
    if (window.confirm("Bạn có chắc muốn xóa biến thể này?")) {
      try {
        await deleteVariant(id);
        toast.success("Đã xóa biến thể");
        fetchVariants();
      } catch (error) {
        toast.error(
          "Xóa thất bại. Biến thể này có thể đang được sử dụng trong đơn hàng.",
        );
      }
    }
  };

  const handleEditOpen = (variant) => {
    setEditingVariant({ ...variant });
    setIsEditOpen(true);
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await updateVariant(editingVariant.id, {
        size: editingVariant.size,
        color: editingVariant.color,
        stockQuantity: parseInt(editingVariant.stockQuantity),
      });
      toast.success("Cập nhật biến thể thành công");
      setIsEditOpen(false);
      fetchVariants();
    } catch (error) {
      toast.error(error.response?.data?.message || "Cập nhật thất bại");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!newVariant.productId) {
      toast.error("Vui lòng chọn sản phẩm");
      return;
    }
    setIsSubmitting(true);
    try {
      await createVariant({
        ...newVariant,
        stockQuantity: parseInt(newVariant.stockQuantity),
        productId: parseInt(newVariant.productId),
      });
      toast.success("Thêm biến thể thành công");
      setIsAddOpen(false);
      setNewVariant({
        productId: "",
        sku: "",
        color: "",
        size: "",
        stockQuantity: 0,
      });
      fetchVariants();
    } catch (error) {
      toast.error(error.response?.data?.message || "Thêm thất bại");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Settings2 className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Quản lý Biến thể
            </h1>
            <p className="text-sm text-muted-foreground">
              Quản lý SKU, kích thước và màu sắc sản phẩm
            </p>
          </div>
        </div>
        <Button
          onClick={() => setIsAddOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20"
        >
          <Plus className="mr-2 size-4" />
          Thêm Biến thể
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Tìm theo sản phẩm, SKU, màu sắc, size..."
            className="pl-9 bg-background/50 border-muted"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <Card className="border-muted/50 overflow-hidden">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/30">
                <TableRow>
                  <TableHead className="w-[80px] text-center">STT</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Màu sắc</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Tồn kho</TableHead>
                  <TableHead className="text-right">Hành động</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : variants.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="h-32 text-center text-muted-foreground"
                    >
                      Không tìm thấy biến thể nào.
                    </TableCell>
                  </TableRow>
                ) : (
                  <AnimatePresence>
                    {variants.map((variant, idx) => (
                      <motion.tr
                        key={variant.id || `variant-${idx}`}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                        className="group hover:bg-muted/20 border-b last:border-0"
                      >
                        <TableCell className="font-medium text-muted-foreground text-center">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Hash className="size-4 text-muted-foreground" />
                            <span className="font-medium">
                              {variant.sku || "N/A"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Box className="size-4 text-indigo-500" />
                            <span className="font-medium">
                              {variant.productName}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <span
                              className="size-3.5 rounded-full border border-slate-300 inline-block flex-shrink-0"
                              style={{
                                background: variant.color?.toLowerCase(),
                              }}
                            />
                            <span>{variant.color}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="font-semibold">
                            {variant.size}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`font-medium ${variant.stockQuantity < 10 ? "text-red-500" : ""}`}
                          >
                            {variant.stockQuantity}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              onClick={() => handleEditOpen(variant)}
                            >
                              <Edit className="size-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                              onClick={() => handleDelete(variant.id)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                )}
              </TableBody>
            </Table>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t">
              <div className="text-sm text-muted-foreground">
                Trang {page + 1} / {totalPages}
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
        </CardContent>
      </Card>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="size-5 text-indigo-500" />
              Chỉnh sửa Biến thể
            </DialogTitle>
          </DialogHeader>
          {editingVariant && (
            <form onSubmit={handleUpdateSubmit} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Sản phẩm</Label>
                <div className="px-3 py-2 bg-muted/30 rounded-md font-medium">
                  {editingVariant.productName}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input
                    id="sku"
                    value={editingVariant.sku}
                    readOnly
                    className="bg-muted/30"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stock">Tồn kho</Label>
                  <Input
                    id="stock"
                    type="number"
                    value={editingVariant.stockQuantity}
                    onChange={(e) =>
                      setEditingVariant({
                        ...editingVariant,
                        stockQuantity: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="color">Màu sắc</Label>
                  <Input
                    id="color"
                    value={editingVariant.color}
                    onChange={(e) =>
                      setEditingVariant({
                        ...editingVariant,
                        color: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="size">Size</Label>
                  <Input
                    id="size"
                    value={editingVariant.size}
                    onChange={(e) =>
                      setEditingVariant({
                        ...editingVariant,
                        size: e.target.value,
                      })
                    }
                    required
                  />
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsEditOpen(false)}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="size-5 text-indigo-500" />
              Thêm Biến thể Mới
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="product">Sản phẩm</Label>
              <Select
                value={newVariant.productId?.toString()}
                onValueChange={(value) =>
                  setNewVariant({ ...newVariant, productId: value })
                }
              >
                <SelectTrigger id="product" className="w-full">
                  <SelectValue placeholder="Chọn sản phẩm">
                    {newVariant.productId
                      ? products.find(
                          (p) =>
                            p.id.toString() === newVariant.productId.toString(),
                        )?.name
                      : "Chọn sản phẩm"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {products.map((p) => (
                    <SelectItem key={p.id} value={p.id.toString()}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-sku">SKU</Label>
                <Input
                  id="new-sku"
                  placeholder="Ví dụ: NK-BLK-42"
                  value={newVariant.sku}
                  onChange={(e) =>
                    setNewVariant({ ...newVariant, sku: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-stock">Tồn kho</Label>
                <Input
                  id="new-stock"
                  type="number"
                  placeholder="0"
                  value={newVariant.stockQuantity}
                  onChange={(e) =>
                    setNewVariant({
                      ...newVariant,
                      stockQuantity: e.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-color">Màu sắc</Label>
                <Input
                  id="new-color"
                  placeholder="Ví dụ: Đen"
                  value={newVariant.color}
                  onChange={(e) =>
                    setNewVariant({ ...newVariant, color: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-size">Size</Label>
                <Input
                  id="new-size"
                  placeholder="Ví dụ: 42"
                  value={newVariant.size}
                  onChange={(e) =>
                    setNewVariant({ ...newVariant, size: e.target.value })
                  }
                  required
                />
              </div>
            </div>

            <DialogFooter className="pt-4">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsAddOpen(false)}
              >
                Hủy
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Đang xử lý..." : "Tạo biến thể"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
