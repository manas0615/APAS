'use client';

import { useAuthStore } from '@/store/authStore';
import { authService } from '@/services/authService';
import { Bell, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

import Link from 'next/link';

export function Header() {
  const { user, logout } = useAuthStore();
  const router = useRouter();

  const handleLogout = async () => {
    await authService.logout();
    logout();
    router.push('/login');
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm">
      <div className="flex items-center">
        {/* Placeholder for Breadcrumbs or title */}
      </div>

      <div className="flex items-center space-x-6">
        <Link href="/admin/notifications" className="text-slate-500 hover:text-slate-700 relative">
          <Bell className="h-5 w-5" />
          <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full"></span>
        </Link>

        <div className="flex items-center space-x-3">
          <div className="flex flex-col text-right">
            <span className="text-sm font-medium text-slate-900">{user?.full_name || 'Admin User'}</span>
            <span className="text-xs text-slate-500">Administrator</span>
          </div>
          <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
            {user?.full_name?.charAt(0) || 'A'}
          </div>
        </div>

        <div className="w-px h-6 bg-slate-200"></div>

        <button 
          onClick={handleLogout}
          className="flex items-center text-sm font-medium text-red-600 hover:text-red-700 transition-colors"
        >
          <LogOut className="h-4 w-4 mr-2" />
          Logout
        </button>
      </div>
    </header>
  );
}
