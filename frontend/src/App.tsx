import { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { BookOpen, LayoutDashboard, Search, User, Bell, Menu, X } from 'lucide-react';
import ReaderHome from './pages/ReaderHome';
import BookDetail from './pages/BookDetail';
import AdminDashboard from './pages/admin/Dashboard';
import AdminBooks from './pages/admin/Books';
import AdminReaders from './pages/admin/Readers';
import AdminBorrow from './pages/admin/Borrow';
import AdminCompensation from './pages/admin/Compensation';
import CompensationLedger from './pages/admin/CompensationLedger';
import AdminReservations from './pages/admin/Reservations';

export default function App() {
  const [view, setView] = useState<'reader' | 'admin'>('reader');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const isAdmin = location.pathname.startsWith('/admin');
  const currentView = isAdmin ? 'admin' : view;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100">
              {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
                <BookOpen className="text-white" size={20} />
              </div>
              <div>
                <div className="font-bold text-lg text-slate-800 leading-tight">智慧图书馆</div>
                <div className="text-[10px] text-slate-400 leading-tight">Library Management System</div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-slate-100 rounded-lg p-1 flex text-sm font-medium">
              <button
                onClick={() => setView('reader')}
                className={`px-4 py-1.5 rounded-md transition flex items-center gap-1.5 ${currentView === 'reader' ? 'bg-white shadow text-primary-700' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <User size={14} /> 读者端
              </button>
              <Link
                to="/admin"
                onClick={() => setView('admin')}
                className={`px-4 py-1.5 rounded-md transition flex items-center gap-1.5 ${currentView === 'admin' ? 'bg-white shadow text-primary-700' : 'text-slate-500 hover:text-slate-700'}`}
              >
                <LayoutDashboard size={14} /> 管理后台
              </Link>
            </div>
          </div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<ReaderHome />} />
        <Route path="/book/:id" element={<BookDetail />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/books" element={<AdminBooks />} />
        <Route path="/admin/readers" element={<AdminReaders />} />
        <Route path="/admin/borrow" element={<AdminBorrow />} />
        <Route path="/admin/compensation" element={<AdminCompensation />} />
        <Route path="/admin/compensation-ledger" element={<CompensationLedger />} />
        <Route path="/admin/reservations" element={<AdminReservations />} />
      </Routes>
    </div>
  );
}
