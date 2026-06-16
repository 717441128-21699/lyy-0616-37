import { useEffect, useState } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { BookOpen, Users, AlertTriangle, TrendingUp, Clock, Bell, RefreshCw } from 'lucide-react';
import { api } from '../../api';
import type { OverviewStats, Book } from '../../types';
import AdminLayout from './AdminLayout';

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function AdminDashboard() {
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [hotBooks, setHotBooks] = useState<Book[]>([]);
  const [trend, setTrend] = useState<any[]>([]);
  const [overdue, setOverdue] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setLoading(true);
    const [s, h, t, o] = await Promise.all([
      api.stats.overview(), api.stats.hotBooks(8), api.stats.monthlyTrend(), api.stats.overdueList()
    ]);
    setStats(s); setHotBooks(h); setTrend(t); setOverdue(o); setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const runNotify = async () => {
    setRefreshing(true);
    await api.admin.runNotify();
    await load();
    setRefreshing(false);
  };

  const StatCard = ({ label, value, icon: Icon, color, sub }: any) => (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={22} className="text-white" />
        </div>
        {sub && <span className="text-xs text-slate-400">{sub}</span>}
      </div>
      <div className="text-2xl font-bold text-slate-800">{typeof value === 'number' ? value.toLocaleString() : value}</div>
      <div className="text-sm text-slate-500 mt-1">{label}</div>
    </div>
  );

  if (loading) return <AdminLayout><div className="animate-pulse space-y-4"><div className="h-24 bg-slate-200 rounded-xl" /><div className="h-96 bg-white rounded-xl" /></div></AdminLayout>;
  if (!stats) return null;

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">数据概览</h1>
          <p className="text-sm text-slate-500 mt-1">实时查看图书馆运营数据</p>
        </div>
        <button onClick={runNotify} disabled={refreshing} className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /> 执行通知检查
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <StatCard label="馆藏总量" value={stats.total_books} icon={BookOpen} color="bg-primary-500" sub={`${stats.total_titles} 种`} />
        <StatCard label="当前借出" value={stats.current_borrowed} icon={TrendingUp} color="bg-emerald-500" />
        <StatCard label="逾期未还" value={stats.overdue} icon={AlertTriangle} color="bg-red-500" sub={`逾期率 ${stats.overdue_rate}%`} />
        <StatCard label="今日借出" value={stats.today_borrow} icon={Clock} color="bg-amber-500" />
        <StatCard label="等待预约" value={stats.total_reservations} icon={Bell} color="bg-violet-500" />
        <StatCard label="注册读者" value={stats.total_readers ?? 0} icon={Users} color="bg-rose-500" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-4">📈 月度借阅趋势</h3>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <Legend />
              <Line type="monotone" dataKey="borrow" name="借出" stroke="#0ea5e9" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="returned" name="归还" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-4">🔥 馆藏热度排行</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={hotBooks} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#94a3b8" />
              <YAxis dataKey="title" type="category" tick={{ fontSize: 11 }} stroke="#64748b" width={90} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <Bar dataKey="borrow_count" name="借阅次数" radius={[0, 6, 6, 0]}>
                {hotBooks.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" /> 逾期未还列表
            {overdue.length > 0 && <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full">{overdue.length} 条</span>}
          </h3>
        </div>
        {overdue.length === 0 ? (
          <div className="p-12 text-center text-slate-400">🎉 暂无逾期记录</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">读者</th>
                  <th className="px-5 py-3 text-left font-medium">书名</th>
                  <th className="px-5 py-3 text-left font-medium">借阅日期</th>
                  <th className="px-5 py-3 text-left font-medium">应还日期</th>
                  <th className="px-5 py-3 text-right font-medium">逾期天数</th>
                  <th className="px-5 py-3 text-right font-medium">罚款</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue.slice(0, 10).map(r => (
                  <tr key={r.id} className="hover:bg-slate-50/50">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-800">{r.name}</div>
                      <div className="text-xs text-slate-400">{r.card_number} · {r.phone}</div>
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-700">{r.title}</td>
                    <td className="px-5 py-3 text-slate-500">{r.borrow_date}</td>
                    <td className="px-5 py-3 text-red-600 font-medium">{r.due_date}</td>
                    <td className="px-5 py-3 text-right font-semibold text-red-600">{r.overdue_days} 天</td>
                    <td className="px-5 py-3 text-right font-semibold text-amber-600">¥{r.fine_amount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
