import express from 'express';
import cors from 'cors';
import cron from 'node-cron';
import axios from 'axios';
import db from './database.js';

const app = express();
const PORT = process.env.PORT || 4001;
const BORROW_DAYS = 14;
const FINE_PER_DAY = 1.0;

app.use(cors());
app.use(express.json());

const addDays = (dateStr, days) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const todayStr = () => new Date().toISOString().split('T')[0];

const diffDays = (d1, d2) => {
  const date1 = new Date(d1);
  const date2 = new Date(d2);
  return Math.floor((date2 - date1) / (1000 * 60 * 60 * 24));
};

const getAvailableCount = (bookId) => {
  const { books, borrow_records } = db.data;
  const book = (books || []).find(b => b.id === bookId);
  if (!book) return 0;
  const activeStatuses = ['borrowed', 'overdue', 'due_soon'];
  const borrowed = (borrow_records || []).filter(r => r.book_id === bookId && activeStatuses.includes(r.status)).length;
  return Math.max(0, (book.total_quantity || 0) - borrowed);
};

const addNotification = (readerId, type, title, content) => {
  db.prepare('INSERT INTO notifications (reader_id, type, title, content) VALUES (?, ?, ?, ?)')
    .run(readerId, type, title, content);
};

const addInventoryLog = (bookId, changeType, availableChange, totalChange, note = '', relatedId = null) => {
  db.prepare('INSERT INTO inventory_logs (book_id, change_type, available_change, total_change, note, related_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(bookId, changeType, availableChange, totalChange, note, relatedId, new Date().toISOString());
};

app.get('/api/books', (req, res) => {
  const { search, category, page = 1, pageSize = 12 } = req.query;
  const { books } = db.data;
  let result = [...(books || [])];

  if (search) {
    const s = String(search).toLowerCase();
    result = result.filter(b =>
      (b.title || '').toLowerCase().includes(s) ||
      (b.author || '').toLowerCase().includes(s) ||
      (b.isbn || '').toLowerCase().includes(s)
    );
  }
  if (category && category !== '全部') {
    result = result.filter(b => b.category === category);
  }

  result.sort((a, b) => (b.borrow_count || 0) - (a.borrow_count || 0));

  const total = result.length;
  const p = parseInt(page);
  const ps = parseInt(pageSize);
  const start = (p - 1) * ps;
  result = result.slice(start, start + ps);

  const booksWithStatus = result.map(b => ({
    ...b,
    available_count: getAvailableCount(b.id),
    is_available: getAvailableCount(b.id) > 0
  }));
  res.json({ books: booksWithStatus, total, page: p, pageSize: ps });
});

app.get('/api/books/categories', (req, res) => {
  const { books } = db.data;
  const cats = Array.from(new Set((books || []).map(b => b.category).filter(Boolean))).sort();
  res.json(cats);
});

app.get('/api/books/:id', (req, res) => {
  const { books, reservations, readers } = db.data;
  const book = (books || []).find(b => b.id === parseInt(req.params.id));
  if (!book) return res.status(404).json({ error: '图书不存在' });
  book.available_count = getAvailableCount(book.id);
  book.is_available = book.available_count > 0;

  book.reservations = (reservations || [])
    .filter(r => r.book_id === book.id && r.status === 'waiting')
    .map(r => {
      const rd = (readers || []).find(x => x.id === r.reader_id) || {};
      return { ...r, reader_name: rd.name, card_number: rd.card_number };
    })
    .sort((a, b) => (a.reservation_date || '').localeCompare(b.reservation_date || ''));

  res.json(book);
});

app.get('/api/books/lookup/:isbn', async (req, res) => {
  const { isbn } = req.params;
  try {
    const url = `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`;
    const response = await axios.get(url, { timeout: 5000 });
    const key = `ISBN:${isbn}`;
    const data = response.data[key];
    if (!data) {
      return res.json({
        isbn,
        title: '',
        author: '',
        publisher: '',
        published_date: '',
        description: '',
        cover_url: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
        category: '未分类',
        source: 'openlibrary (no match)'
      });
    }
    const authors = data.authors ? data.authors.map(a => a.name).join(', ') : '';
    const publishers = data.publishers ? data.publishers.map(p => p.name).join(', ') : '';
    const subjects = data.subjects && data.subjects.length > 0 ? data.subjects[0].name : '未分类';
    const desc = data.notes || (data.excerpts && data.excerpts[0] ? data.excerpts[0].text : '') || '';
    res.json({
      isbn,
      title: data.title || '',
      author: authors,
      publisher: publishers,
      published_date: data.publish_date || '',
      description: desc,
      cover_url: data.cover ? data.cover.large : `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
      category: subjects,
      source: 'openlibrary'
    });
  } catch (err) {
    console.error('OpenLibrary API error:', err.message);
    res.json({
      isbn,
      title: '',
      author: '',
      publisher: '',
      published_date: '',
      description: '',
      cover_url: `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg`,
      category: '未分类',
      source: 'fallback'
    });
  }
});

app.post('/api/books', (req, res) => {
  const { isbn, title, author, category, publisher, published_date, description, cover_url, total_quantity } = req.body;
  if (!isbn || !title || !author) return res.status(400).json({ error: 'ISBN、书名、作者不能为空' });
  try {
    const info = db.prepare(`INSERT INTO books (isbn, title, author, category, publisher, published_date, description, cover_url, total_quantity) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(isbn, title, author, category || '未分类', publisher || '', published_date || '', description || '', cover_url || '', total_quantity || 1);
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(info.lastInsertRowid);
    res.json(book);
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: '该ISBN已存在' });
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/books/:id', (req, res) => {
  const { isbn, title, author, category, publisher, published_date, description, cover_url, total_quantity } = req.body;
  try {
    db.prepare(`UPDATE books SET isbn=?, title=?, author=?, category=?, publisher=?, published_date=?, description=?, cover_url=?, total_quantity=? WHERE id=?`)
      .run(isbn, title, author, category || '未分类', publisher || '', published_date || '', description || '', cover_url || '', total_quantity || 1, req.params.id);
    const book = db.prepare('SELECT * FROM books WHERE id = ?').get(req.params.id);
    res.json(book);
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: '该ISBN已存在' });
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/books/:id', (req, res) => {
  const active = db.prepare("SELECT COUNT(*) as cnt FROM borrow_records WHERE book_id = ? AND status != 'returned'").get(req.params.id).cnt;
  if (active > 0) return res.status(400).json({ error: '该书有未归还记录，不能删除' });
  db.prepare('DELETE FROM books WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/readers', (req, res) => {
  const { search } = req.query;
  let sql = 'SELECT * FROM readers';
  let params = [];
  if (search) {
    sql += ' WHERE name LIKE ? OR card_number LIKE ? OR phone LIKE ?';
    const s = `%${search}%`;
    params.push(s, s, s);
  }
  sql += ' ORDER BY created_at DESC';
  const readers = db.prepare(sql).all(...params);
  res.json(readers);
});

app.get('/api/readers/:id', (req, res) => {
  const { readers, borrow_records, books, reservations } = db.data;
  const reader = (readers || []).find(r => r.id === parseInt(req.params.id));
  if (!reader) return res.status(404).json({ error: '读者不存在' });

  reader.borrows = (borrow_records || [])
    .filter(br => br.reader_id === reader.id)
    .map(br => {
      const b = (books || []).find(x => x.id === br.book_id) || {};
      return { ...br, title: b.title, isbn: b.isbn, cover_url: b.cover_url };
    })
    .sort((a, b) => (b.borrow_date || '').localeCompare(a.borrow_date || ''));

  reader.reservations = (reservations || [])
    .filter(r => r.reader_id === reader.id)
    .map(r => {
      const b = (books || []).find(x => x.id === r.book_id) || {};
      return { ...r, title: b.title, isbn: b.isbn, cover_url: b.cover_url };
    })
    .sort((a, b) => (b.reservation_date || '').localeCompare(a.reservation_date || ''));

  res.json(reader);
});

app.post('/api/readers', (req, res) => {
  const { card_number, name, phone, email } = req.body;
  if (!card_number || !name) return res.status(400).json({ error: '读者证号和姓名不能为空' });
  try {
    const info = db.prepare('INSERT INTO readers (card_number, name, phone, email) VALUES (?, ?, ?, ?)')
      .run(card_number, name, phone || '', email || '');
    res.json(db.prepare('SELECT * FROM readers WHERE id = ?').get(info.lastInsertRowid));
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: '该读者证号已存在' });
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/borrow', (req, res) => {
  const { card_number, isbn } = req.body;
  if (!card_number || !isbn) return res.status(400).json({ error: '读者证号和图书ISBN不能为空' });

  const reader = db.prepare('SELECT * FROM readers WHERE card_number = ?').get(card_number);
  if (!reader) return res.status(404).json({ error: '读者不存在' });

  const book = db.prepare('SELECT * FROM books WHERE isbn = ?').get(isbn);
  if (!book) return res.status(404).json({ error: '图书不存在' });

  if (getAvailableCount(book.id) <= 0) {
    return res.status(400).json({ error: '该书暂无库存可供借阅' });
  }

  const borrow_date = todayStr();
  const due_date = addDays(borrow_date, BORROW_DAYS);

  const waiting = db.prepare(
    "SELECT id FROM reservations WHERE book_id = ? AND reader_id = ? AND status = 'waiting' ORDER BY reservation_date LIMIT 1"
  ).get(book.id, reader.id);

  if (waiting) {
    db.prepare("UPDATE reservations SET status = 'fulfilled' WHERE id = ?").run(waiting.id);
  }

  const tx = db.transaction(() => {
    const info = db.prepare('INSERT INTO borrow_records (book_id, reader_id, borrow_date, due_date, status) VALUES (?, ?, ?, ?, ?)')
      .run(book.id, reader.id, borrow_date, due_date, 'borrowed');
    db.prepare('UPDATE books SET borrow_count = borrow_count + 1 WHERE id = ?').run(book.id);
    addInventoryLog(book.id, 'borrow', -1, 0, `读者 ${reader.name}（${reader.card_number}）借阅`, info.lastInsertRowid);
  });
  tx();

  const updatedBook = db.prepare('SELECT * FROM books WHERE id = ?').get(book.id);
  updatedBook.available_count = getAvailableCount(book.id);
  updatedBook.is_available = updatedBook.available_count > 0;

  addNotification(reader.id, 'borrow', '借阅成功', `您已成功借阅《${book.title}》，应还日期：${due_date}`);
  res.json({ ok: true, book: updatedBook, reader, borrow_date, due_date });
});

app.post('/api/return/:recordId', (req, res) => {
  const { damage_note, loss_note, compensation_amount } = req.body;
  const { borrow_records, books, readers, reservations } = db.data;

  const br = (borrow_records || []).find(x => x.id === parseInt(req.params.recordId));
  if (!br) return res.status(404).json({ error: '借阅记录不存在' });
  if (br.status === 'returned') return res.status(400).json({ error: '该书已归还' });

  const book = (books || []).find(x => x.id === br.book_id) || {};
  const reader = (readers || []).find(x => x.id === br.reader_id) || {};

  const return_date = todayStr();
  let overdue_days = 0;
  let fine_amount = 0;
  if (diffDays(br.due_date, return_date) > 0) {
    overdue_days = diffDays(br.due_date, return_date);
    fine_amount = overdue_days * FINE_PER_DAY;
  }

  db.prepare(`UPDATE borrow_records SET return_date=?, status='returned', overdue_days=?, fine_amount=?, damage_note=?, loss_note=?, compensation_amount=? WHERE id=?`)
    .run(return_date, overdue_days, fine_amount, damage_note || '', loss_note || '', compensation_amount || 0, br.id);

  addInventoryLog(br.book_id, 'return', 1, 0, `读者 ${reader.name}（${reader.card_number}）归还${overdue_days > 0 ? `，逾期${overdue_days}天` : ''}`, br.id);

  addNotification(br.reader_id, 'return', '归还成功', `您已归还《${book.title}》${overdue_days > 0 ? `，逾期${overdue_days}天，罚款￥${fine_amount.toFixed(2)}` : ''}`);

  const waitingRes = (reservations || [])
    .filter(r => r.book_id === br.book_id && r.status === 'waiting')
    .sort((a, b) => (a.reservation_date || '').localeCompare(b.reservation_date || ''));

  let nextReservation = null;
  if (waitingRes.length > 0) {
    const next = waitingRes[0];
    const nextReader = (readers || []).find(r => r.id === next.reader_id) || {};
    db.prepare("UPDATE reservations SET status = 'notified', notified = 1 WHERE id = ?").run(next.id);
    addNotification(next.reader_id, 'reservation', '预约图书可借', `您预约的《${book.title}》已归还，请到馆办理借阅手续（保留3天）`);
    nextReservation = {
      ...next,
      reader_name: nextReader.name,
      card_number: nextReader.card_number,
      phone: nextReader.phone,
      queue_count: waitingRes.length,
    };
  }

  const updated = db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(br.id);
  res.json({
    ok: true,
    overdue_days,
    fine_amount,
    return_date,
    book,
    reader,
    next_reservation: nextReservation,
    record: { ...updated, title: book.title, isbn: book.isbn, name: reader.name, card_number: reader.card_number }
  });
});

app.post('/api/reserve', (req, res) => {
  const { card_number, isbn } = req.body;
  if (!card_number || !isbn) return res.status(400).json({ error: '读者证号和图书ISBN不能为空' });

  const reader = db.prepare('SELECT * FROM readers WHERE card_number = ?').get(card_number);
  if (!reader) return res.status(404).json({ error: '读者不存在' });
  const book = db.prepare('SELECT * FROM books WHERE isbn = ?').get(isbn);
  if (!book) return res.status(404).json({ error: '图书不存在' });

  if (getAvailableCount(book.id) > 0) {
    return res.status(400).json({ error: '该书当前有库存，可直接借阅' });
  }

  const existing = db.prepare(
    "SELECT COUNT(*) as cnt FROM reservations WHERE book_id = ? AND reader_id = ? AND status IN ('waiting', 'notified')"
  ).get(book.id, reader.id).cnt;
  if (existing > 0) return res.status(400).json({ error: '您已预约该书' });

  const reservation_date = todayStr();
  db.prepare('INSERT INTO reservations (book_id, reader_id, reservation_date, status) VALUES (?, ?, ?, ?)')
    .run(book.id, reader.id, reservation_date, 'waiting');

  const queue = db.prepare("SELECT COUNT(*) as cnt FROM reservations WHERE book_id = ? AND status = 'waiting'").get(book.id).cnt;

  addNotification(reader.id, 'reservation', '预约成功', `您已成功预约《${book.title}》，当前排队第${queue}位`);
  res.json({ ok: true, queue_position: queue });
});

app.get('/api/notifications/:readerId', (req, res) => {
  const list = db.prepare('SELECT * FROM notifications WHERE reader_id = ? ORDER BY created_at DESC').all(req.params.readerId);
  res.json(list);
});

app.post('/api/notifications/:id/read', (req, res) => {
  db.prepare('UPDATE notifications SET read = 1 WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.get('/api/stats/overview', (req, res) => {
  const { books, readers, borrow_records, reservations } = db.data;
  const total_books = (books || []).reduce((s, b) => s + (b.total_quantity || 0), 0);
  const total_titles = (books || []).length;
  const total_readers = (readers || []).length;
  const active = ['borrowed', 'overdue', 'due_soon'];
  const current_borrowed = (borrow_records || []).filter(r => active.includes(r.status)).length;
  const overdue = (borrow_records || []).filter(r => r.status === 'overdue').length;
  const today = todayStr();
  const today_borrow = (borrow_records || []).filter(r => (r.borrow_date || '').startsWith(today)).length;
  const total_reservations = (reservations || []).filter(r => r.status === 'waiting').length;

  res.json({
    total_books,
    total_titles,
    total_readers,
    current_borrowed,
    overdue,
    today_borrow,
    total_reservations,
    overdue_rate: total_books > 0 ? (overdue / total_books * 100).toFixed(1) : 0
  });
});

app.get('/api/stats/hot-books', (req, res) => {
  const limit = parseInt(req.query.limit) || 10;
  const { books, borrow_records } = db.data;
  const result = (books || []).map(b => ({
    ...b,
    real_borrow_count: (borrow_records || []).filter(r => r.book_id === b.id).length
  })).sort((a, b) => b.borrow_count - a.borrow_count).slice(0, limit);
  res.json(result);
});

app.get('/api/stats/monthly-trend', (req, res) => {
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    months.push({ key: `${y}-${m}`, label: `${y}年${m}月` });
  }
  const { borrow_records } = db.data;
  const result = months.map(m => {
    const borrow = (borrow_records || []).filter(r => (r.borrow_date || '').startsWith(m.key)).length;
    const returned = (borrow_records || []).filter(r => (r.return_date || '').startsWith(m.key)).length;
    return { ...m, borrow, returned };
  });
  res.json(result);
});

app.get('/api/stats/overdue-list', (req, res) => {
  const { borrow_records, books, readers } = db.data;
  const today = todayStr();
  const result = [];
  for (const br of (borrow_records || [])) {
    if (br.status === 'returned') continue;
    if (br.due_date >= today) continue;
    const b = (books || []).find(x => x.id === br.book_id) || {};
    const rd = (readers || []).find(x => x.id === br.reader_id) || {};
    result.push({
      ...br,
      title: b.title, isbn: b.isbn, cover_url: b.cover_url,
      name: rd.name, card_number: rd.card_number, phone: rd.phone,
      overdue_days: diffDays(br.due_date, today),
      fine_amount: diffDays(br.due_date, today) * FINE_PER_DAY
    });
  }
  result.sort((a, b) => a.due_date.localeCompare(b.due_date));
  res.json(result);
});

app.get('/api/borrow-records', (req, res) => {
  const { status, page = 1, pageSize = 20 } = req.query;
  const { borrow_records, books, readers } = db.data;

  let list = (borrow_records || []).map(br => {
    const b = (books || []).find(x => x.id === br.book_id) || {};
    const rd = (readers || []).find(x => x.id === br.reader_id) || {};
    return {
      ...br,
      title: b.title,
      isbn: b.isbn,
      cover_url: b.cover_url,
      name: rd.name,
      card_number: rd.card_number,
      phone: rd.phone,
    };
  });

  if (status && status !== 'all') {
    list = list.filter(r => r.status === status);
  }

  list.sort((a, b) => b.id - a.id);

  const total = list.length;
  const p = parseInt(page);
  const ps = parseInt(pageSize);
  const start = (p - 1) * ps;
  list = list.slice(start, start + ps);

  res.json({ list, total, page: p, pageSize: ps });
});

app.post('/api/compensation/:recordId', (req, res) => {
  const { compensation_amount, note, type, paid } = req.body;
  const recordId = parseInt(req.params.recordId);
  const { borrow_records, books, readers } = db.data;
  const record = (borrow_records || []).find(x => x.id === recordId);
  if (!record) return res.status(404).json({ error: '记录不存在' });

  const today = todayStr();
  const paidFlag = paid !== undefined ? (paid ? 1 : 0) : 1;

  if (type === 'damage') {
    db.prepare('UPDATE borrow_records SET damage_note=?, compensation_amount=?, compensation_paid=? WHERE id=?')
      .run(note || '', compensation_amount || 0, paidFlag, recordId);
    addInventoryLog(record.book_id, 'damage', 0, 0, `损坏赔偿：${note || ''}，金额￥${compensation_amount || 0}`, recordId);
  } else if (type === 'loss') {
    db.prepare('UPDATE borrow_records SET loss_note=?, compensation_amount=?, compensation_paid=?, status=?, return_date=? WHERE id=?')
      .run(note || '', compensation_amount || 0, paidFlag, 'returned', today, recordId);
    db.prepare('UPDATE books SET total_quantity = total_quantity - 1 WHERE id = ?').run(record.book_id);
    addInventoryLog(record.book_id, 'loss', 0, -1, `丢失赔偿：${note || ''}，金额￥${compensation_amount || 0}，馆藏总量减1`, recordId);
  }

  const updated = db.prepare('SELECT * FROM borrow_records WHERE id = ?').get(recordId);
  const book = (books || []).find(x => x.id === updated.book_id) || {};
  const reader = (readers || []).find(x => x.id === updated.reader_id) || {};

  res.json({
    ok: true,
    record: { ...updated, title: book.title, isbn: book.isbn, cover_url: book.cover_url, total_quantity: book.total_quantity, name: reader.name, card_number: reader.card_number }
  });
});

app.get('/api/inventory-logs/:bookId', (req, res) => {
  const { inventory_logs } = db.data;
  const bookId = parseInt(req.params.bookId);
  const page = parseInt(req.query.page) || 1;
  const pageSize = parseInt(req.query.pageSize) || 20;
  let list = (inventory_logs || [])
    .filter(l => l.book_id === bookId)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  const total = list.length;
  const start = (page - 1) * pageSize;
  list = list.slice(start, start + pageSize);
  res.json({ list, total, page, pageSize });
});

app.get('/api/compensations', (req, res) => {
  const { borrow_records, books, readers } = db.data;
  const { type, paid, search, page = 1, pageSize = 20 } = req.query;

  let records = (borrow_records || []).filter(r => r.compensation_amount > 0 || r.damage_note || r.loss_note);

  if (type && type !== 'all') {
    records = records.filter(r => type === 'damage' ? r.damage_note : r.loss_note);
  }
  if (paid !== undefined && paid !== '' && paid !== 'all') {
    const paidFlag = paid === 'true' || paid === '1';
    records = records.filter(r => !!r.compensation_paid === paidFlag);
  }
  if (search) {
    const s = String(search).toLowerCase();
    records = records.filter(r => {
      const book = (books || []).find(b => b.id === r.book_id) || {};
      const reader = (readers || []).find(rd => rd.id === r.reader_id) || {};
      return (book.title || '').toLowerCase().includes(s) ||
             (book.isbn || '').toLowerCase().includes(s) ||
             (reader.name || '').toLowerCase().includes(s) ||
             (reader.card_number || '').toLowerCase().includes(s);
    });
  }

  records.sort((a, b) => (b.return_date || b.borrow_date || '').localeCompare(a.return_date || a.borrow_date || ''));

  const total = records.length;
  const p = parseInt(page);
  const ps = parseInt(pageSize);
  const start = (p - 1) * ps;
  const pageList = records.slice(start, start + ps).map(r => {
    const book = (books || []).find(b => b.id === r.book_id) || {};
    const reader = (readers || []).find(rd => rd.id === r.reader_id) || {};
    const compType = r.loss_note ? 'loss' : 'damage';
    return { ...r, title: book.title, isbn: book.isbn, name: reader.name, card_number: reader.card_number, compensation_type: compType };
  });

  const totalAmount = records.reduce((s, r) => s + (r.compensation_amount || 0), 0);
  const paidAmount = records.filter(r => r.compensation_paid).reduce((s, r) => s + (r.compensation_amount || 0), 0);
  const damageCount = records.filter(r => r.damage_note).length;
  const lossCount = records.filter(r => r.loss_note).length;

  res.json({
    list: pageList,
    total,
    page: p,
    pageSize: ps,
    stats: {
      total_amount: totalAmount,
      paid_amount: paidAmount,
      unpaid_amount: totalAmount - paidAmount,
      damage_count: damageCount,
      loss_count: lossCount
    }
  });
});

app.get('/api/reservations', (req, res) => {
  const { reservations, books, readers } = db.data;
  const { status, search, page = 1, pageSize = 20 } = req.query;

  let list = (reservations || []).map(r => {
    const book = (books || []).find(b => b.id === r.book_id) || {};
    const reader = (readers || []).find(rd => rd.id === r.reader_id) || {};
    return {
      ...r,
      title: book.title,
      isbn: book.isbn,
      cover_url: book.cover_url,
      reader_name: reader.name,
      card_number: reader.card_number,
      phone: reader.phone,
    };
  });

  if (status && status !== 'all') {
    list = list.filter(r => r.status === status);
  }
  if (search) {
    const s = String(search).toLowerCase();
    list = list.filter(r =>
      (r.title || '').toLowerCase().includes(s) ||
      (r.isbn || '').toLowerCase().includes(s) ||
      (r.reader_name || '').toLowerCase().includes(s) ||
      (r.card_number || '').toLowerCase().includes(s)
    );
  }

  list.sort((a, b) => (b.reservation_date || '').localeCompare(a.reservation_date || ''));

  const total = list.length;
  const p = parseInt(page);
  const ps = parseInt(pageSize);
  const start = (p - 1) * ps;
  const pageList = list.slice(start, start + ps);

  const waitingCount = (reservations || []).filter(r => r.status === 'waiting').length;
  const notifiedCount = (reservations || []).filter(r => r.status === 'notified').length;
  const fulfilledCount = (reservations || []).filter(r => r.status === 'fulfilled').length;
  const cancelledCount = (reservations || []).filter(r => r.status === 'cancelled').length;

  res.json({
    list: pageList,
    total,
    page: p,
    pageSize: ps,
    stats: {
      waiting: waitingCount,
      notified: notifiedCount,
      fulfilled: fulfilledCount,
      cancelled: cancelledCount,
    },
  });
});

app.get('/api/reservations/book/:bookId', (req, res) => {
  const { reservations, readers } = db.data;
  const bookId = parseInt(req.params.bookId);
  const list = (reservations || [])
    .filter(r => r.book_id === bookId)
    .map(r => {
      const reader = (readers || []).find(rd => rd.id === r.reader_id) || {};
      return { ...r, reader_name: reader.name, card_number: reader.card_number, phone: reader.phone };
    })
    .sort((a, b) => (a.reservation_date || '').localeCompare(b.reservation_date || ''));
  res.json({ list });
});

app.post('/api/reservations/:id/fulfill', (req, res) => {
  const reservationId = parseInt(req.params.id);
  const { reservations } = db.data;
  const resv = (reservations || []).find(r => r.id === reservationId);
  if (!resv) return res.status(404).json({ error: '预约记录不存在' });
  db.prepare("UPDATE reservations SET status = 'fulfilled' WHERE id = ?").run(reservationId);
  res.json({ ok: true });
});

app.post('/api/reservations/:id/cancel', (req, res) => {
  const reservationId = parseInt(req.params.id);
  const { reservations } = db.data;
  const resv = (reservations || []).find(r => r.id === reservationId);
  if (!resv) return res.status(404).json({ error: '预约记录不存在' });
  db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").run(reservationId);
  res.json({ ok: true });
});

app.get('/api/borrow-records/active', (req, res) => {
  const { borrow_records, books, readers } = db.data;
  const activeStatuses = ['borrowed', 'overdue', 'due_soon'];
  let list = (borrow_records || [])
    .filter(r => activeStatuses.includes(r.status))
    .map(r => {
      const book = (books || []).find(b => b.id === r.book_id) || {};
      const reader = (readers || []).find(rd => rd.id === r.reader_id) || {};
      return { ...r, title: book.title, isbn: book.isbn, cover_url: book.cover_url, name: reader.name, card_number: reader.card_number, phone: reader.phone };
    })
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || ''));

  if (req.query.search) {
    const s = String(req.query.search).toLowerCase();
    list = list.filter(r =>
      (r.title || '').toLowerCase().includes(s) ||
      (r.isbn || '').toLowerCase().includes(s) ||
      (r.name || '').toLowerCase().includes(s) ||
      (r.card_number || '').toLowerCase().includes(s)
    );
  }

  res.json({ list });
});

const updateBorrowStatuses = () => {
  const today = todayStr();
  const records = db.prepare("SELECT * FROM borrow_records WHERE status != 'returned'").all();
  const updateStmt = db.prepare('UPDATE borrow_records SET status=?, overdue_days=?, fine_amount=? WHERE id=?');

  for (const r of records) {
    const daysToDue = diffDays(today, r.due_date);
    const overdue = diffDays(r.due_date, today);
    let newStatus = r.status;

    if (overdue > 0) {
      newStatus = 'overdue';
      if (r.overdue_days !== overdue) {
        const reader = db.prepare('SELECT id, name FROM readers WHERE id = ?').get(r.reader_id);
        const book = db.prepare('SELECT title FROM books WHERE id = ?').get(r.book_id);
        addNotification(r.reader_id, 'overdue', '逾期催还通知', `《${book.title}》已逾期${overdue}天，当前罚款￥${(overdue * FINE_PER_DAY).toFixed(2)}，请尽快归还！`);
      }
    } else if (daysToDue <= 3 && daysToDue >= 0) {
      newStatus = 'due_soon';
      const lastNotif = db.prepare("SELECT COUNT(*) as c FROM notifications WHERE reader_id = ? AND type = 'due_soon' AND title LIKE ?").get(r.reader_id, `%${r.book_id}%`).c;
      if (lastNotif === 0 || daysToDue === 0) {
        const book = db.prepare('SELECT title FROM books WHERE id = ?').get(r.book_id);
        addNotification(r.reader_id, 'due_soon', `还书提醒-${book.title}`, `《${book.title}》还有${daysToDue}天到期（应还日期：${r.due_date}），请按时归还。`);
      }
    } else {
      newStatus = 'borrowed';
    }
    updateStmt.run(newStatus, overdue > 0 ? overdue : 0, overdue > 0 ? overdue * FINE_PER_DAY : 0, r.id);
  }
  console.log(`[${today}] 已更新借阅状态`);
};

cron.schedule('0 8 * * *', () => {
  updateBorrowStatuses();
});

app.post('/api/admin/run-notify', (req, res) => {
  updateBorrowStatuses();
  res.json({ ok: true });
});

updateBorrowStatuses();

app.listen(PORT, () => {
  console.log(`图书馆管理系统后端运行在 http://localhost:${PORT}`);
});
