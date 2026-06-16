import { useEffect, useState } from 'react';
import { FileWarning, AlertTriangle, BookX, Wrench, DollarSign, Search, CheckCircle2, XCircle } from 'lucide-react';
import { api } from '../../api';
import AdminLayout from './AdminLayout';

export default function AdminCompensation() {
  const [overdue, setOverdue] = useState<any[]>([]);
  const [borrowed, setBorrowed] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<any>(null);
  const [modal, setModal] = useState<{ record: any; type: 'damage' | 'loss' } | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const load = async () => {
    setLoading(true);
    const [ov, recs] = await Promise.all([api.stats.overdueList(), api.borrow.records({ status: 'all', pageSize: 100 })]);
    setOverdue(ov);
    setBorrowed(recs.list.filter((r: any) => r.status !== 'returned'));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const showMsg = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const openModal = (record: any, type: 'damage' | 'loss') => {
    setModal({ record, type });
    setAmount(type === 'loss' ? '50.00' : '10.00');
    setNote('');
  };

  const handleSubmit = async () => {
    if (!modal) return;
    setProcessing(modal.record.id);
    try {
      const result = await api.borrow.compensation(modal.record.id, {
        compensation_amount: parseFloat(amount) || 0,
        note,
        type: modal.type,
      });
      const typeLabel = modal.type === 'damage' ? '损坏' : '丢失';
      const extra = result.record?.compensation_amount ? `，赔偿金额 ￥${parseFloat(result.record.compensation_amount).toFixed(2)}` : '';
      showMsg('success', `${typeLabel}赔偿登记成功${extra}！`);
      setModal(null);
      load();
    } catch (e: any) {
      showMsg('error', e.message || '登记失败，请重试');
    }
    setProcessing(null);
  };

  return (
    <AdminLayout>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2"><FileWarning className="text-amber-500" /> 赔偿处理</h1>
        <p className="text-sm text-slate-500 mt-1">处理图书损坏、丢失及逾期罚款的赔偿流程</p>
      </div>

      {msg && (
        <div className={`mb-6 p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${
          msg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {msg.type === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-red-500 to-rose-600 text-white rounded-2xl p-5 shadow-lg shadow-red-500/20">
          <div className="flex items-center justify-between">
            <AlertTriangle size={28} className="text-red-100" />
            <span className="text-3xl font-bold">{overdue.length}</span>
          </div>
          <div className="text-red-50 mt-3 text-sm">逾期未还</div>
          <div className="text-red-100 text-xs mt-1">累计罚款 ￥{overdue.reduce((s, r) => s + r.fine_amount, 0).toFixed(2)}</div>
        </div>
        <div className="bg-gradient-to-br from-amber-500 to-orange-600 text-white rounded-2xl p-5 shadow-lg shadow-amber-500/20">
          <div className="flex items-center justify-between">
            <Wrench size={28} className="text-amber-100" />
            <span className="text-3xl font-bold">{borrowed.filter((r: any) => r.status !== 'returned').length}</span>
          </div>
          <div className="text-amber-50 mt-3 text-sm">借出中图书</div>
          <div className="text-amber-100 text-xs mt-1">可能需要赔偿处理</div>
        </div>
        <div className="bg-gradient-to-br from-slate-600 to-slate-800 text-white rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between">
            <BookX size={28} className="text-slate-300" />
            <span className="text-3xl font-bold">￥{overdue.reduce((s, r) => s + r.fine_amount, 0).toFixed(2)}</span>
          </div>
          <div className="text-slate-200 mt-3 text-sm">待收罚款总额</div>
          <div className="text-slate-400 text-xs mt-1">逾期产生的累计罚款</div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <AlertTriangle size={18} className="text-red-500" /> 逾期未还清单
            <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full">{overdue.length} 条</span>
          </h3>
        </div>
        {loading ? (
          <div className="p-12 text-center text-slate-400">加载中...</div>
        ) : overdue.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <CheckCircle2 size={48} className="mx-auto mb-3 text-emerald-400" />
            <p>🎉 暂无逾期记录</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left font-medium">读者</th>
                  <th className="px-4 py-3 text-left font-medium">图书</th>
                  <th className="px-4 py-3 text-left font-medium">应还日期</th>
                  <th className="px-4 py-3 text-center font-medium">逾期天数</th>
                  <th className="px-4 py-3 text-right font-medium">累计罚款</th>
                  <th className="px-4 py-3 text-center font-medium">状态</th>
                  <th className="px-4 py-3 text-right font-medium">处理</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overdue.map(r => (
                  <tr key={r.id} className="hover:bg-red-50/30">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-800">{r.name}</div>
                      <div className="text-xs text-slate-400">{r.card_number} · {r.phone}</div>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-700">{r.title}</td>
                    <td className="px-4 py-3 text-red-600 font-medium">{r.due_date}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-red-100 text-red-700 font-bold text-sm">{r.overdue_days} 天</span>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-amber-600 text-base">¥ {r.fine_amount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 text-red-700 border border-red-100">
                        <XCircle size={11} /> 已逾期
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => openModal(r, 'damage')} className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-medium flex items-center gap-1 border border-amber-100">
                          <Wrench size={12} /> 损坏
                        </button>
                        <button onClick={() => openModal(r, 'loss')} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-xs font-medium flex items-center gap-1 border border-red-100">
                          <BookX size={12} /> 丢失
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <Search size={18} className="text-slate-400" /> 在借图书赔偿登记
            <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{borrowed.filter((r: any) => r.status !== 'returned').length} 册</span>
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {borrowed.filter((r: any) => r.status !== 'returned').map(r => (
            <div key={r.id} className="px-5 py-4 flex items-center gap-4 hover:bg-slate-50/50">
              <div className="w-12 h-16 rounded-md bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
                {r.cover_url ? <img src={r.cover_url} className="w-full h-full object-cover" /> : null}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-slate-800">{r.title}</div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 mt-1">
                  <span>👤 {r.name}</span>
                  <span>📇 {r.card_number}</span>
                  <span>📅 借：{r.borrow_date}</span>
                  <span>⏰ 应还：{r.due_date}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openModal(r, 'damage')} className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium shadow-sm flex items-center gap-1.5">
                  <Wrench size={14} /> 损坏赔偿
                </button>
                <button onClick={() => openModal(r, 'loss')} className="px-4 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-sm font-medium shadow-sm flex items-center gap-1.5">
                  <BookX size={14} /> 丢失赔偿
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className={`px-6 py-5 border-b border-slate-100 text-white ${modal.type === 'damage' ? 'bg-gradient-to-r from-amber-500 to-orange-600' : 'bg-gradient-to-r from-red-500 to-rose-600'}`}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                  {modal.type === 'damage' ? <Wrench size={22} /> : <BookX size={22} />}
                </div>
                <div>
                  <h2 className="text-xl font-bold">{modal.type === 'damage' ? '🔧 图书损坏赔偿登记' : '📕 图书丢失赔偿登记'}</h2>
                  <p className="text-xs opacity-90 mt-0.5">请如实填写情况说明与赔偿金额</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div className="w-14 h-20 rounded-md bg-white overflow-hidden border border-slate-200 shadow-sm">
                  {modal.record.cover_url ? <img src={modal.record.cover_url} className="w-full h-full object-cover" /> : null}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-slate-800">{modal.record.title}</div>
                  <div className="text-sm text-slate-500 mt-0.5">👤 {modal.record.name} · {modal.record.card_number}</div>
                  <div className="text-xs text-slate-400 mt-1.5">ISBN：{modal.record.isbn}</div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5 flex items-center gap-1.5">
                  <DollarSign size={15} /> 赔偿金额（元）
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg">¥</span>
                  <input type="number" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} className="w-full pl-10 pr-4 py-3.5 rounded-xl border-2 border-slate-200 outline-none focus:border-primary-500 text-xl font-bold text-slate-800" />
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  💡 建议：轻微损坏10-30元，严重损坏30-80元，丢失按图书定价1-3倍赔偿
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">情况说明</label>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={4} placeholder={`请详细描述${modal.type === 'damage' ? '损坏' : '丢失'}原因、部位、程度等情况...`} className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:border-primary-500 text-sm resize-none" />
              </div>
              {modal.type === 'loss' && (
                <div className="p-4 bg-red-50 rounded-xl border border-red-100 text-xs text-red-700">
                  ⚠️ <b>注意：</b>确认丢失后系统将自动：<br />
                  1. 将该借阅记录标记为已归还<br />
                  2. 馆藏数量自动扣减1册
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setModal(null)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 text-sm">取消</button>
              <button onClick={handleSubmit} disabled={processing === modal.record.id} className={`px-5 py-2.5 rounded-xl text-white font-medium disabled:opacity-60 text-sm flex items-center gap-2 ${modal.type === 'damage' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'}`}>
                <DollarSign size={15} /> 确认赔偿（已收款）
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
