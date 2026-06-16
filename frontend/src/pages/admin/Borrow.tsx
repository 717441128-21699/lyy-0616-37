import { useEffect, useState, useMemo } from 'react';
import { ArrowRight, RotateCcw, BookOpen, User, QrCode, Search, Check, AlertTriangle, CheckCircle2, XCircle, Clock, TrendingDown, Bell, UserCheck, CalendarClock } from 'lucide-react';
import { api } from '../../api';
import AdminLayout from './AdminLayout';

const tabs = [
  { id: 'borrow', label: '借阅登记', icon: ArrowRight },
  { id: 'return', label: '归还登记', icon: RotateCcw },
  { id: 'records', label: '流转看板', icon: BookOpen },
];

export default function AdminBorrow() {
  const [tab, setTab] = useState('borrow');
  const [cardNum, setCardNum] = useState('');
  const [isbn, setIsbn] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string; detail?: any } | null>(null);
  const [damageNote, setDamageNote] = useState('');
  const [returnModal, setReturnModal] = useState<any>(null);
  const [returnSearch, setReturnSearch] = useState('');
  const [activeRecords, setActiveRecords] = useState<any[]>([]);
  const [allRecords, setAllRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [recordPage, setRecordPage] = useState(1);
  const [recordTotal, setRecordTotal] = useState(0);
  const [recordFilter, setRecordFilter] = useState('all');
  const pageSize = 15;
  const [nextReserveNotify, setNextReserveNotify] = useState<any>(null);

  const showMsg = (t: any, text: string, detail?: any) => { setMsg({ type: t, text, detail }); setTimeout(() => setMsg(null), 5000); };

  const loadActiveRecords = async () => {
    try {
      const r = await api.borrow.activeRecords(returnSearch.trim() || undefined);
      setActiveRecords(r.list || []);
    } catch (e) { console.error(e); }
  };

  const loadAllRecords = async () => {
    setLoading(true);
    try {
      const r = await api.borrow.records({ status: recordFilter, page: recordPage, pageSize });
      setAllRecords(r.list || []);
      setRecordTotal(r.total || 0);
    } finally { setLoading(false); }
  };

  const handleBorrow = async () => {
    if (!cardNum.trim() || !isbn.trim()) return showMsg('error', '请填写读者证号和ISBN');
    try {
      const r = await api.borrow.create({ card_number: cardNum.trim(), isbn: isbn.trim() });
      showMsg('success', `借阅成功！《${r.book.title}》 - ${r.reader.name}`, r);
      setCardNum(''); setIsbn('');
      loadActiveRecords();
      loadAllRecords();
    } catch (e: any) { showMsg('error', e.message); }
  };

  const openReturn = (rec: any) => { setReturnModal(rec); setDamageNote(''); };

  const handleReturn = async () => {
    if (!returnModal) return;
    try {
      const r = await api.borrow.return(returnModal.id, { damage_note: damageNote.trim() });
      showMsg('success', `归还成功！${r.overdue_days > 0 ? `逾期${r.overdue_days}天，罚款￥${r.fine_amount.toFixed(2)}` : '按时归还'}`, r);
      if (r.next_reservation) {
        setNextReserveNotify({
          ...r.next_reservation,
          book_title: returnModal.title,
          book_cover: returnModal.cover_url,
        });
      }
      setReturnModal(null); setDamageNote('');
      loadActiveRecords();
      loadAllRecords();
    } catch (e: any) { showMsg('error', e.message); }
  };

  useEffect(() => {
    if (tab === 'return') loadActiveRecords();
  }, [tab, returnSearch]);

  useEffect(() => {
    if (tab === 'records') loadAllRecords();
  }, [tab, recordFilter, recordPage]);

  const statusConfig: any = {
    borrowed: { label: '借阅中', color: 'bg-primary-50 text-primary-700 border-primary-200', icon: BookOpen, bgCard: 'bg-primary-50 border-primary-200', textColor: 'text-primary-700' },
    due_soon: { label: '即将到期', color: 'bg-amber-50 text-amber-700 border-amber-200', icon: Clock, bgCard: 'bg-amber-50 border-amber-200', textColor: 'text-amber-700' },
    overdue: { label: '已逾期', color: 'bg-red-50 text-red-700 border-red-200', icon: XCircle, bgCard: 'bg-red-50 border-red-200', textColor: 'text-red-700' },
    returned: { label: '已归还', color: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2, bgCard: 'bg-emerald-50 border-emerald-200', textColor: 'text-emerald-700' },
  };

  const statusGroups = useMemo(() => {
    const groups: any = { borrowed: [], due_soon: [], overdue: [], returned: [] };
    allRecords.forEach(r => {
      if (groups[r.status]) groups[r.status].push(r);
    });
    return groups;
  }, [allRecords]);

  const totalPages = Math.ceil(recordTotal / pageSize);

  const renderKanbanColumn = (status: string, records: any[]) => {
    const cfg = statusConfig[status];
    const Icon = cfg.icon;
    return (
      <div className={`rounded-xl border ${cfg.bgCard} bg-white/50 flex flex-col min-h-[500px]`}>
        <div className="px-4 py-3 border-b border-inherit flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${cfg.color}`}><Icon size={14} /></div>
            <span className={`font-semibold text-sm ${cfg.textColor}`}>{cfg.label}</span>
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${cfg.color}`}>{records.length}</span>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2 max-h-[600px]">
          {records.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">暂无记录</div>
          ) : (
            records.map(r => (
              <div key={r.id} className="bg-white rounded-lg border border-slate-200 p-3 hover:shadow-sm transition cursor-pointer">
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-12 rounded bg-slate-100 overflow-hidden flex-shrink-0">
                    {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : null}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm text-slate-800 truncate">{r.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5">👤 {r.name}</div>
                    <div className="text-xs text-slate-400 mt-1 font-mono">{r.due_date ? '应还: ' + r.due_date : ''}</div>
                    {r.fine_amount > 0 && <div className="text-xs text-red-600 font-medium mt-0.5">罚款 ¥{parseFloat(r.fine_amount).toFixed(2)}</div>}
                    {r.status !== 'returned' && (
                      <button
                        onClick={(e) => { e.stopPropagation(); openReturn(r); }}
                        className="mt-2 w-full text-xs py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-600 text-white font-medium"
                      >立即归还</button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">借还登记</h1>
        <p className="text-sm text-slate-500 mt-1">扫描条码完成图书的借阅与归还登记</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-1.5 mb-6 inline-flex">
        {tabs.map(t => (
          <button key={t.id} onClick={() => { setTab(t.id); setRecordPage(1); setRecordFilter('all'); }} className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition ${tab === t.id ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50'}`}>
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
                <div className="flex items-center gap-4 text-sm flex-wrap">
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
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <TrendingDown size={18} className="text-emerald-600" />
              <h3 className="font-semibold text-slate-800">待归还图书</h3>
              <span className="text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">{activeRecords.length} 本在借</span>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Search size={14} className="text-slate-400" />
              <input
                value={returnSearch}
                onChange={e => setReturnSearch(e.target.value)}
                placeholder="搜索书名/读者/证号..."
                className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 outline-none focus:border-primary-400 w-56"
              />
            </div>
          </div>
          {activeRecords.length === 0 ? (
            <div className="py-20 text-center text-slate-400">
              <CheckCircle2 size={56} className="mx-auto mb-3 text-emerald-400" />
              <p className="text-base">所有图书均已归还 🎉</p>
              <p className="text-xs mt-1">太棒了，没有逾期和未归还的图书</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeRecords.map(r => {
                const cfg = statusConfig[r.status];
                const Icon = cfg.icon;
                return (
                  <div key={r.id} className="p-4 flex items-center gap-4 hover:bg-slate-50 transition">
                    <div className="w-12 h-16 rounded-md bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
                      {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={18} className="text-slate-400" /></div>}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-slate-800">{r.title}</div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                        <span>👤 {r.name}</span>
                        <span>📇 {r.card_number}</span>
                        <span>📅 借：{r.borrow_date}</span>
                        <span className={r.status === 'overdue' ? 'text-red-600 font-semibold' : r.status === 'due_soon' ? 'text-amber-600 font-medium' : ''}>⏰ 应还：{r.due_date}</span>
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
              <button key={s} onClick={() => { setRecordFilter(s); setRecordPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${recordFilter === s ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                {s === 'all' ? '全部' : statusConfig[s]?.label || s}
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-400">共 {recordTotal} 条记录</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {['borrowed', 'due_soon', 'overdue', 'returned'].map(status => (
              <div key={status}>
                {renderKanbanColumn(status, statusGroups[status] || [])}
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-1 p-3 mt-4">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setRecordPage(p)} className={`w-8 h-8 rounded text-xs font-medium ${recordPage === p ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{p}</button>
              ))}
            </div>
          )}
        </div>
      )}

      {returnModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setReturnModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <RotateCcw size={20} className="text-emerald-600" /> 归还确认
              </h3>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                <div className="w-14 h-20 rounded-lg bg-slate-200 overflow-hidden flex-shrink-0">
                  {returnModal.cover_url ? <img src={returnModal.cover_url} className="w-full h-full object-cover" /> : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800">{returnModal.title}</div>
                  <div className="text-sm text-slate-500 mt-1">读者：{returnModal.name}（{returnModal.card_number}）</div>
                  <div className="text-xs text-slate-400 mt-0.5">借出：{returnModal.borrow_date} / 应还：{returnModal.due_date}</div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">损坏/异常备注（选填）</label>
                <textarea value={damageNote} onChange={e => setDamageNote(e.target.value)} rows={3} placeholder="例如：封面轻微折痕、封底有污渍等" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-primary-500 text-sm resize-none" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end bg-slate-50">
              <button onClick={() => setReturnModal(null)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-white text-sm">取消</button>
              <button onClick={handleReturn} className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm flex items-center gap-2">
                <Check size={16} /> 确认归还
              </button>
            </div>
          </div>
        </div>
      )}

      {nextReserveNotify && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setNextReserveNotify(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-amber-100 bg-gradient-to-r from-amber-50 to-orange-50">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                  <Bell size={22} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800">有下一位预约读者</h3>
                  <p className="text-sm text-slate-500 mt-0.5">系统已发送通知，请联系读者到馆借阅</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                <div className="w-12 h-16 rounded-lg bg-slate-200 overflow-hidden flex-shrink-0">
                  {nextReserveNotify.book_cover ? <img src={nextReserveNotify.book_cover} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={16} className="text-slate-400" /></div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800 text-sm">{nextReserveNotify.book_title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">当前还有 {nextReserveNotify.queue_count} 人排队</div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-medium text-slate-700 flex items-center gap-2">
                  <UserCheck size={16} className="text-emerald-600" /> 下一位预约读者
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                    <div className="text-xs text-emerald-600 mb-1">姓名</div>
                    <div className="font-semibold text-emerald-800">{nextReserveNotify.reader_name}</div>
                  </div>
                  <div className="bg-blue-50 rounded-xl p-3 border border-blue-100">
                    <div className="text-xs text-blue-600 mb-1">证号</div>
                    <div className="font-semibold text-blue-800 font-mono text-sm">{nextReserveNotify.card_number}</div>
                  </div>
                </div>
                {nextReserveNotify.phone && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
                    <div className="text-xs text-slate-500 mb-1">联系电话</div>
                    <div className="font-semibold text-slate-700">{nextReserveNotify.phone}</div>
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200">
                <CalendarClock size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-amber-800">
                  预约保留期限为3天，请提醒读者尽快到馆办理借阅手续，逾期将自动取消预约。
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end bg-slate-50">
              <button onClick={() => setNextReserveNotify(null)} className="px-5 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-medium text-sm">
                我知道了
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
