import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search as SearchIcon, BookOpen, Filter, ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api';
import type { Book } from '../types';

const StatusBadge = ({ available, count }: { available: boolean; count: number }) => (
  <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
    available ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
  }`}>
    <span className={`w-1.5 h-1.5 rounded-full ${available ? 'bg-emerald-500' : 'bg-amber-500'}`} />
    {available ? `在馆 ${count}册` : '已借完'}
  </span>
);

const BookCard = ({ book }: { book: Book }) => (
  <Link to={`/book/${book.id}`} className="group bg-white rounded-xl overflow-hidden border border-slate-200 hover:shadow-lg hover:border-primary-200 transition-all duration-200">
    <div className="aspect-[3/4] bg-slate-100 overflow-hidden relative">
      {book.cover_url ? (
        <img src={book.cover_url} alt={book.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" onError={(e) => { (e.target as HTMLImageElement).src = ''; }} />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary-100 to-primary-200">
          <BookOpen className="text-primary-600" size={48} />
        </div>
      )}
      <div className="absolute top-2 right-2">
        <StatusBadge available={!!book.is_available} count={book.available_count || 0} />
      </div>
      <div className="absolute top-2 left-2 bg-slate-900/70 text-white text-[10px] px-2 py-0.5 rounded">
        {book.category}
      </div>
    </div>
    <div className="p-3">
      <h3 className="font-semibold text-slate-800 truncate text-sm">{book.title}</h3>
      <p className="text-xs text-slate-500 mt-0.5 truncate">{book.author}</p>
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
        <span className="text-[11px] text-slate-400">借阅 {book.borrow_count} 次</span>
        <span className="text-[11px] text-primary-600 font-medium group-hover:underline">查看详情 →</span>
      </div>
    </div>
  </Link>
);

export default function ReaderHome() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<string[]>(['全部']);
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('全部');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const pageSize = 12;

  const load = async () => {
    setLoading(true);
    try {
      const [b, c] = await Promise.all([
        api.books.list({ search, category: cat, page, pageSize }),
        api.books.categories(),
      ]);
      setBooks(b.books);
      setTotal(b.total);
      setCategories(['全部', ...c]);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, [search, cat, page]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="bg-gradient-to-r from-primary-600 to-primary-800 rounded-2xl p-6 md:p-8 text-white mb-6 shadow-lg">
        <h1 className="text-2xl md:text-3xl font-bold mb-2">📚 欢迎来到智慧图书馆</h1>
        <p className="text-primary-100 text-sm md:text-base mb-4">搜索您感兴趣的图书，在线预约，轻松借阅</p>
        <div className="relative max-w-2xl">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="搜索书名、作者或ISBN..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl bg-white text-slate-800 placeholder-slate-400 outline-none focus:ring-4 ring-primary-300/30 shadow-lg"
          />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="flex items-center gap-2 mb-3">
          <Filter size={16} className="text-slate-400" />
          <span className="text-sm font-medium text-slate-700">分类筛选</span>
          <span className="text-xs text-slate-400 ml-auto">共 {total} 本图书</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map(c => (
            <button
              key={c}
              onClick={() => { setCat(c); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-sm transition ${
                cat === c ? 'bg-primary-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="animate-pulse bg-white rounded-xl overflow-hidden border border-slate-200">
              <div className="aspect-[3/4] bg-slate-200" />
              <div className="p-3 space-y-2">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-16 text-center">
          <BookOpen size={48} className="text-slate-300 mx-auto mb-3" />
          <p className="text-slate-500">未找到匹配的图书</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6">
            {books.map(b => <BookCard key={b.id} book={b} />)}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-9 h-9 rounded-lg text-sm font-medium ${
                    page === p ? 'bg-primary-600 text-white' : 'border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
