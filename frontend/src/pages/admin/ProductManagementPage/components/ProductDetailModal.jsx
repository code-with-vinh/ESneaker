import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Package, Hash, Box } from "lucide-react";

export function ProductDetailModal({ isOpen, onClose, product }) {
  if (!product) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl flex items-center gap-2">
            <Package className="size-5 text-indigo-500" />
            Chi tiết sản phẩm
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="aspect-square rounded-xl bg-muted/30 border flex items-center justify-center overflow-hidden">
                {product.images?.length > 0 ? (
                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                ) : (
                  <Box className="size-10 text-muted-foreground" />
                )}
              </div>
            </div>
            
            <div className="space-y-4">
              <div>
                <h3 className="text-2xl font-bold">{product.name}</h3>
                <div className="flex items-center gap-2 mt-2">
                  <Badge variant="secondary">{product.categoryName || "N/A"}</Badge>
                  <Badge variant="outline">{product.brandName || "N/A"}</Badge>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <p className="text-sm text-muted-foreground">Giá bán</p>
                  <p className="font-medium text-lg text-indigo-600">{product.price?.toLocaleString()} đ</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Trạng thái</p>
                  <Badge variant={product.status === "ACTIVE" ? "default" : "secondary"}>
                    {product.status || "N/A"}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-6 border-t">
            <h4 className="font-semibold text-lg flex items-center gap-2">
              <Hash className="size-4" /> Bảng phân loại (Biến thể)
            </h4>
            
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Mã màu</TableHead>
                    <TableHead>Màu sắc</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {product.variants && product.variants.length > 0 ? (
                    product.variants.map((v, i) => (
                      <TableRow key={i}>
                         <TableCell>
                          <div className="flex items-center gap-2">
                            <span 
                              className="size-4 rounded-full border shadow-sm"
                              style={{ backgroundColor: v.color || "#000" }}
                            />
                            <span className="text-sm font-mono">{v.color || "#000000"}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                           {/* Mở rộng: Có thể map mã hex sang tên nếu có */}
                           <span className="text-muted-foreground">Theo mã Hex</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{v.size}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{v.sku}</TableCell>
                        <TableCell className="text-right font-medium">{v.stockQuantity}</TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center py-4 text-muted-foreground">
                        Sản phẩm này chưa có biến thể nào
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>

        <DialogFooter>
          <DialogClose render={<Button variant="outline">Đóng</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
