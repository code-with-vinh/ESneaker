import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BrandHeader } from "./components/BrandHeader";
import { BrandTable } from "./components/BrandTable";
import { BrandModal } from "./components/BrandModal";
import brandApi from "@/services/brandApi";

export default function BrandManagementPage() {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);

  // Fetch all brands
  const { data: brands = [], isLoading } = useQuery({
    queryKey: ["adminBrands"],
    queryFn: brandApi.getAllBrands,
  });

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data) => brandApi.createBrand(data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBrands"]);
      toast.success("Thêm thương hiệu thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi thêm thương hiệu");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => brandApi.updateBrand(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBrands"]);
      toast.success("Cập nhật thương hiệu thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi cập nhật thương hiệu");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => brandApi.deleteBrand(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["adminBrands"]);
      toast.success("Xóa thương hiệu thành công!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Lỗi khi xóa thương hiệu");
    },
  });

  // Handlers
  const handleAddBrand = () => {
    setEditingBrand(null);
    setIsModalOpen(true);
  };

  const handleEditBrand = (brand) => {
    setEditingBrand(brand);
    setIsModalOpen(true);
  };

  const handleDeleteBrand = (brand) => {
    if (window.confirm(`Bạn có chắc muốn xóa thương hiệu "${brand.name}"?`)) {
      deleteMutation.mutate(brand.id);
    }
  };

  const handleSaveBrand = async (formData) => {
    try {
      if (editingBrand) {
        await updateMutation.mutateAsync({ id: editingBrand.id, data: formData });
      } else {
        await createMutation.mutateAsync(formData);
      }
      setIsModalOpen(false);
    } catch (error) {
      // Error handled in mutation
    }
  };

  return (
    <div className="flex flex-col gap-6 p-1">
      <BrandHeader onAddBrand={handleAddBrand} />
      <BrandTable
        brands={brands}
        isLoading={isLoading}
        onEdit={handleEditBrand}
        onDelete={handleDeleteBrand}
      />
      <BrandModal
        isOpen={isModalOpen}
        onClose={setIsModalOpen}
        brand={editingBrand}
        onSave={handleSaveBrand}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </div>
  );
}
