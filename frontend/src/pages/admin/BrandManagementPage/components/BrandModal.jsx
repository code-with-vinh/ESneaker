import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function BrandModal({ isOpen, onClose, brand, onSave, isLoading }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      logoUrl: "",
    },
  });

  useEffect(() => {
    if (brand) {
      reset({
        name: brand.name || "",
        slug: brand.slug || "",
        description: brand.description || "",
        logoUrl: brand.logoUrl || "",
      });
    } else {
      reset({
        name: "",
        slug: "",
        description: "",
        logoUrl: "",
      });
    }
  }, [brand, reset, isOpen]);

  const onSubmit = (data) => {
    onSave(data);
  };

  return (
    <Dialog open={isOpen} onOpenChange={(val) => onClose(val)}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {brand ? "Cập nhật Thương hiệu" : "Thêm Thương hiệu mới"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Tên Thương hiệu</Label>
            <Input
              id="name"
              placeholder="Nhập tên thương hiệu (VD: Nike, Adidas...)"
              {...register("name", { required: "Tên thương hiệu là bắt buộc" })}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              placeholder="nhan-hieu-slug"
              {...register("slug", { required: "Slug là bắt buộc" })}
            />
            {errors.slug && (
              <p className="text-xs text-destructive">{errors.slug.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="logoUrl">Link Logo (Tùy chọn)</Label>
            <Input
              id="logoUrl"
              placeholder="https://example.com/logo.png"
              {...register("logoUrl")}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Mô tả (Tùy chọn)</Label>
            <textarea
              id="description"
              placeholder="Mô tả về thương hiệu..."
              className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              {...register("description")}
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onClose(false)}
              disabled={isLoading}
            >
              Hủy
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Đang xử lý..." : brand ? "Cập nhật" : "Thêm mới"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
