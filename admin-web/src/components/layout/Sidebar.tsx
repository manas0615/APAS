'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  Smartphone, 
  History, 
  AlertTriangle,
  BarChart3, 
  FileText, 
  Settings,
  BookOpen
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '@/lib/api/client';

const NAVIGATION = [
  {
    section: 'Overview',
    items: [
      { name: 'Dashboard', href: '/admin/dashboard', icon: LayoutDashboard }
    ]
  },
  {
    section: 'User Management',
    items: [
      { name: 'Students', href: '/admin/students', icon: Users },
      { name: 'Faculty', href: '/admin/faculty', icon: GraduationCap }
    ]
  },
  {
    section: 'Academic Management',
    items: [
      { name: 'Classes', href: '/admin/classes', icon: BookOpen },
      { name: 'Subjects', href: '/admin/subjects', icon: FileText }
    ]
  },
  {
    section: 'Governance',
    items: [
      { name: 'Devices', href: '/admin/devices', icon: Smartphone },
      { name: 'Notifications', href: '/admin/notifications', icon: AlertTriangle }
    ]
  },
  {
    section: 'Auditing',
    items: [
      { name: 'Session History', href: '/admin/sessions', icon: History },
      { name: 'Audit Logs', href: '/admin/audit-logs', icon: FileText }
    ]
  },
  /* Unimplemented routes hidden
  {
    section: 'Auditing (Pending)',
    items: [
      { name: 'Early Warning', href: '/admin/early-warning', icon: AlertTriangle }
    ]
  },
  {
    section: 'Analytics (Pending)',
    items: [
      { name: 'Reports', href: '/admin/reports', icon: FileText },
      { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 }
    ]
  }
  */
  {
    section: 'System',
    items: [
      { name: 'My Profile', href: '/admin/profile', icon: Settings }
    ]
  },
  {
    section: 'Settings',
    items: [
      { name: 'Settings', href: '/admin/settings', icon: Settings }
    ]
  }
];

export function Sidebar() {
  const pathname = usePathname();

  const { data: unreadData } = useQuery({
    queryKey: ['admin_unread_count'],
    queryFn: async () => {
      const res = await apiClient.get('/notifications/unread_count');
      return res.data;
    },
    refetchInterval: 30000, // Poll every 30s as a fallback, but rely on invalidation mostly
  });
  const unreadCount = unreadData?.unread_count || 0;

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 min-h-screen flex flex-col border-r border-slate-800">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white tracking-tight">APAS Admin</h1>
      </div>
      
      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        {NAVIGATION.map((group) => (
          <div key={group.section}>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              {group.section}
            </h2>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <li key={item.name}>
                    <Link
                      href={item.href}
                      className={`
                        flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors
                        ${isActive 
                          ? 'bg-indigo-600 text-white' 
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                        }
                      `}
                    >
                      <item.icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                      <span className="flex-1">{item.name}</span>
                      {item.name === 'Notifications' && unreadCount > 0 && (
                        <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}
