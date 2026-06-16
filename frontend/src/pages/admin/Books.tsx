import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, BookOpen, Loader2, Upload, X, Sparkles, History, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { api } from '../../api';
import type { Book } from '../../types';
import AdminLayout from './AdminLayout';

const emptyBook = { isbn: '', title: '', author: '', category: '未分类', publisher: '', published_date: '', description: '', cover_url: '', total_quantity: 1 };

export default function AdminBooks() {
  const [books, setBooks] = useState<Book[]>([]);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [form, setForm] = useState<any>({ ...emptyBook });
  const [lookupLoading, setLookupLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;
  const [inventoryModal, setInventoryModal] = useState<Book | null>(null);
  const [inventoryLogs, setInventoryLogs] = useState<any[]>([]);
  const [invLoading, setInvLoading] = useState(false);

  const showMsg = (t: any, text: string) => { setMsg({ type: t, text }); setTimeout(() => setMsg(null), 3000); };

  const load = async () => {
    const [b, c] = await Promise.all([
      api.books.list({ search, category: cat, page, pageSize }),
      api.books.categories(),
    ]);
    setBooks(b.books); setTotal(b.total); setCategories(c);
  };

  useEffect(() => { load(); }, [search, cat, page]);

  const openAdd = () => { setEditing(null); setForm({ ...emptyBook }); setModal(true); };
  const openEdit = (b: Book) => { setEditing(b); setForm({ ...b }); setModal(true); };

  const handleLookup = async () => {
    if (!form.isbn.trim()) return showMsg('error', '请先输入ISBN');
    setLookupLoading(true);
    try {
      const d = await api.books.lookup(form.isbn.trim());
      setForm(f => ({ ...f, ...d, total_quantity: f.total_quantity || 1 }));
      showMsg('success', `已从OpenLibrary获取元数据${d.title ? `：《${d.title}》` : ''}`);
    } catch (e: any) { showMsg('error', e.message); }
    setLookupLoading(false);
  };

  const handleSubmit = async () => {
    if (!form.isbn || !form.title || !form.author) return showMsg('error', 'ISBN、书名、作者不能为空');
    setSubmitting(true);
    try {
      if (editing) {
        await api.books.update(editing.id, form);
        showMsg('success', '修改成功');
      } else {
        await api.books.create(form);
        showMsg('success', '添加成功');
      }
      setModal(false); load();
    } catch (e: any) { showMsg('error', e.message); }
    setSubmitting(false);
  };

  const handleDelete = async (b: Book) => {
    if (!confirm(`确定删除《${b.title}》？\n有未归还记录时无法删除。`)) return;
    try { await api.books.delete(b.id); showMsg('success', '删除成功'); load(); }
    catch (e: any) { showMsg('error', e.message); }
  };

  const openInventoryLog = async (b: Book) => {
    setInventoryModal(b);
    setInvLoading(true);
    try {
      const r = await api.inventory.logs(b.id, { pageSize: 20 });
      setInventoryLogs(r.list || []);
    } catch (e) { console.error(e); }
    setInvLoading(false);
  };

  const changeTypeMap: any = {
    borrow: { label: '借出', icon: TrendingDown, color: 'text-primary-600 bg-primary-50' },
    return: { label: '归还', icon: TrendingUp, color: 'text-emerald-600 bg-emerald-50' },
    loss: { label: '丢失赔偿', icon: X, color: 'text-red-600 bg-red-50' },
    damage: { label: '损坏赔偿', icon: Minus, color: 'text-amber-600 bg-amber-50' },
    manual: { label: '人工调整', icon: History, color: 'text-slate-600 bg-slate-50' },
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">图书管理</h1>
          <p className="text-sm text-slate-500 mt-1">共 {total} 种图书 · 录入新书或维护馆藏信息</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-medium px-4 py-2.5 rounded-xl shadow-sm">
          <Plus size={18} /> 录入新书
        </button>
      </div>

      {msg && (
        <div className={`mb-4 p-3.5 rounded-xl border flex items-center gap-2 text-sm ${
          msg.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}><span>{msg.type === 'success' ? '✅' : '⚠️'}</span>{msg.text}</div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="搜索书名/作者/ISBN" className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:border-primary-500" />
        </div>
        <select value={cat} onChange={e => { setCat(e.target.value); setPage(1); }} className="px-3 py-2 rounded-lg border border-slate-200 text-sm outline-none bg-white">
          <option value="">全部分类</option>
          {categories.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left font-medium">图书</th>
                <th className="px-4 py-3 text-left font-medium">ISBN</th>
                <th className="px-4 py-3 text-left font-medium">分类</th>
                <th className="px-4 py-3 text-center font-medium">馆藏</th>
                <th className="px-4 py-3 text-center font-medium">可借</th>
                <th className="px-4 py-3 text-center font-medium">借阅次数</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {books.map(b => (
                <tr key={b.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-14 rounded bg-slate-100 overflow-hidden flex-shrink-0 border border-slate-200">
                        {b.cover_url ? <img src={b.cover_url} className="w-full h-full object-cover" onError={e => (e.target as HTMLImageElement).style.display = 'none'} /> : <div className="w-full h-full flex items-center justify-center"><BookOpen size={16} className="text-slate-400" /></div>}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-slate-800 truncate max-w-[200px]">{b.title}</div>
                        <div className="text-xs text-slate-400 truncate">{b.author}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-500">{b.isbn}</td>
                  <td className="px-4 py-3"><span className="px-2 py-1 rounded-md bg-slate-100 text-slate-600 text-xs">{b.category}</span></td>
                  <td className="px-4 py-3 text-center font-semibold">{b.total_quantity}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-semibold ${(b.available_count || 0) > 0 ? 'text-emerald-600' : 'text-amber-600'}`}>{b.available_count}</span>
                  </td>
                  <td className="px-4 py-3 text-center text-primary-600 font-medium">{b.borrow_count}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openInventoryLog(b)} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-primary-600" title="库存明细"><History size={15} /></button>
                      <button onClick={() => openEdit(b)} className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 hover:text-primary-600" title="编辑"><Pencil size={15} /></button>
                      <button onClick={() => handleDelete(b)} className="p-1.5 rounded-md hover:bg-red-50 text-slate-500 hover:text-red-600" title="删除"><Trash2 size={15} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {books.length === 0 && <tr><td colSpan={7} className="p-12 text-center text-slate-400">暂无数据</td></tr>}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-1 p-3 border-t border-slate-100">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)} className={`w-8 h-8 rounded text-xs font-medium ${page === p ? 'bg-primary-600 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{p}</button>
            ))}
          </div>
        )}
      </div>

      {modal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setModal(false)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">{editing ? '✏️ 编辑图书' : '➕ 录入新书'}</h2>
              <button onClick={() => setModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={18} /></button>
            </div>
            <div className="p-6 overflow-y-auto scrollbar-thin space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">ISBN <span className="text-red-500">*</span></label>
                <div className="flex gap-2">
                  <input value={form.isbn} onChange={e => setForm(f => ({ ...f, isbn: e.target.value }))} className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm font-mono" placeholder="9787xxxxxxxxx" />
                  <button onClick={handleLookup} disabled={lookupLoading} className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-violet-500 to-indigo-600 text-white text-sm font-medium flex items-center gap-1.5 disabled:opacity-60 hover:opacity-90">
                    {lookupLoading ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                    {lookupLoading ? '查询中...' : 'API补全'}
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1">💡 输入ISBN后点击"API补全"自动从OpenLibrary获取书名、作者、封面等元数据</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">书名 <span className="text-red-500">*</span></label>
                  <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">作者 <span className="text-red-500">*</span></label>
                  <input value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">分类</label>
                  <input value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" placeholder="例如：计算机/文学/科幻" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">馆藏数量</label>
                  <input type="number" min={1} value={form.total_quantity} onChange={e => setForm(f => ({ ...f, total_quantity: parseInt(e.target.value) || 1 }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">出版社</label>
                  <input value={form.publisher || ''} onChange={e => setForm(f => ({ ...f, publisher: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">出版日期</label>
                  <input value={form.published_date || ''} onChange={e => setForm(f => ({ ...f, published_date: e.target.value }))} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm" placeholder="YYYY-MM" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">封面URL</label>
                <div className="flex gap-2">
                  <input value={form.cover_url || ''} onChange={e => setForm(f => ({ ...f, cover_url: e.target.value }))} className="flex-1 px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm font-mono text-xs" />
                  {form.cover_url && <img src={form.cover_url} className="w-10 h-14 rounded border border-slate-200 object-cover" onError={e => (e.target as HTMLImageElement).style.visibility = 'hidden'} />}
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">内容简介</label>
                <textarea value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3} className="w-full px-3 py-2.5 rounded-lg border border-slate-300 outline-none focus:border-primary-500 text-sm resize-none" />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setModal(false)} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 text-sm">取消</button>
              <button onClick={handleSubmit} disabled={submitting} className="px-5 py-2.5 rounded-xl bg-primary-600 text-white font-medium hover:bg-primary-700 disabled:opacity-60 text-sm flex items-center gap-2">
                {submitting && <Loader2 size={15} className="animate-spin" />}
                {editing ? '保存修改' : '确认录入'}
              </button>
            </div>
          </div>
        </div>
      )}

      {inventoryModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setInventoryModal(null)}>
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[85vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center"><History className="text-primary-600" size={20} /></div>
                <div>
                  <h2 className="text-lg font-bold text-slate-800">库存变化明细</h2>
                  <p className="text-xs text-slate-500">{inventoryModal.title}</p>
                </div>
              </div>
              <button onClick={() => setInventoryModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={18} /></button>
            </div>
            <div className="px-6 py-3 bg-slate-50 border-b border-slate-100 grid grid-cols-3 gap-4">
              <div>
                <div className="text-xs text-slate-500">馆藏总量</div>
                <div className="text-lg font-bold text-slate-800">{inventoryModal.total_quantity}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">可借数量</div>
                <div className="text-lg font-bold text-emerald-600">{(inventoryModal as any).available_count ?? '-'}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">借阅次数</div>
                <div className="text-lg font-bold text-primary-600">{inventoryModal.borrow_count}</div>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto">
              {invLoading ? (
                <div className="py-16 text-center"><Loader2 size={32} className="mx-auto animate-spin text-slate-300" /></div>
              ) : inventoryLogs.length === 0 ? (
                <div className="py-16 text-center text-slate-400">
                  <History size={40} className="mx-auto mb-2 text-slate-300" />
                  <p className="text-sm">暂无库存变化记录</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {inventoryLogs.map((log: any) => {
                    const cfg = changeTypeMap[log.change_type] || { label: log.change_type, icon: Minus, color: 'text-slate-600 bg-slate-50' };
                    const Icon = cfg.icon;
                    return (
                      <div key={log.id} className="px-6 py-3 flex items-center gap-3 hover:bg-slate-50 transition">
                        <div className={`p-2 rounded-lg ${cfg.color}`}><Icon size={16} /></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm text-slate-800">{cfg.label}</span>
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
                        <div className="text-right flex-shrink-0">
                          <div className="text-xs text-slate-400">
                            {log.created_at ? new Date(log.created_at).toLocaleString('zh-CN') : ''}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
