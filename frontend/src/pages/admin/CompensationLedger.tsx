import { useEffect, useState } from 'react';
import { DollarSign, Search, Filter, AlertTriangle, CheckCircle2, XCircle, BookOpen, User, FileText } from 'lucide-react';
import { api } from '../../api';
import AdminLayout from './AdminLayout';

export default function CompensationLedger() {
  const [list, setList] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [paidFilter, setPaidFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 15;
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const r = await api.compensations.list({
        type: typeFilter,
        paid: paidFilter,
        search: search.trim() || undefined,
        page,
        pageSize,
      });
      setList(r.list || []);
      setStats(r.stats || {});
      setTotal(r.total || 0);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [typeFilter, paidFilter, page]);

  const handleSearch = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') { setPage(1); load(); }
  };

  const totalPages = Math.ceil(total / pageSize);

  const typeLabel = (t: string) => t === 'damage' ? '损坏赔偿' : '丢失赔偿';
  const typeColor = (t: string) => t === 'damage' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200';

  const statCards = [
    { label: '赔偿总金额', value: `¥${parseFloat(stats.total_amount || 0).toFixed(2)}`, icon: DollarSign, color: 'from-violet-500 to-indigo-600', bg: 'bg-violet-50' },
    { label: '已收款', value: `¥${parseFloat(stats.paid_amount || 0).toFixed(2)}`, icon: CheckCircle2, color: 'from-emerald-500 to-teal-600', bg: 'bg-emerald-50' },
    { label: '待收款', value: `¥${parseFloat(stats.unpaid_amount || 0).toFixed(2)}`, icon: AlertTriangle, color: 'from-amber-500 to-orange-600', bg: 'bg-amber-50' },
    { label: '损坏 / 丢失', value: `${stats.damage_count || 0} / ${stats.loss_count || 0}`, icon: FileText, color: 'from-slate-500 to-slate-700', bg: 'bg-slate-50' },
  ];

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">赔偿台账</h1>
        <p className="text-sm text-slate-500 mt-1">损坏与丢失赔偿的登记、查询和统计</p>
      </div>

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
                  <div className="text-lg font-bold text-slate-800">{card.value}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex flex-wrap items-center gap-3">
        <Filter size={16} className="text-slate-400" />
        <span className="text-sm text-slate-600">类型：</span>
        {['all', 'damage', 'loss'].map(t => (
          <button key={t} onClick={() => { setTypeFilter(t); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${typeFilter === t ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {t === 'all' ? '全部' : typeLabel(t)}
          </button>
        ))}
        <span className="text-sm text-slate-600 ml-4">收款状态：</span>
        {['all', 'true', 'false'].map(p => (
          <button key={p} onClick={() => { setPaidFilter(p); setPage(1); }} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${paidFilter === p ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {p === 'all' ? '全部' : p === 'true' ? '已收款' : '未收款'}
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
              <th className="px-4 py-3 text-center font-medium">类型</th>
              <th className="px-4 py-3 text-right font-medium">赔偿金额</th>
              <th className="px-4 py-3 text-center font-medium">收款状态</th>
              <th className="px-4 py-3 text-left font-medium">日期</th>
              <th className="px-4 py-3 text-left font-medium">备注</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.map(r => (
              <tr key={r.id} className="hover:bg-slate-50/50 cursor-pointer" onClick={() => setDetail(r)}>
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
                <td className="px-4 py-3 text-center">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${typeColor(r.compensation_type)}`}>
                    {typeLabel(r.compensation_type)}
                  </span>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-slate-800">
                  ¥{parseFloat(r.compensation_amount || 0).toFixed(2)}
                </td>
                <td className="px-4 py-3 text-center">
                  {r.compensation_paid ? (
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-medium">
                      <CheckCircle2 size={14} /> 已收款
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-600 font-medium">
                      <XCircle size={14} /> 待收款
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-slate-500">{r.return_date || r.borrow_date}</td>
                <td className="px-4 py-3 text-xs text-slate-500 max-w-[180px] truncate" title={r.damage_note || r.loss_note || ''}>
                  {r.damage_note || r.loss_note || '-'}
                </td>
              </tr>
            ))}
            {list.length === 0 && !loading && (
              <tr><td colSpan={7} className="p-12 text-center text-slate-400">暂无赔偿记录</td></tr>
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

      {detail && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">赔偿详情</h3>
              <button onClick={() => setDetail(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                <XCircle size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                <div className="w-12 h-16 rounded-lg bg-slate-200 overflow-hidden flex-shrink-0">
                  {detail.cover_url ? <img src={detail.cover_url} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={18} className="text-slate-400" /></div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-slate-800">{detail.title}</div>
                  <div className="text-sm text-slate-500 mt-0.5">读者：{detail.name}（{detail.card_number}）</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-slate-500 mb-1">赔偿类型</div>
                  <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium border ${typeColor(detail.compensation_type)}`}>
                    {typeLabel(detail.compensation_type)}
                  </span>
                </div>
                <div>
                  <div className="text-xs text-slate-500 mb-1">收款状态</div>
                  {detail.compensation_paid ? (
                    <span className="inline-flex items-center gap-1 text-sm text-emerald-600 font-medium"><CheckCircle2 size={14} /> 已收款</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-sm text-amber-600 font-medium"><AlertTriangle size={14} /> 待收款</span>
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 mb-1">赔偿金额</div>
                <div className="text-3xl font-bold text-slate-800">¥{parseFloat(detail.compensation_amount || 0).toFixed(2)}</div>
              </div>

              {detail.damage_note && (
                <div>
                  <div className="text-xs text-slate-500 mb-1">损坏说明</div>
                  <div className="text-sm text-slate-700 bg-amber-50 rounded-lg p-3 border border-amber-100">{detail.damage_note}</div>
                </div>
              )}
              {detail.loss_note && (
                <div>
                  <div className="text-xs text-slate-500 mb-1">丢失说明</div>
                  <div className="text-sm text-slate-700 bg-red-50 rounded-lg p-3 border border-red-100">{detail.loss_note}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4 text-xs text-slate-500">
                <div>借出日期：{detail.borrow_date}</div>
                <div>应还日期：{detail.due_date}</div>
                {detail.return_date && <div>归还/赔偿日期：{detail.return_date}</div>}
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end bg-slate-50">
              <button onClick={() => setDetail(null)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-white text-sm">关闭</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
