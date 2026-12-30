import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Loader2, ImageIcon } from "lucide-react";
import brandApi from "@/services/brandApi";
import categoryApi from "@/services/categoryApi";
import apiClient from "@/services/apiClient";

export function ProductModal({ isOpen, onClose, product, onSave, isLoading }) {
  const [formData, setFormData] = useState({
    name: product?.name || "",
    price: product?.price || "",
    description: product?.description || "",
    brandId: product?.brandId || "",
    categoryId: product?.categoryId || "",
    thumbnail: product?.thumbnail || "",
    variants: product?.variants || []
  });

  const [lstImage, setLstImage] = useState([]);

  const [isUploading, setIsUploading] = useState(false);

  // Fetch brands & categories for dropdowns
  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: brandApi.getAllBrands,
    staleTime: 5 * 60 * 1000,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: categoryApi.getAllCategories,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (product) {
      setFormData({
        name: product.name || "",
        price: product.price || "",
        description: product.description || "",
        brandId: product.brandId || "",
        categoryId: product.categoryId || "",
        thumbnail: product.thumbnail || "",
        variants: product.variants || []
      });
    } else {
      setFormData({
        name: "",
        price: "",
        description: "",
        brandId: "",
        categoryId: "",
        thumbnail: "",
        variants: []
      });
    }
  }, [product]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const uploadData = new FormData();
      uploadData.append("file", file);
      const response = await apiClient.post("/images/upload", uploadData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const fileUrl = response.data.fileUrl;
      setFormData((prev) => ({ ...prev, thumbnail: fileUrl }));
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Upload ảnh thất bại. Vui lòng thử lại.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);

    try {
      const uploadData = new FormData();
      uploadData.append("file", file);

      const response = await apiClient.post("/images/upload", uploadData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const fileUrl = response.data.fileUrl;

      setLstImage((prev) => [
        ...prev,
        {
          url: fileUrl,
          productId: null
        }
      ]);

    } catch (err) {
      console.error(err);
      alert("Upload ảnh thất bại");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddVariant = () => {
    setFormData((prev) => ({
      ...prev,
      variants: [...prev.variants, { id: null, size: "", color: "#000000", stock: 0, sku: "" }]
    }));
  };

  const handleVariantChange = (index, field, value) => {
    setFormData((prev) => {
      const newVariants = [...prev.variants];
      newVariants[index] = { ...newVariants[index], [field]: value };
      return { ...prev, variants: newVariants };
    });
  };

  const handleRemoveVariant = (index) => {
    setFormData((prev) => ({
      ...prev,
      variants: prev.variants.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    try {
      const responseProduct = await onSave(formData);
      console.log(responseProduct);
      const productId = responseProduct.id
      // map images with productId
      const imagesPayload = lstImage.map((img) => ({
        url: img.url,
        productId: productId
      }));

      // save images
      if (imagesPayload.length > 0) {
        await apiClient.post(
          "products/save-images/batch",
          imagesPayload
        );
      }
      onClose();
    } catch (err) {
      console.error(err);
      alert("Lưu sản phẩm thất bại");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Sửa sản phẩm" : "Thêm sản phẩm"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="name">Tên sản phẩm</Label>
            <Input
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="price">Giá</Label>
            <Input
              id="price"
              name="price"
              type="number"
              value={formData.price}
              onChange={handleChange}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="description">Mô tả sản phẩm</Label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={3}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring resize-none"
              placeholder="Nhập mô tả sản phẩm..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="brandId">Thương hiệu</Label>
              <select
                id="brandId"
                name="brandId"
                value={formData.brandId}
                onChange={handleChange}
                required
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">-- Chọn thương hiệu --</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>
                    {brand.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="categoryId">Danh mục</Label>
              <select
                id="categoryId"
                name="categoryId"
                value={formData.categoryId}
                onChange={handleChange}
                required
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">-- Chọn danh mục --</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="file">Ảnh thumbnail</Label>
            <Input
              id="file"
              name="file"
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              disabled={isUploading}
            />
            {isUploading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Đang tải ảnh lên...
              </div>
            )}
            {formData.thumbnail && !isUploading && (
              <div className="flex items-center gap-3 p-2 border rounded-lg bg-muted/20">
                <img
                  src={formData.thumbnail}
                  alt="Preview"
                  className="size-16 rounded-md object-cover border"
                />
                <span className="text-xs text-muted-foreground truncate flex-1">{formData.thumbnail}</span>
              </div>
            )}
          </div>

          <div>
            <Label htmlFor="file">Hình ảnh (Tuỳ chọn)</Label>
            <Input
              type="file"
              accept="image/*"
              onChange={handleAddImage}
            />
          </div>
          {lstImage.length > 0 && (
            <div className="grid grid-cols-4 gap-3">
              {lstImage.map((img, index) => (
                <div key={index} className="relative">
                  <img
                    src={img.url}
                    className="w-full h-20 object-cover rounded border"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setLstImage(lstImage.filter((_, i) => i !== index))
                    }
                    className="absolute top-1 right-1 bg-white rounded-full p-1 shadow"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Variables Section */}
          <div className="space-y-4 pt-4 border-t">
            <div className="flex items-center justify-between">
              <Label className="text-base font-semibold">Biến thể hệ thống</Label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddVariant}>
                <Plus className="size-4 mr-2" />
                Thêm biến thể
              </Button>
            </div>
            {formData.variants.length === 0 ? (
              <p className="text-sm text-muted-foreground italic text-center py-4">Chưa có biến thể nào</p>
            ) : (
              <div className="space-y-3">
                {formData.variants.map((variant, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 border rounded-lg bg-muted/20">
                    <div className="grid grid-cols-4 gap-3 flex-1">
                      <div className="space-y-1">
                        <Label className="text-xs">Mã màu (Hex)</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            value={variant.color || "#000000"}
                            onChange={(e) => handleVariantChange(index, "color", e.target.value)}
                            className="w-8 h-8 p-0 border-0"
                          />
                          <Input
                            value={variant.color || "#000000"}
                            onChange={(e) => handleVariantChange(index, "color", e.target.value)}
                            className="h-8 text-sm"
                            required
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Size</Label>
                        <Input
                          value={variant.size}
                          onChange={(e) => handleVariantChange(index, "size", e.target.value)}
                          className="h-8 text-sm"
                          required
                          placeholder="VD: 42"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Tồn kho</Label>
                        <Input
                          type="number"
                          value={variant.stock !== undefined ? variant.stock : variant.stockQuantity}
                          onChange={(e) => handleVariantChange(index, "stock", parseInt(e.target.value))}
                          className="h-8 text-sm"
                          min="0"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">SKU</Label>
                        <Input
                          value={variant.sku || ""}
                          onChange={(e) => handleVariantChange(index, "sku", e.target.value)}
                          className="h-8 text-sm"
                          placeholder="Tự động"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => handleRemoveVariant(index)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Hủy</Button>
            </DialogClose>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Đang lưu..." : "Lưu"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
