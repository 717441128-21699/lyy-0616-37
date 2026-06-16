import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Calendar, Hash, Building2, User as UserIcon, AlertCircle, CheckCircle, QrCode, ListTodo, History, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { api } from '../api';
import type { Book, Reservation } from '../types';

export default function BookDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [book, setBook] = useState<Book | null>(null);
  const [cardNumber, setCardNumber] = useState('');
  const [reserveCard, setReserveCard] = useState('');
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [modal, setModal] = useState<'borrow' | 'reserve' | null>(null);
  const [inventoryLogs, setInventoryLogs] = useState<any[]>([]);
  const [invLoading, setInvLoading] = useState(false);

  const changeTypeMap: any = {
    borrow: { label: '借出', icon: TrendingDown, color: 'text-primary-600 bg-primary-50' },
    return: { label: '归还', icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
    loss: { label: '丢失赔偿', icon: AlertCircle, color: 'text-red-600 bg-red-50' },
    damage: { label: '损坏赔偿', icon: Minus, color: 'text-amber-600 bg-amber-50' },
    manual: { label: '人工调整', icon: History, color: 'text-slate-600 bg-slate-50' },
  };

  useEffect(() => {
    if (id) {
      const bid = parseInt(id);
      api.books.get(bid).then(b => { setBook(b); setLoading(false); }).catch(() => setLoading(false));
      setInvLoading(true);
      api.inventory.logs(bid, { pageSize: 10 }).then(r => { setInventoryLogs(r.list || []); }).catch(() => {}).finally(() => setInvLoading(false));
    }
  }, [id]);

  const showMsg = (type: 'success' | 'error', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const handleBorrow = async () => {
    if (!cardNumber.trim()) return showMsg('error', '请输入读者证号');
    if (!book) return;
    try {
      await api.borrow.create({ card_number: cardNumber.trim(), isbn: book.isbn });
      showMsg('success', '借阅登记成功！');
      setModal(null); setCardNumber('');
      if (id) api.books.get(parseInt(id)).then(setBook);
    } catch (e: any) {
      showMsg('error', e.message);
    }
  };

  const handleReserve = async () => {
    if (!reserveCard.trim()) return showMsg('error', '请输入读者证号');
    if (!book) return;
    try {
      await api.reserve.create({ card_number: reserveCard.trim(), isbn: book.isbn });
      showMsg('success', '预约成功！图书归还后将通知您。');
      setModal(null); setReserveCard('');
      if (id) api.books.get(parseInt(id)).then(setBook);
    } catch (e: any) {
      showMsg('error', e.message);
    }
  };

  if (loading) return <div className="max-w-5xl mx-auto px-4 py-6"><div className="animate-pulse space-y-4"><div className="h-8 bg-slate-200 rounded w-32" /><div className="bg-white rounded-xl border border-slate-200 h-96" /></div></div>;
  if (!book) return <div className="max-w-5xl mx-auto px-4 py-16 text-center text-slate-500">图书不存在</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {msg && (
        <div className={`mb-4 p-4 rounded-xl border flex items-center gap-3 ${
          msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {msg.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span className="text-sm font-medium">{msg.text}</span>
        </div>
      )}

      <button onClick={() => nav(-1)} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary-600 mb-4">
        <ArrowLeft size={16} /> 返回
      </button>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="md:flex">
          <div className="md:w-80 bg-gradient-to-br from-slate-100 to-slate-50 p-6 flex items-center justify-center">
            <div className="w-full max-w-[220px] aspect-[3/4] rounded-xl overflow-hidden shadow-lg border border-slate-200 bg-white">
              {book.cover_url ? (
                <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
                  <BookOpen size={64} className="text-primary-600" />
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 p-6">
            <div className="flex items-start justify-between mb-3">
              <div>
                <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-primary-50 text-primary-700 mb-2">{book.category}</span>
                <h1 className="text-2xl font-bold text-slate-800">{book.title}</h1>
              </div>
              <div className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                book.is_available ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
              }`}>
                {book.is_available ? `✓ 在馆 ${book.available_count}/${book.total_quantity}` : '✕ 已借完'}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm mb-5">
              <div className="flex items-center gap-2 text-slate-600"><UserIcon size={15} className="text-slate-400" /><span>作者：</span><span className="font-medium text-slate-800">{book.author}</span></div>
              <div className="flex items-center gap-2 text-slate-600"><Hash size={15} className="text-slate-400" /><span>ISBN：</span><span className="font-mono text-slate-800">{book.isbn}</span></div>
              {book.publisher && <div className="flex items-center gap-2 text-slate-600"><Building2 size={15} className="text-slate-400" /><span>出版社：</span><span className="font-medium text-slate-800">{book.publisher}</span></div>}
              {book.published_date && <div className="flex items-center gap-2 text-slate-600"><Calendar size={15} className="text-slate-400" /><span>出版年：</span><span className="font-medium text-slate-800">{book.published_date}</span></div>}
              <div className="flex items-center gap-2 text-slate-600"><BookOpen size={15} className="text-slate-400" /><span>借阅次数：</span><span className="font-medium text-primary-600">{book.borrow_count} 次</span></div>
              <div className="flex items-center gap-2 text-slate-600"><QrCode size={15} className="text-slate-400" /><span>馆藏数量：</span><span className="font-medium text-slate-800">{book.total_quantity} 册</span></div>
            </div>

            {book.description && (
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-slate-700 mb-2">📖 内容简介</h3>
                <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-lg p-4 border border-slate-100">{book.description}</p>
              </div>
            )}

            <div className="flex gap-3">
              {book.is_available ? (
                <button onClick={() => setModal('borrow')} className="flex-1 bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-xl transition shadow-sm">
                  扫码/登记借阅
                </button>
              ) : (
                <button onClick={() => setModal('reserve')} className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-medium py-3 rounded-xl transition shadow-sm">
                  🔔 预约此书
                </button>
              )}
            </div>
          </div>
        </div>

        {book.reservations && book.reservations.length > 0 && (
          <div className="border-t border-slate-100 p-6 bg-slate-50/50">
            <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
              <ListTodo size={16} className="text-amber-500" /> 预约排队（{book.reservations.length}人）
            </h3>
            <div className="space-y-2">
              {book.reservations.map((r: Reservation, i) => (
                <div key={r.id} className="flex items-center justify-between bg-white rounded-lg px-4 py-2.5 border border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${i === 0 ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500'}`}>{i + 1}</div>
                    <div>
                      <div className="text-sm font-medium text-slate-800">{r.reader_name}</div>
                      <div className="text-xs text-slate-400">证号：{r.card_number}</div>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500">{r.reservation_date}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <History size={16} className="text-primary-500" /> 库存变化明细
          </h3>
          {invLoading ? (
            <div className="py-8 text-center"><div className="w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" /></div>
          ) : inventoryLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">暂无库存变化记录</div>
          ) : (
            <div className="space-y-2">
              {inventoryLogs.map((log: any) => {
                const cfg = changeTypeMap[log.change_type] || { label: log.change_type, icon: Minus, color: 'text-slate-600 bg-slate-50' };
                const Icon = cfg.icon;
                return (
                  <div key={log.id} className="flex items-center gap-3 bg-slate-50/50 rounded-lg px-4 py-2.5">
                    <div className={`p-1.5 rounded-md ${cfg.color}`}><Icon size={14} /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-slate-800">{cfg.label}</span>
                        {log.available_change !== 0 && (
                          <span className={`text-xs font-semibold ${log.available_change > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            可借 {log.available_change > 0 ? '+' : ''}{log.available_change}
                          </span>
                        )}
                        {log.total_change !== 0 && (
                          <span className={`text-xs font-semibold ${log.total_change > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            馆藏 {log.total_change > 0 ? '+' : ''}{log.total_change}
                          </span>
                        )}
                      </div>
                      {log.note && <div className="text-xs text-slate-500 mt-0.5 truncate">{log.note}</div>}
                    </div>
                    <div className="text-xs text-slate-400 whitespace-nowrap">
                      {log.created_at ? new Date(log.created_at).toLocaleDateString('zh-CN') : ''}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-slate-800 mb-4">{modal === 'borrow' ? '📝 借阅登记' : '🔔 预约登记'}</h2>
            <p className="text-sm text-slate-500 mb-4">《{book.title}》</p>
            <label className="block text-sm font-medium text-slate-700 mb-2">读者证号</label>
            <input
              value={modal === 'borrow' ? cardNumber : reserveCard}
              onChange={e => modal === 'borrow' ? setCardNumber(e.target.value) : setReserveCard(e.target.value)}
              placeholder="例如：R20240001"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-primary-500 focus:ring-4 ring-primary-100 outline-none mb-5"
              onKeyDown={e => e.key === 'Enter' && (modal === 'borrow' ? handleBorrow() : handleReserve())}
            />
            <div className="flex gap-3">
              <button onClick={() => setModal(null)} className="flex-1 py-3 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50">取消</button>
              <button onClick={modal === 'borrow' ? handleBorrow : handleReserve} className="flex-1 py-3 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700">
                确认{modal === 'borrow' ? '借阅' : '预约'}
              </button>
            </div>
            <p className="text-xs text-slate-400 mt-4 text-center">💡 示例读者证号：R20240001 / R20240002 / R20240003</p>
          </div>
        </div>
      )}
    </div>
  );
}
