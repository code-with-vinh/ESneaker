import React from 'react';
import { User, Package, Star, Settings } from 'lucide-react';
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useSelector } from "react-redux";

const ProfileSidebar = () => {
    const { user } = useSelector((state) => state.auth);
    const location = useLocation();

    const sideNavItems = [
        { icon: User, label: "Hồ sơ", href: "/profile", active: location.pathname === "/profile" },
        { icon: Package, label: "Đơn mua", href: "/my-orders", active: location.pathname === "/my-orders" },
        { icon: Star, label: "Đánh giá của tôi", href: "/my-reviews", active: location.pathname === "/my-reviews" },
    ];

    return (
        <aside className="w-full md:w-64 space-y-8 shrink-0 relative z-10">
            {/* User Info */}
            <div className="flex items-center gap-4 bg-white border-4 border-black shadow-[6px_6px_0_0_#000] p-4 rotate-1">
                <div className="relative group shrink-0">
                    <div className="size-16 rounded-none bg-yellow-400 flex items-center justify-center border-4 border-black shadow-[4px_4px_0_0_#000] overflow-hidden -rotate-2">
                        {user?.avatar ? (
                            <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                        ) : (
                            <User className="size-8 stroke-[3px] text-black" />
                        )}
                    </div>
                </div>
                <div className="flex flex-col min-w-0">
                    <span className="font-black uppercase tracking-widest text-sm text-black truncate">
                        {user?.fullName || user?.username || "NGƯỜI DÙNG"}
                    </span>
                    <Link to="/profile" className="text-xs font-bold uppercase tracking-widest text-zinc-600 hover:text-black transition-colors flex items-center gap-1 mt-1 bg-zinc-100 w-fit px-1 border-2 border-black">
                        <Settings className="size-3" />
                        SỬA HỒ SƠ
                    </Link>
                </div>
            </div>

            {/* Navigation Navigation */}
            <nav className="flex flex-col gap-3 bg-white border-4 border-black shadow-[8px_8px_0_0_#000] p-4 -rotate-1">
                {sideNavItems.map((item) => (
                    <Link
                        key={item.label}
                        to={item.href}
                        className={cn(
                            "flex items-center gap-3 px-4 py-3 rounded-none text-sm font-black uppercase tracking-widest transition-all border-4 border-black",
                            item.active
                                ? "bg-cyan-400 text-black shadow-[4px_4px_0_0_#000] translate-x-[2px] translate-y-[2px]"
                                : "bg-white text-black hover:bg-yellow-400 hover:-translate-y-1 hover:shadow-[4px_4px_0_0_#000]"
                        )}
                    >
                        <item.icon className="size-5 stroke-[3px]" />
                        {item.label}
                    </Link>
                ))}
            </nav>
        </aside>
    );
};

export default ProfileSidebar;
