import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function BrandHeader({ onAddBrand }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Quản lý Thương hiệu</h1>
        <p className="text-muted-foreground text-sm">
          Quản lý danh sách các thương hiệu sản phẩm của bạn.
        </p>
      </div>
      <Button onClick={onAddBrand} className="flex items-center gap-2">
        <Plus className="size-4" />
        Thêm Thương hiệu
      </Button>
    </div>
  );
}
