import { useEffect, useState } from 'react';
import { ArrowRight, RotateCcw, BookOpen, User, QrCode, Search, Check, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../api';
import AdminLayout from './AdminLayout';

const tabs = [
  { id: 'borrow', label: '借阅登记', icon: ArrowRight },
  { id: 'return', label: '归还登记', icon: RotateCcw },
  { id: 'records', label: '借阅记录', icon: BookOpen },
];

export default function AdminBorrow() {
  const [tab, setTab] = useState('borrow');
  const [cardNum, setCardNum] = useState('');
  const [isbn, setIsbn] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string; detail?: any } | null>(null);
  const [returnId, setReturnId] = useState('');
  const [damageNote, setDamageNote] = useState('');
  const [records, setRecords] = useState<any[]>([]);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 15;
  const [returnModal, setReturnModal] = useState<any>(null);

  const showMsg = (t: any, text: string, detail?: any) => { setMsg({ type: t, text, detail }); setTimeout(() => setMsg(null), 5000); };

  const handleBorrow = async () => {
    if (!cardNum.trim() || !isbn.trim()) return showMsg('error', '请填写读者证号和ISBN');
    try {
      const r = await api.borrow.create({ card_number: cardNum.trim(), isbn: isbn.trim() });
      showMsg('success', `借阅成功！《${r.book.title}》 - ${r.reader.name}`, r);
      setCardNum(''); setIsbn('');
      loadRecords();
    } catch (e: any) { showMsg('error', e.message); }
  };

  const openReturn = (rec: any) => { setReturnModal(rec); setDamageNote(''); };

  const handleReturn = async () => {
    if (!returnModal) return;
    try {
      const r = await api.borrow.return(returnModal.id, { damage_note: damageNote.trim() });
      showMsg('success', `归还成功！${r.overdue_days > 0 ? `逾期${r.overdue_days}天，罚款￥${r.fine_amount.toFixed(2)}` : '按时归还'}`, r);
      setReturnModal(null); setDamageNote(''); loadRecords();
    } catch (e: any) { showMsg('error', e.message); }
  };

  const loadRecords = async () => {
    const r = await api.borrow.records({ status: filter, page, pageSize });
    setRecords(r.list); setTotal(r.total);
  };

  useEffect(() => { loadRecords(); }, [filter, tab, page]);

  const statusConfig: any = {
    borrowed: { label: '借阅中', color: 'bg-primary-50 text-primary-700 border-primary-100', icon: BookOpen },
    due_soon: { label: '即将到期', color: 'bg-amber-50 text-amber-700 border-amber-100', icon: AlertTriangle },
    overdue: { label: '已逾期', color: 'bg-red-50 text-red-700 border-red-100', icon: XCircle },
    returned: { label: '已归还', color: 'bg-emerald-50 text-emerald-700 border-emerald-100', icon: CheckCircle2 },
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">借还登记</h1>
        <p className="text-sm text-slate-500 mt-1">扫描条码完成图书的借阅与归还登记</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-1.5 mb-6 inline-flex">
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setPage(1); }} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition ${tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>
            <t.icon size={16} /> {t.label}
          </button>
        ))}
      </div>

      {msg && (
        <div className={`mb-6 p-4 rounded-xl border flex items-start gap-3 ${msg.type === 'success' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
          <div className={`mt-0.5 p-1.5 rounded-lg ${msg.type === 'success' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
            {msg.type === 'success' ? <Check size={16} /> : <AlertTriangle size={16} />}
          </div>
          <div className="flex-1">
            <div className={`font-semibold text-sm ${msg.type === 'success' ? 'text-emerald-800' : 'text-red-800'}`}>{msg.text}</div>
            {msg.detail && msg.detail.book && (
              <div className="mt-2 text-xs text-slate-600 bg-white/60 rounded-lg p-3 border border-white">
                <div className="flex items-center gap-4 text-sm">
                  <span>📚 {msg.detail.book.title}</span>
                  <span>👤 {msg.detail.reader?.name}</span>
                  <span>📅 借出：{msg.detail.borrow_date}</span>
                  <span>⏰ 应还：{msg.detail.due_date}</span>
                  {msg.detail.return_date && <span className="text-emerald-700">✓ 归还：{msg.detail.return_date}</span>}
                  {msg.detail.fine_amount > 0 && <span className="text-red-600 font-semibold">💰 ￥{msg.detail.fine_amount.toFixed(2)}</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'borrow' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center"><User className="text-primary-600" size={20} /></div>
              <div>
                <h3 className="font-semibold text-slate-800">读者信息</h3>
                <p className="text-xs text-slate-400">输入或扫描读者证条码</p>
              </div>
            </div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">读者证号</label>
            <div className="relative">
              <QrCode size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input autoFocus value={cardNum} onChange={e => setCardNum(e.target.value)} onKeyDown={e => e.key === 'Enter' && document.getElementById('isbn-input')?.focus()} placeholder="R20240001" className="w-full pl-11 pr-3 py-3.5 rounded-xl border-2 border-slate-200 outline-none focus:border-primary-500 text-lg font-mono bg-slate-50" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-xs text-slate-400">示例：</span>
              {['R20240001', 'R20240002', 'R20240003', 'R20240004'].map(c => (
                <button key={c} onClick={() => setCardNum(c)} className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-500 font-mono">{c}</button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center"><BookOpen className="text-emerald-600" size={20} /></div>
              <div>
                <h3 className="font-semibold text-slate-800">图书信息</h3>
                <p className="text-xs text-slate-400">输入或扫描图书ISBN条码</p>
              </div>
            </div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">图书 ISBN</label>
            <div className="relative">
              <BookOpen size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input id="isbn-input" value={isbn} onChange={e => setIsbn(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleBorrow()} placeholder="9787xxxxxxxxx" className="w-full pl-11 pr-3 py-3.5 rounded-xl border-2 border-slate-200 outline-none focus:border-primary-500 text-lg font-mono bg-slate-50" />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="text-xs text-slate-400">示例：</span>
              {['9787020002207', '9787020008735', '9787544270878', '9787506365437'].map(i => (
                <button key={i} onClick={() => setIsbn(i)} className="text-xs px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-500 font-mono">{i.slice(0, 6)}...</button>
              ))}
            </div>
          </div>

          <div className="md:col-span-2">
            <button onClick={handleBorrow} className="w-full bg-gradient-to-r from-primary-600 to-primary-700 hover:from-primary-700 hover:to-primary-800 text-white font-semibold py-4 rounded-xl shadow-lg shadow-primary-500/20 transition text-lg flex items-center justify-center gap-2">
              <ArrowRight size={22} /> 确认借阅登记
            </button>
            <p className="text-center text-xs text-slate-400 mt-3">借阅期限为14天，到期前3天系统自动提醒，逾期每日罚款￥1.00</p>
          </div>
        </div>
      )}

      {tab === 'return' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="font-semibold text-slate-800 mb-4">📋 待归还图书列表</h3>
          {records.filter(r => r.status !== 'returned').length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <CheckCircle2 size={48} className="mx-auto mb-3 text-emerald-400" />
              <p>所有图书均已归还 🎉</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {records.filter(r => r.status !== 'returned').map(r => {
                const cfg = statusConfig[r.status];
                const Icon = cfg.icon;
                return (
                  <div key={r.id} className="py-4 flex items-center gap-4">
                    <div className="w-12 h-16 rounded-md bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
                      {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={18} className="text-slate-400" /></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-800">{r.title}</div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span>👤 {r.name}</span>
                        <span>📇 {r.card_number}</span>
                        <span>📅 借：{r.borrow_date}</span>
                        <span className={r.status === 'overdue' ? 'text-red-600 font-semibold' : ''}>⏰ 应还：{r.due_date}</span>
                      </div>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium border flex items-center gap-1 ${cfg.color}`}>
                      <Icon size={12} /> {cfg.label}
                    </span>
                    <button onClick={() => openReturn(r)} className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-medium shadow-sm flex items-center gap-1.5">
                      <RotateCcw size={14} /> 归还
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === 'records' && (
        <div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex flex-wrap items-center gap-3">
            <Search size={16} className="text-slate-400" />
            <span className="text-sm text-slate-600">状态筛选：</span>
            {['all', 'borrowed', 'due_soon', 'overdue', 'returned'].map(s => (
              <button key={s} onClick={() => { setFilter(s); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filter === s ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {s === 'all' ? '全部' : statusConfig[s]?.label || s}
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-400">共 {total} 条记录</span>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">图书</th>
                  <th className="px-4 py-3 text-left font-medium">读者</th>
                  <th className="px-4 py-3 text-left font-medium">借出/应还/归还</th>
                  <th className="px-4 py-3 text-center font-medium">状态</th>
                  <th className="px-4 py-3 text-right font-medium">逾期/赔偿</th>
                  <th className="px-4 py-3 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map(r => {
                  const cfg = statusConfig[r.status];
                  const Icon = cfg.icon;
                  const hasCompensation = r.compensation_paid || (r.compensation_amount && r.compensation_amount > 0);
                  const hasFine = r.fine_amount && r.fine_amount > 0;
                  return (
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
                        <div className="font-medium text-slate-700">{r.name}</div>
                        <div className="text-xs text-slate-400">{r.card_number}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 leading-relaxed">
                        <div>借：{r.borrow_date}</div>
                        <div className={r.status === 'overdue' ? 'text-red-600 font-semibold' : r.status === 'due_soon' ? 'text-amber-600 font-medium' : ''}>
                          应还：{r.due_date}
                        </div>
                        <div className="text-emerald-600">{r.return_date ? `归：${r.return_date}` : ''}</div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${cfg.color}`}>
                          <Icon size={11} /> {cfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-xs space-y-1">
                        {hasFine && (
                          <div className="text-amber-600 font-semibold">
                            逾期罚款 ¥{parseFloat(r.fine_amount).toFixed(2)}
                            {r.overdue_days ? ` (${r.overdue_days}天)` : ''}
                          </div>
                        )}
                        {hasCompensation && (
                          <div className="text-rose-600 font-semibold">
                            {r.damage_note ? '🔧 损坏' : '📕 丢失'}赔偿
                            ¥{parseFloat(r.compensation_amount || 0).toFixed(2)}
                            {r.compensation_paid ? ' ✓' : ''}
                          </div>
                        )}
                        {(r.damage_note || r.loss_note) && (
                          <div className="text-slate-400" title={r.damage_note || r.loss_note}>
                            说明：{(r.damage_note || r.loss_note || '').slice(0, 15)}
                            {(r.damage_note || r.loss_note || '').length > 15 ? '…' : ''}
                          </div>
                        )}
                        {!hasFine && !hasCompensation && <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status !== 'returned' && <button onClick={() => openReturn(r)} className="text-emerald-600 hover:underline text-xs font-medium">归还</button>}
                      </td>
                    </tr>
                  );
                })}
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
        </div>
      )}

      {returnModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setReturnModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-emerald-500 to-teal-600 text-white">
              <h2 className="text-lg font-bold">↩️ 归还登记</h2>
              <p className="text-xs text-emerald-50 mt-1">请检查图书是否完好</p>
            </div>
            <div className="p-6">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl mb-5 border border-slate-100">
                <div className="w-14 h-20 rounded-md bg-white overflow-hidden border border-slate-200 flex-shrink-0 shadow-sm">
                  {returnModal.cover_url ? <img src={returnModal.cover_url} className="w-full h-full object-cover" /> : null}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{returnModal.title}</div>
                  <div className="text-sm text-slate-500 mt-1">👤 {returnModal.name} · {returnModal.card_number}</div>
                  <div className="text-xs text-slate-400 mt-1.5 flex gap-3">
                    <span>借：{returnModal.borrow_date}</span>
                    <span>应还：{returnModal.due_date}</span>
                  </div>
                </div>
              </div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">损坏/备注说明（可选）</label>
              <textarea value={damageNote} onChange={e => setDamageNote(e.target.value)} rows={3} placeholder="若有损坏请在此处描述，完好则留空..." className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm resize-none" />
              <p className="text-xs text-slate-400 mt-2">⚠️ 有损坏或丢失情况请前往「赔偿处理」页面登记并计算赔偿金额</p>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setReturnModal(null)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 text-sm">取消</button>
              <button onClick={handleReturn} className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-medium hover:bg-emerald-700 text-sm">确认归还</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
