import React, { useState, useEffect, useRef } from 'react';
import { getAllUsers, updateUserStatus, updateUser, uploadUserAvatarByAdmin } from '../../services/adminApi';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search, Edit, User } from "lucide-react";
import { toast } from "sonner";

const getRoleConfig = (role) => {
    switch (role) {
        case 'ROLE_ADMIN': return { label: 'Admin', color: 'bg-purple-100 text-purple-800 border-purple-200' };
        case 'ROLE_MANAGER': return { label: 'Manager', color: 'bg-indigo-100 text-indigo-800 border-indigo-200' };
        case 'ROLE_STAFF': return { label: 'Staff', color: 'bg-sky-100 text-sky-800 border-sky-200' };
        case 'ROLE_USER':
        default: return { label: 'User', color: 'bg-green-100 text-green-800 border-green-200' };
    }
};

const UserManagementPage = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    // Filters
    const [searchKeyword, setSearchKeyword] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    
    // Edit Modal
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);
    const [saving, setSaving] = useState(false);
    
    // Avatar Upload
    const fileInputRef = useRef(null);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const params = { page: page, limit: 10 };
            if (searchKeyword.trim()) params.keyword = searchKeyword.trim();
            if (filterRole) params.role = filterRole;
            if (filterStatus) params.status = filterStatus;
            
            const data = await getAllUsers(params);
            setUsers(data.content || []);
            setTotalPages(data.totalPages || 0);
        } catch (error) {
            toast.error('Lỗi tải danh sách người dùng.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchUsers();
        }, 300); // debounce search
        return () => clearTimeout(timeoutId);
    }, [page, searchKeyword, filterRole, filterStatus]);

    const handleSearchChange = (e) => {
        setSearchKeyword(e.target.value);
        setPage(0);
    };

    const handleRoleFilterChange = (val) => {
        setFilterRole(val === "ALL" ? "" : val);
        setPage(0);
    };

    const handleStatusFilterChange = (val) => {
        setFilterStatus(val === "ALL" ? "" : val);
        setPage(0);
    };

    const handleToggleStatus = async (userId, currentStatus) => {
        const newStatus = currentStatus === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
        try {
            // Assuming updateUserStatus expects userId and an object with status, or just userId and newStatus directly
            // Based on the instruction's Code Edit, it suggests `adminApi.updateUserStatus(userId, newStatus);`
            // Given the current import `updateUserStatus`, I'll use that directly.
            await updateUserStatus(userId, { status: newStatus });
            toast.success(`Cập nhật trạng thái người dùng #${userId} thành ${newStatus}.`);
            fetchUsers(); // Reload list
        } catch { 
            toast.error('Lỗi khi cập nhật trạng thái người dùng.');
        }
    };

    const handleEditClick = (user) => {
        setEditingUser({ ...user });
        setEditModalOpen(true);
    };

    const handleAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !editingUser) return;

        const maxSize = 1 * 1024 * 1024; // 1MB
        if (file.size > maxSize) {
            toast.error("Dung lượng file vượt quá 1MB.");
            return;
        }

        const validTypes = ["image/jpeg", "image/png"];
        if (!validTypes.includes(file.type)) {
            toast.error("Định dạng không được hỗ trợ. Chỉ hỗ trợ JPEG, PNG.");
            return;
        }

        setUploadingAvatar(true);
        try {
            const response = await uploadUserAvatarByAdmin(editingUser.id, file);
            setEditingUser(prev => ({ ...prev, avatar: response.avatar }));
            toast.success("Tải lên ảnh đại diện thành công!");
        } catch (error) {
            console.error("Lỗi upload avatar:", error);
            toast.error("Tải lên thất bại. Vui lòng thử lại.");
        } finally {
            setUploadingAvatar(false);
            e.target.value = ""; 
        }
    };

    const handleSaveEdit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await updateUser(editingUser.id, {
                fullName: editingUser.fullName,
                phone: editingUser.phone,
                avatar: editingUser.avatar,
                role: editingUser.role
            });
            toast.success("Cập nhật người dùng thành công!");
            setEditModalOpen(false);
            fetchUsers();
        } catch (error) {
            toast.error("Cập nhật người dùng thất bại.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="p-6 bg-white rounded-lg shadow-md">
            <h2 className="text-2xl font-bold mb-6 text-gray-800">Quản lý Người Dùng</h2>

            {/* Filters */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                    <Input 
                        placeholder="Tìm kiếm theo email, tên..." 
                        value={searchKeyword}
                        onChange={handleSearchChange}
                        className="pl-10 h-10 w-full"
                    />
                </div>
                <div className="w-full md:w-48 shrink-0">
                    <Select value={filterStatus || "ALL"} onValueChange={handleStatusFilterChange}>
                        <SelectTrigger className="w-full h-10 bg-white shadow-sm border-gray-200 hover:bg-gray-50 focus:ring-1 focus:ring-primary transition-all">
                            <SelectValue placeholder="Tất cả trạng thái" />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                            <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                            <SelectItem value="ACTIVE">Đang hoạt động</SelectItem>
                            <SelectItem value="LOCKED">Đã khoá</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="w-full md:w-48 shrink-0">
                    <Select value={filterRole || "ALL"} onValueChange={handleRoleFilterChange}>
                        <SelectTrigger className="w-full h-10 bg-white shadow-sm border-gray-200 hover:bg-gray-50 focus:ring-1 focus:ring-primary transition-all">
                            <SelectValue placeholder="Tất cả vai trò" />
                        </SelectTrigger>
                        <SelectContent className="bg-white">
                            <SelectItem value="ALL">Tất cả vai trò</SelectItem>
                            <SelectItem value="ROLE_ADMIN">Admin</SelectItem>
                            <SelectItem value="ROLE_MANAGER">Manager</SelectItem>
                            <SelectItem value="ROLE_STAFF">Staff</SelectItem>
                            <SelectItem value="ROLE_USER">User</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="min-w-full bg-white border border-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Họ & Tên</th>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Quyền</th>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Trạng thái</th>
                            <th className="px-6 py-3 border-b border-gray-200 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Hành động</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                        {loading ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">Đang tải dữ liệu...</td>
                            </tr>
                        ) : users.length === 0 ? (
                            <tr>
                                <td colSpan="6" className="px-6 py-4 text-center text-sm text-gray-500">Không tìm thấy người dùng nào.</td>
                            </tr>
                        ) : (
                            users.map((user) => (
                                <tr key={user.id} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.id}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{user.fullName}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`px-2.5 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${getRoleConfig(user.role).color}`}>
                                            {getRoleConfig(user.role).label}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${user.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {user.status === 'ACTIVE' ? 'Đang hoạt động' : 'Đã khoá'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <div className="flex items-center gap-2">
                                            {user.role !== 'ROLE_ADMIN' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 gap-1.5 px-3"
                                                    onClick={() => handleEditClick(user)}
                                                >
                                                    <Edit className="size-3.5" />
                                                    Sửa
                                                </Button>
                                            )}
                                            {user.role !== 'ROLE_ADMIN' && (
                                                <button
                                                    onClick={() => handleToggleStatus(user.id, user.status)}
                                                    className={`px-3 py-1.5 rounded text-xs text-white ${user.status === 'ACTIVE' ? 'bg-red-500 hover:bg-red-600' : 'bg-green-500 hover:bg-green-600'}`}
                                                >
                                                    {user.status === 'ACTIVE' ? 'Khoá' : 'Mở khoá'}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Phân trang */}
            {totalPages > 1 && (
                <div className="flex justify-center items-center mt-6 space-x-2">
                    <button 
                        onClick={() => setPage(p => Math.max(0, p - 1))}
                        disabled={page === 0}
                        className="px-4 py-2 border border-gray-300 rounded text-sm bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400"
                    >
                        Trước
                    </button>
                    <span className="text-sm text-gray-600">Trang {page + 1} / {totalPages}</span>
                    <button 
                        onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                        disabled={page === totalPages - 1}
                        className="px-4 py-2 border border-gray-300 rounded text-sm bg-white hover:bg-gray-50 disabled:bg-gray-100 disabled:text-gray-400"
                    >
                        Tiếp
                    </button>
                </div>
            )}
            {/* Edit User Modal */}
            <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <form onSubmit={handleSaveEdit}>
                        <DialogHeader>
                            <DialogTitle>Chỉnh sửa Người dùng</DialogTitle>
                        </DialogHeader>
                        
                        {editingUser && (
                            <div className="grid gap-4 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="email" className="text-right text-sm">Email</Label>
                                    <Input id="email" value={editingUser.email} disabled className="col-span-3 bg-muted" />
                                </div>
                                
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="fullName" className="text-right text-sm">Họ và tên</Label>
                                    <Input 
                                        id="fullName" 
                                        value={editingUser.fullName || ''} 
                                        onChange={(e) => setEditingUser({...editingUser, fullName: e.target.value})} 
                                        className="col-span-3" 
                                        required 
                                    />
                                </div>
                                
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="phone" className="text-right text-sm">SĐT</Label>
                                    <Input 
                                        id="phone" 
                                        value={editingUser.phone || ''} 
                                        onChange={(e) => setEditingUser({...editingUser, phone: e.target.value})} 
                                        className="col-span-3" 
                                    />
                                </div>
                                
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label className="text-right text-sm">Avatar</Label>
                                    <div className="col-span-3 flex items-center gap-4">
                                        <div className="size-16 rounded-full bg-muted flex items-center justify-center border overflow-hidden shrink-0">
                                            {uploadingAvatar ? (
                                                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary"></div>
                                            ) : editingUser.avatar ? (
                                                <img src={editingUser.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                            ) : (
                                                <User className="size-8 text-muted-foreground" />
                                            )}
                                        </div>
                                        <input 
                                            type="file" 
                                            accept=".jpg,.jpeg,.png"
                                            className="hidden"
                                            ref={fileInputRef}
                                            onChange={handleAvatarUpload}
                                        />
                                        <Button 
                                            type="button"
                                            variant="outline"
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={uploadingAvatar}
                                            className="text-xs h-8"
                                        >
                                            {uploadingAvatar ? "Đang tải lên..." : "Chọn ảnh"}
                                        </Button>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <Label htmlFor="role" className="text-right text-sm">Quyền</Label>
                                    <div className="col-span-3">
                                        <Select
                                            value={editingUser.role || 'ROLE_USER'}
                                            onValueChange={(val) => setEditingUser({...editingUser, role: val})}
                                            disabled={editingUser.role === 'ROLE_ADMIN'}
                                        >
                                            <SelectTrigger className="w-full bg-white">
                                                <SelectValue placeholder="Chọn quyền" />
                                            </SelectTrigger>
                                            <SelectContent className="bg-white">
                                                <SelectItem value="ROLE_USER">User</SelectItem>
                                                <SelectItem value="ROLE_STAFF">Staff</SelectItem>
                                                <SelectItem value="ROLE_MANAGER">Manager</SelectItem>
                                                {editingUser.role === 'ROLE_ADMIN' && <SelectItem value="ROLE_ADMIN">Admin</SelectItem>}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>
                        )}
                        
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>Hủy</Button>
                            <Button type="submit" disabled={saving}>{saving ? "Đang lưu..." : "Lưu thay đổi"}</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default UserManagementPage;
