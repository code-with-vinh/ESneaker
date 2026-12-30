import React, { useState, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { getMyProfile, updateMyProfile, uploadAvatar } from '../../services/userApi';
import { updateUserProfile } from '../../store/authSlice';
import { User } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import ProfileSidebar from "@/components/ProfileSidebar";

const ROLE_LABELS = {
    ROLE_ADMIN: 'Quản trị viên',
    ROLE_MANAGER: 'Quản lý',
    ROLE_STAFF: 'Nhân viên',
    ROLE_USER: 'Khách hàng',
};

const ProfilePage = () => {
    const dispatch = useDispatch();
    const [profile, setProfile] = useState({
        fullName: '',
        phone: '',
        avatar: '',
        email: '',
        role: ''
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const fileInputRef = useRef(null);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const data = await getMyProfile();
                setProfile({
                    fullName: data.fullName || '',
                    phone: data.phone || '',
                    avatar: data.avatar || '',
                    email: data.email || '',
                    role: data.role || ''
                });
            } catch (error) {
                toast.error('Không thể tải thông tin cá nhân.');
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setProfile(prev => ({ ...prev, [name]: value }));
    };

    const handleAvatarUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validation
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
            const response = await uploadAvatar(file);
            setProfile(prev => ({ ...prev, avatar: response.avatar }));
            dispatch(updateUserProfile({ avatar: response.avatar }));
            toast.success("Tải lên ảnh đại diện thành công!");
        } catch (error) {
            console.error("Lỗi upload avatar:", error);
            toast.error("Tải lên thất bại. Vui lòng thử lại.");
        } finally {
            setUploadingAvatar(false);
            e.target.value = ""; // reset input
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            await updateMyProfile({
                fullName: profile.fullName,
                phone: profile.phone,
                avatar: profile.avatar
            });
            dispatch(updateUserProfile({ fullName: profile.fullName, phone: profile.phone, avatar: profile.avatar }));
            toast.success('Cập nhật thông tin thành công!');
        } catch (error) {
            toast.error('Cập nhật thất bại. Vui lòng thử lại.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="relative min-h-screen bg-zinc-50 font-sans text-black pb-16 overflow-hidden">
            {/* Dotted texture overlay */}
            <div className="absolute inset-0 bg-[radial-gradient(#e5e7eb_2px,transparent_2px)] [background-size:24px_24px] opacity-40 mix-blend-multiply pointer-events-none"></div>

            <div className="container mx-auto px-4 py-16 lg:py-20 max-w-7xl relative z-10 flex flex-col md:flex-row gap-8">

            <ProfileSidebar />

            {/* Main Content */}
            <main className="flex-1">
                <Card className="border-4 border-black bg-white rounded-none shadow-[8px_8px_0_0_#000] rotate-1 relative z-10">
                    <CardHeader className="border-b-4 border-black bg-rose-500 p-6">
                        <CardTitle className="text-xl font-black uppercase tracking-widest text-black flex items-center gap-3">
                            <span className="bg-white px-2 border-2 border-black -rotate-1 shadow-[2px_2px_0_0_#000]">HỒ SƠ CỦA TÔI</span>
                        </CardTitle>
                        <p className="text-xs font-bold uppercase tracking-widest text-white mt-2 bg-black w-fit px-2 py-1 border-2 border-black rotate-1">Quản lý thông tin hồ sơ để bảo mật tài khoản</p>
                    </CardHeader>
                    <CardContent className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-8">
                            <div className="flex flex-col lg:flex-row gap-12">
                                {/* Form fields */}
                                <div className="flex-1 space-y-8">
                                    <div className="grid gap-6">
                                        <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                            <label className="text-sm font-black uppercase tracking-widest text-black md:text-right">Email</label>
                                            <div className="md:col-span-3 text-sm font-black uppercase tracking-widest w-fit bg-zinc-100 px-3 py-2 border-4 border-black shadow-[4px_4px_0_0_#000] opacity-70">
                                                {profile.email} 
                                                <span className="ml-2 text-xs font-bold tracking-tight">(Không đổi)</span>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                            <label className="text-sm font-black uppercase tracking-widest text-black md:text-right">Tên</label>
                                            <div className="md:col-span-3">
                                                <input 
                                                    type="text" 
                                                    name="fullName"
                                                    value={profile.fullName} 
                                                    onChange={handleChange}
                                                    required
                                                    className="w-full h-12 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all px-4"
                                                    placeholder="NHẬP HỌ VÀ TÊN"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                            <label className="text-sm font-black uppercase tracking-widest text-black md:text-right">Số điện thoại</label>
                                            <div className="md:col-span-3">
                                                <input 
                                                    type="text" 
                                                    name="phone"
                                                    value={profile.phone} 
                                                    onChange={handleChange}
                                                    className="w-full h-12 rounded-none border-4 border-black bg-white focus-visible:ring-0 focus-visible:outline-none focus:translate-x-[2px] focus:translate-y-[2px] focus:shadow-[2px_2px_0_0_#000] font-black uppercase tracking-widest text-black shadow-[4px_4px_0_0_#000] transition-all px-4"
                                                    placeholder="NHẬP SỐ ĐIỆN THOẠI"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-4 items-center gap-4">
                                            <label className="text-sm font-black uppercase tracking-widest text-black md:text-right">Vai trò</label>
                                            <div className="md:col-span-3 text-sm font-black uppercase tracking-widest text-black bg-yellow-400 w-fit px-2 py-1 border-2 border-black rotate-1 shadow-[2px_2px_0_0_#000]">
                                                {ROLE_LABELS[profile.role] || profile.role || 'CHƯA CẬP NHẬT'}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="pt-6 flex justify-end md:justify-start md:ml-[100px]">
                                        <button 
                                            type="submit" 
                                            disabled={saving}
                                            className="bg-yellow-400 text-black border-4 border-black shadow-[6px_6px_0_0_#000] px-8 py-3 font-black uppercase tracking-widest hover:bg-yellow-300 hover:-translate-y-1 hover:shadow-[8px_8px_0_0_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-70 disabled:cursor-not-allowed group w-full md:w-auto"
                                        >
                                            {saving ? 'ĐANG LƯU...' : 'LƯU THAY ĐỔI'}
                                        </button>
                                    </div>
                                </div>

                                {/* Avatar Upload */}
                                <div className="flex flex-col items-center gap-6 md:w-64 border-l-4 border-black pl-12 hidden lg:flex">
                                    <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                        <div className="size-32 rounded-none bg-yellow-400 flex items-center justify-center border-4 border-black shadow-[6px_6px_0_0_#000] overflow-hidden -rotate-2 group-hover:rotate-0 transition-all group-hover:shadow-[8px_8px_0_0_#000] group-active:translate-x-1 group-active:translate-y-1 group-active:shadow-[2px_2px_0_0_#000]">
                                            {uploadingAvatar ? (
                                                <div className="animate-spin rounded-full h-8 w-8 border-b-4 border-black"></div>
                                            ) : profile.avatar ? (
                                                <img src={profile.avatar} alt="Avatar" className="w-full h-full object-cover" />
                                            ) : (
                                                <User className="size-16 text-black stroke-[3px]" />
                                            )}
                                        </div>
                                    </div>
                                    <input 
                                        type="file" 
                                        accept=".jpg,.jpeg,.png"
                                        className="hidden"
                                        ref={fileInputRef}
                                        onChange={handleAvatarUpload}
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={uploadingAvatar}
                                        className="text-sm font-black uppercase tracking-widest px-6 py-2 border-4 border-black bg-white shadow-[4px_4px_0_0_#000] hover:-translate-y-1 hover:shadow-[6px_6px_0_0_#000] hover:bg-cyan-400 active:translate-x-1 active:translate-y-1 active:shadow-none transition-all disabled:opacity-50"
                                    >
                                        {uploadingAvatar ? "ĐANG TẢI..." : "CHỌN ẢNH"}
                                    </button>
                                    <div className="flex flex-col gap-1 items-center">
                                        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-600 bg-yellow-400 px-2 border-2 border-black rotate-1">
                                            FILE TỐI ĐA 1 MB
                                        </p>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-white bg-black px-2 border-2 border-black -rotate-1">
                                            HỖ TRỢ JPEG, PNG
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </main>
            </div>
        </div>
    );
};

export default ProfilePage;
