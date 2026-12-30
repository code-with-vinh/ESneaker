import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ProductHeader } from "./components/ProductHeader";
import { ProductFilters } from "./components/ProductFilters";
import { ProductTable } from "./components/ProductTable";
import { ProductModal } from "./components/ProductModal";
import { ProductDetailModal } from "./components/ProductDetailModal";
import { useProducts } from "./hooks/useProducts";
import productApi from "@/services/productApi";

export default function ProductManagementPage() {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [viewingProduct, setViewingProduct] = useState(null);

  const { data: productsPage, isLoading } = useProducts({ keyword: searchTerm });
  const products = productsPage?.content || [];

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => productApi.createProduct(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminProducts"]);
      toast.success("Thêm sản phẩm thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi thêm sản phẩm");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => productApi.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminProducts"]);
      toast.success("Cập nhật sản phẩm thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi cập nhật sản phẩm");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => productApi.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminProducts"]);
      toast.success("Xóa sản phẩm thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi xóa sản phẩm");
    }
  });

  // Handlers
  const handleAddProduct = () => {
    setEditingProduct(null);
    setIsModalOpen(true);
  };

  const handleViewProduct = (product) => {
    setViewingProduct(product);
    setIsDetailModalOpen(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setIsModalOpen(true);
  };

  const handleDeleteProduct = (product) => {
    if (window.confirm(`Bạn có chắc muốn xóa sản phẩm ${product.name}?`)) {
      deleteMutation.mutate(product.id);
    }
  };

  const handleSaveProduct = async (formData) => {
    const payload = {
      name: formData.name,
      description: formData.description || null,
      price: formData.price,
      brandId: Number(formData.brandId),
      categoryId: Number(formData.categoryId),
      thumbnail: formData.thumbnail || null,
      variants: formData.variants?.map(v => ({
        id: v.id || null,
        size: v.size,
        color: v.color,
        stock: v.stock !== undefined ? v.stock : v.stockQuantity,
        sku: v.sku || null,
      })),
    };

    if (editingProduct) {
      return await updateMutation.mutateAsync({ id: editingProduct.id, data: payload });
    } else {
      return await createMutation.mutateAsync(payload);
    }
  };

  const handleFilterClick = () => {
    // Logic for additional filters if needed
  };

  return (
    <div className="flex flex-col gap-6">
      <ProductHeader onAddProduct={handleAddProduct} />
      <ProductFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        onFilterClick={handleFilterClick}
      />
      <ProductTable 
        products={products} 
        isLoading={isLoading} 
        onView={handleViewProduct}
        onEdit={handleEditProduct}
        onDelete={handleDeleteProduct}
      />
      
      <ProductModal 
        isOpen={isModalOpen}
        onClose={setIsModalOpen}
        product={editingProduct}
        onSave={handleSaveProduct}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
      
      <ProductDetailModal 
        isOpen={isDetailModalOpen}
        onClose={setIsDetailModalOpen}
        product={viewingProduct}
      />
    </div>
  );
}
