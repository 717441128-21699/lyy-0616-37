import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Users, ArrowLeftRight, FileWarning, ScrollText, CalendarClock, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

const navItems = [
  { to: '/admin', label: '数据概览', icon: LayoutDashboard, exact: true },
  { to: '/admin/books', label: '图书管理', icon: BookOpen },
  { to: '/admin/readers', label: '读者管理', icon: Users },
  { to: '/admin/borrow', label: '借还登记', icon: ArrowLeftRight },
  { to: '/admin/compensation', label: '赔偿处理', icon: FileWarning },
  { to: '/admin/compensation-ledger', label: '赔偿台账', icon: ScrollText },
  { to: '/admin/reservations', label: '预约管理', icon: CalendarClock },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const location = useLocation();
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row gap-6">
        <aside className="md:w-56 shrink-0">
          <nav className="bg-white rounded-xl border border-slate-200 p-2 sticky top-20">
            <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">管理功能</div>
            {navItems.map(item => {
              const active = item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition mb-0.5 group ${
                    active ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <item.icon size={18} className={active ? 'text-primary-600' : 'text-slate-400 group-hover:text-slate-600'} />
                  <span className="flex-1">{item.label}</span>
                  {active && <ChevronRight size={14} className="text-primary-500" />}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
