import { useEffect, useState } from 'react';
import { CalendarClock, Search, Clock, Bell, CheckCircle, XCircle, User, BookOpen, Filter } from 'lucide-react';
import { api } from '../../api';
import AdminLayout from './AdminLayout';

export default function AdminReservations() {
  const [list, setList] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  const [msg, setMsg] = useState<{ type: string; text: string } | null>(null);
  const [confirmDlg, setConfirmDlg] = useState<{ type: string; item: any } | null>(null);

  const load = async () => {
    try {
      const r = await api.reserve.list({
        status: statusFilter,
        search: search.trim() || undefined,
        page,
        pageSize,
      });
      setList(r.list || []);
      setStats(r.stats || {});
      setTotal(r.total || 0);
    } catch (e: any) {
      showMsg('error', e.message || '加载失败');
    }
  };

  useEffect(() => { load(); }, [statusFilter, page]);

  const showMsg = (type: string, text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3000);
  };

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { setPage(1); load(); }
  };

  const handleFulfill = async () => {
    if (!confirmDlg) return;
    try {
      await api.reserve.fulfill(confirmDlg.item.id);
      showMsg('success', '已标记为完成借阅');
      setConfirmDlg(null);
      load();
    } catch (e: any) {
      showMsg('error', e.message || '操作失败');
    }
  };

  const handleCancel = async () => {
    if (!confirmDlg) return;
    try {
      await api.reserve.cancel(confirmDlg.item.id);
      showMsg('success', '已取消预约');
      setConfirmDlg(null);
      load();
    } catch (e: any) {
      showMsg('error', e.message || '操作失败');
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  const statusLabel = (s: string) => {
    switch (s) {
      case 'waiting': return '排队中';
      case 'notified': return '已通知';
      case 'fulfilled': return '已完成';
      case 'cancelled': return '已取消';
      default: return s;
    }
  };

  const statusColor = (s: string) => {
    switch (s) {
      case 'waiting': return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'notified': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'fulfilled': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'cancelled': return 'bg-slate-100 text-slate-500 border-slate-200';
      default: return 'bg-slate-100 text-slate-500';
    }
  };

  const statCards = [
    { label: '排队中', value: stats.waiting || 0, icon: Clock, color: 'from-blue-500 to-cyan-600' },
    { label: '已通知', value: stats.notified || 0, icon: Bell, color: 'from-amber-500 to-orange-600' },
    { label: '已完成', value: stats.fulfilled || 0, icon: CheckCircle, color: 'from-emerald-500 to-teal-600' },
    { label: '已取消', value: stats.cancelled || 0, icon: XCircle, color: 'from-slate-500 to-slate-700' },
  ];

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">预约管理</h1>
        <p className="text-sm text-slate-500 mt-1">查看和管理所有图书预约排队记录</p>
      </div>

      {msg && (
        <div className={`mb-4 p-3 rounded-xl text-sm font-medium ${msg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {statCards.map((card, i) => {
          const Icon = card.icon;
          return (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white shadow-lg shadow-black/5`}>
                  <Icon size={20} />
                </div>
                <div>
                  <div className="text-xs text-slate-500">{card.label}</div>
                  <div className="text-xl font-bold text-slate-800">{card.value}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex flex-wrap items-center gap-3">
        <Filter size={16} className="text-slate-400" />
        <span className="text-sm text-slate-600">状态：</span>
        {['all', 'waiting', 'notified', 'fulfilled', 'cancelled'].map(s => (
          <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${statusFilter === s ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {s === 'all' ? '全部' : statusLabel(s)}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          <Search size={14} className="text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={handleSearch}
            placeholder="搜索书名/读者/证号..."
            className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-primary-400 w-56"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-4 py-3 text-left font-medium">图书</th>
              <th className="px-4 py-3 text-left font-medium">读者</th>
              <th className="px-4 py-3 text-center font-medium">状态</th>
              <th className="px-4 py-3 text-center font-medium">通知状态</th>
              <th className="px-4 py-3 text-left font-medium">预约日期</th>
              <th className="px-4 py-3 text-center font-medium">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/50">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-11 rounded bg-slate-100 overflow-hidden flex-shrink-0">
                      {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : null}
                    </div>
                    <div>
                      <div className="font-medium text-slate-800 truncate max-w-[160px]">{r.title}</div>
                      <div className="text-xs text-slate-400 font-mono">{r.isbn}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-700">{r.reader_name}</div>
                  <div className="text-xs text-slate-400">{r.card_number}</div>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${statusColor(r.status)}`}>
                    {statusLabel(r.status)}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  {r.notified ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <Bell size={14} /> 已通知
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-medium">
                      <Bell size={14} /> 未通知
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{r.reservation_date}</td>
                <td className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-2">
                    {(r.status === 'waiting' || r.status === 'notified') && (
                      <button onClick={() => setConfirmDlg({ type: 'fulfill', item: r })} className="text-xs px-3 py-1 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 font-medium">
                        标记已借走
                      </button>
                    )}
                    {(r.status === 'waiting' || r.status === 'notified') && (
                      <button onClick={() => setConfirmDlg({ type: 'cancel', item: r })} className="text-xs px-3 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 font-medium">
                        取消
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={6} className="p-12 text-center text-slate-400">暂无预约记录</td></tr>
            )}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1 p-3 border-t border-slate-100">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded text-xs font-medium ${page === p ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{p}</button>
            ))}
          </div>
        )}
      </div>

      {confirmDlg && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setConfirmDlg(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-5 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">
                {confirmDlg.type === 'fulfill' ? '确认完成预约？' : '确认取消预约？'}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {confirmDlg.type === 'fulfill' ? '读者已到馆办理借阅手续' : '取消后该读者将从排队中移除'}
              </p>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <div className="w-10 h-14 rounded-lg bg-slate-200 overflow-hidden flex-shrink-0">
                  {confirmDlg.item.cover_url ? <img src={confirmDlg.item.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={16} className="text-slate-400" /></div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800 text-sm">{confirmDlg.item.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{confirmDlg.item.reader_name}（{confirmDlg.item.card_number}）</div>
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end bg-slate-50">
              <button onClick={() => setConfirmDlg(null)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-white text-sm">取消</button>
              <button onClick={confirmDlg.type === 'fulfill' ? handleFulfill : handleCancel} className={`px-5 py-2.5 rounded-xl text-white font-medium text-sm ${confirmDlg.type === 'fulfill' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-slate-600 hover:bg-slate-700'}`}>
                {confirmDlg.type === 'fulfill' ? '确认完成' : '确认取消'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
