import { useEffect, useState } from 'react';
import { Plus, Search, UserPlus, Mail, Phone, User, Calendar, BookOpen, Clock, Tag } from 'lucide-react';
import { api } from '../../api';
import type { Reader } from '../../types';
import AdminLayout from './AdminLayout';

export default function AdminReaders() {
  const [readers, setReaders] = useState<Reader[]>([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ card_number: '', name: '', phone: '', email: '' });
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [selected, setSelected] = useState<Reader | null>(null);

  const showMsg = (t: any, text: string) => { setMsg({ type: t, text }); setTimeout(() => setMsg(null), 3000); };
  const load = async () => { setReaders(await api.readers.list(search)); };
  useEffect(() => { load(); }, [search]);

  const handleSubmit = async () => {
    if (!form.card_number || !form.name) return showMsg('error', '读者证号和姓名不能为空');
    setSubmitting(true);
    try { await api.readers.create(form); showMsg('success', '读者添加成功'); setModal(false); setForm({ card_number: '', name: '', phone: '', email: '' }); load(); }
    catch (e: any) { showMsg('error', e.message); }
    setSubmitting(false);
  };

  const openDetail = async (r: Reader) => {
    const detail = await api.readers.get(r.id);
    setSelected(detail);
  };

  const statusColor = (s: string) => ({
    borrowed: 'bg-primary-50 text-primary-700',
    due_soon: 'bg-amber-50 text-amber-700',
    overdue: 'bg-red-50 text-red-700',
    returned: 'bg-slate-50 text-slate-500'
  } as any)[s] || 'bg-slate-100';
  const statusText = (s: string) => ({ borrowed: '借阅中', due_soon: '即将到期', overdue: '已逾期', returned: '已归还' } as any)[s] || s;

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">读者管理</h1>
          <p className="text-sm text-slate-500 mt-1">共 {readers.length} 位注册读者</p>
        </div>
        <button onClick={() => setModal(true)} className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2.5 rounded-xl shadow-sm">
          <UserPlus size={18} /> 添加读者
        </button>
      </div>

      {msg && <div className={`mb-4 p-3.5 rounded-xl border flex items-center gap-2 text-sm ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'}`}><span>{msg.type === 'success' ? '✅' : '⚠️'}</span>{msg.text}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索姓名/证号/电话" className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-200 text-sm outline-none focus:border-primary-500" />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-100">
            {readers.map(r => (
              <button key={r.id} onClick={() => openDetail(r)} className={`w-full p-4 text-left hover:bg-slate-50/50 transition flex items-center gap-3 ${selected?.id === r.id ? 'bg-primary-50/50' : ''}`}>
                <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                  {r.name.slice(0, 1)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800">{r.name}</div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <Tag size={11} /> {r.card_number}
                  </div>
                  {r.phone && <div className="text-xs text-slate-400 mt-0.5">📞 {r.phone}</div>}
                </div>
              </button>
            ))}
            {readers.length === 0 && <div className="p-8 text-center text-slate-400 text-sm">暂无读者</div>}
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden min-h-[500px]">
            {selected ? (
              <>
                <div className="bg-gradient-to-r from-primary-500 to-primary-700 p-6 text-white">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-2xl font-bold border-2 border-white/40">{selected.name.slice(0, 1)}</div>
                    <div>
                      <h2 className="text-xl font-bold">{selected.name}</h2>
                      <p className="text-primary-100 text-sm mt-0.5">读者证号：{selected.card_number}</p>
                      <div className="flex gap-4 text-xs text-primary-100 mt-2">
                        {selected.phone && <span className="flex items-center gap-1"><Phone size={12} /> {selected.phone}</span>}
                        {selected.email && <span className="flex items-center gap-1"><Mail size={12} /> {selected.email}</span>}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <h3 className="font-semibold text-slate-800 mb-3 flex items-center gap-2"><BookOpen size={16} /> 借阅记录（{selected.borrows?.length || 0}）</h3>
                  <div className="space-y-2">
                    {selected.borrows?.map(b => (
                      <div key={b.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="w-10 h-14 rounded bg-slate-200 overflow-hidden flex-shrink-0 border border-slate-200">
                          {b.cover_url ? <img src={b.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={14} className="text-slate-400" /></div>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-slate-800 truncate">{b.title}</div>
                          <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-3">
                            <span className="flex items-center gap-1"><Calendar size={10} /> {b.borrow_date}</span>
                            <span>→</span>
                            <span>应还：{b.due_date}</span>
                            {b.return_date && <span className="text-emerald-600">✓ 已于 {b.return_date} 归还</span>}
                          </div>
                          {(b.overdue_days || 0) > 0 && <div className="text-xs text-red-600 mt-0.5">逾期 {b.overdue_days} 天 · 罚款 ¥{b.fine_amount.toFixed(2)}</div>}
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColor(b.status)}`}>{statusText(b.status)}</span>
                      </div>
                    ))}
                    {(!selected.borrows || selected.borrows.length === 0) && <div className="text-sm text-slate-400 text-center py-8">暂无借阅记录</div>}
                  </div>
                  {selected.reservations && selected.reservations.length > 0 && (
                    <>
                      <h3 className="font-semibold text-slate-800 mt-6 mb-3 flex items-center gap-2"><Clock size={16} /> 预约记录</h3>
                      <div className="space-y-2">
                        {selected.reservations.map(r => (
                          <div key={r.id} className="flex items-center gap-3 p-3 bg-amber-50 rounded-xl border border-amber-100">
                            <div className="w-10 h-14 rounded bg-amber-100 overflow-hidden flex-shrink-0">
                              {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={14} className="text-amber-500" /></div>}
                            </div>
                            <div className="flex-1">
                              <div className="font-medium text-slate-800">{r.title}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{r.reservation_date} · 状态：{r.status}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-12 text-center text-slate-400">
                <User size={64} className="mb-4 text-slate-200" />
                <p className="text-sm">点击左侧读者查看详细信息</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">➕ 添加新读者</h2>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">读者证号 <span className="text-red-500">*</span></label>
                <input value={form.card_number} onChange={e => setForm({ ...form, card_number: e.target.value })} placeholder="R2024xxxx" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm font-mono" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">姓名 <span className="text-red-500">*</span></label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">联系电话</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="138xxxx8888" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">邮箱</label>
                <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setModal(false)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 text-sm">取消</button>
              <button onClick={handleSubmit} disabled={submitting} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 disabled:opacity-60 text-sm">确认添加</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
