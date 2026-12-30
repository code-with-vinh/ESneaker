import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ProductHeader({ onAddProduct }) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sản phẩm</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Quản lý kho hàng, giá cả và thông tin sản phẩm.
        </p>
      </div>
      <Button className="shrink-0 gap-2" onClick={onAddProduct}>
        <Plus className="size-4" /> Thêm sản phẩm
      </Button>
    </div>
  );
}
