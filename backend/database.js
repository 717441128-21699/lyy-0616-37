import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, 'library-db.json');

const todayLocal = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const todayDate = () => new Date().toISOString().split('T')[0];

class JSONDatabase {
  constructor() {
    this.data = {
      books: [],
      readers: [],
      borrow_records: [],
      reservations: [],
      notifications: [],
      inventory_logs: [],
      counters: { books: 0, readers: 0, borrow_records: 0, reservations: 0, notifications: 0, inventory_logs: 0 }
    };
    this.seeded = false;
    this.load();
    this.initIndexes();
  }

  load() {
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf8');
        this.data = JSON.parse(raw);
        this._ensureTables();
        this.seeded = true;
        return;
      } catch (e) {
        console.warn('数据库文件损坏，重新初始化');
      }
    }
    this.seedData();
    this.save();
  }

  _ensureTables() {
    const defaults = {
      books: [],
      readers: [],
      borrow_records: [],
      reservations: [],
      notifications: [],
      inventory_logs: [],
      counters: { books: 0, readers: 0, borrow_records: 0, reservations: 0, notifications: 0, inventory_logs: 0 }
    };
    Object.keys(defaults).forEach(k => {
      if (this.data[k] === undefined) this.data[k] = defaults[k];
    });
    Object.keys(defaults.counters).forEach(k => {
      if (this.data.counters[k] === undefined) this.data.counters[k] = 0;
    });
  }

  save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('保存数据库失败:', e.message);
    }
  }

  initIndexes() {}

  nextId(table) {
    this.data.counters[table] = (this.data.counters[table] || 0) + 1;
    return this.data.counters[table];
  }

  prepare(sql) {
    return new Statement(this, sql);
  }

  transaction(fn) {
    const db = this;
    return function (...args) {
      return fn.apply(db, args);
    };
  }

  exec(sql) {}

  seedData() {
    if (this.data.books.length > 0) return;

    const books = [
      { isbn: '9787020002207', title: '红楼梦', author: '曹雪芹', category: '古典文学', publisher: '人民文学出版社', published_date: '1996-12', description: '中国古典四大名著之首，以贾宝玉、林黛玉、薛宝钗的爱情婚姻悲剧为主线，展现封建社会全景图。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787020002207-L.jpg', total_quantity: 5, borrow_count: 42 },
      { isbn: '9787020008735', title: '平凡的世界', author: '路遥', category: '当代文学', publisher: '人民文学出版社', published_date: '2004-05', description: '全景式地表现中国当代城乡社会生活的长篇小说，获得第三届茅盾文学奖。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787020008735-L.jpg', total_quantity: 3, borrow_count: 38 },
      { isbn: '9787544270878', title: '活着', author: '余华', category: '当代文学', publisher: '南海出版公司', published_date: '2012-08', description: '讲述农村人福贵悲惨的人生遭遇，展现生命的韧性。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787544270878-L.jpg', total_quantity: 4, borrow_count: 56 },
      { isbn: '9787111213826', title: '代码整洁之道', author: 'Robert C. Martin', category: '计算机', publisher: '机械工业出版社', published_date: '2010-01', description: '软件开发必读经典，讲述如何编写整洁、可维护的代码。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787111213826-L.jpg', total_quantity: 3, borrow_count: 29 },
      { isbn: '9787115428028', title: '算法导论', author: 'Thomas H. Cormen', category: '计算机', publisher: '人民邮电出版社', published_date: '2013-01', description: '算法领域的权威著作，全面介绍算法设计与分析。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787115428028-L.jpg', total_quantity: 2, borrow_count: 18 },
      { isbn: '9787532725694', title: '百年孤独', author: '加西亚·马尔克斯', category: '外国文学', publisher: '上海译文出版社', published_date: '2011-06', description: '魔幻现实主义文学代表作，布恩迪亚家族七代人的传奇故事。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787532725694-L.jpg', total_quantity: 4, borrow_count: 33 },
      { isbn: '9787544253994', title: '小王子', author: '圣埃克苏佩里', category: '儿童文学', publisher: '南海出版公司', published_date: '2013-01', description: '一部写给大人的童话，关于爱与责任的寓言。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787544253994-L.jpg', total_quantity: 6, borrow_count: 61 },
      { isbn: '9787506365437', title: '三体', author: '刘慈欣', category: '科幻', publisher: '重庆出版社', published_date: '2008-01', description: '中国科幻文学的里程碑，讲述地球文明与三体文明的宇宙史诗。', cover_url: 'https://covers.openlibrary.org/b/isbn/9787506365437-L.jpg', total_quantity: 5, borrow_count: 72 },
    ];
    const today = new Date();
    const formatDate = (d) => d.toISOString().split('T')[0];
    const addDays = (d, n) => { const r = new Date(d); r.setDate(r.getDate() + n); return formatDate(r); };

    const readers = [
      { card_number: 'R20240001', name: '张三', phone: '13800138001', email: 'zhangsan@example.com' },
      { card_number: 'R20240002', name: '李四', phone: '13800138002', email: 'lisi@example.com' },
      { card_number: 'R20240003', name: '王五', phone: '13800138003', email: 'wangwu@example.com' },
      { card_number: 'R20240004', name: '赵六', phone: '13800138004', email: 'zhaoliu@example.com' },
    ];

    books.forEach(b => {
      const id = this.nextId('books');
      this.data.books.push({ ...b, id, created_at: todayLocal() });
    });
    readers.forEach(r => {
      const id = this.nextId('readers');
      this.data.readers.push({ ...r, id, created_at: todayLocal() });
    });

    const borrows = [
      [1, 1, addDays(today, -20), addDays(today, -6), null, 'overdue', 6, 6.0],
      [2, 2, addDays(today, -10), addDays(today, 4), null, 'borrowed', 0, 0],
      [3, 3, addDays(today, -5), addDays(today, 9), null, 'borrowed', 0, 0],
      [8, 4, addDays(today, -15), addDays(today, -1), null, 'due_soon', 0, 0],
      [7, 1, addDays(today, -30), addDays(today, -16), addDays(today, -14), 'returned', 0, 0],
    ];
    borrows.forEach(b => {
      const id = this.nextId('borrow_records');
      this.data.borrow_records.push({
        id,
        book_id: b[0], reader_id: b[1], borrow_date: b[2], due_date: b[3],
        return_date: b[4], status: b[5], overdue_days: b[6], fine_amount: b[7],
        damage_note: '', loss_note: '', compensation_amount: 0, compensation_paid: 0
      });
    });
    console.log('已初始化示例数据');
    this.seeded = true;
  }
}

class Statement {
  constructor(db, sql) {
    this.db = db;
    this.sql = sql.trim();
    this._parse();
  }

  _parse() {
    const sql = this.sql;
    const upper = sql.toUpperCase();

    if (upper.startsWith('SELECT COUNT(*)')) {
      this.type = 'count';
      const m = sql.match(/FROM\s+(\w+)/i);
      this.table = m ? m[1] : '';
      const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+LIMIT|$)/i);
      this.whereRaw = whereMatch ? whereMatch[1].trim() : '';
      return;
    }

    if (upper.startsWith('SELECT DISTINCT')) {
      this.type = 'distinct';
      const colMatch = sql.match(/DISTINCT\s+(\w+)/i);
      this.column = colMatch ? colMatch[1] : '';
      const m = sql.match(/FROM\s+(\w+)/i);
      this.table = m ? m[1] : '';
      return;
    }

    if (upper.startsWith('SELECT') && upper.includes('LEFT JOIN')) {
      this.type = 'selectGroup';
      this.sql = sql;
      return;
    }

    if (upper.startsWith('SELECT')) {
      this.type = 'select';
      const m = sql.match(/FROM\s+(\w+)/i);
      this.table = m ? m[1] : '';
      this.joins = [];
      const joinRe = /JOIN\s+(\w+)\s+(?:\w+\s+)?ON\s+([\w.]+)\s*=\s*([\w.]+)/gi;
      let jm;
      while ((jm = joinRe.exec(sql)) !== null) {
        this.joins.push({ table: jm[1], left: jm[2], right: jm[3] });
      }
      const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+ORDER|\s+GROUP|\s+LIMIT|$)/i);
      this.whereRaw = whereMatch ? whereMatch[1].trim() : '';
      this.orderBy = null;
      const orderMatch = sql.match(/ORDER\s+BY\s+(\w+)(?:\.(?:\w+))?\s*(DESC|ASC)?/i);
      if (orderMatch) {
        this.orderBy = { col: orderMatch[1], dir: (orderMatch[2] || 'ASC').toUpperCase() };
      }
      this.groupBy = null;
      const groupMatch = sql.match(/GROUP\s+BY\s+(\w+)/i);
      if (groupMatch) this.groupBy = groupMatch[1];
      return;
    }

    if (upper.startsWith('INSERT INTO')) {
      this.type = 'insert';
      const m = sql.match(/INSERT\s+INTO\s+(\w+)\s*\(([^)]+)\)\s*VALUES/i);
      this.table = m ? m[1] : '';
      this.columns = m ? m[2].split(',').map(s => s.trim()) : [];
      return;
    }

    if (upper.startsWith('UPDATE')) {
      this.type = 'update';
      const m = sql.match(/UPDATE\s+(\w+)\s+SET/i);
      this.table = m ? m[1] : '';
      const setM = sql.match(/SET\s+(.+?)\s+WHERE/i);
      const setStr = setM ? setM[1] : (() => {
        const mm = sql.match(/SET\s+(.+)$/i);
        return mm ? mm[1] : '';
      })();
      this.setClauses = [];
      this.setParamCount = 0;
      if (setStr) {
        setStr.split(',').forEach(part => {
          const idx = part.indexOf('=');
          if (idx === -1) return;
          const col = part.slice(0, idx).trim();
          const expr = part.slice(idx + 1).trim();
          const placeholders = (expr.match(/\?/g) || []).length;
          this.setParamCount += placeholders;
          this.setClauses.push({ col, expr, placeholders });
        });
      }
      const whereM = sql.match(/WHERE\s+(.+)$/i);
      this.whereRaw = whereM ? whereM[1].trim() : '';
      return;
    }

    if (upper.startsWith('DELETE FROM')) {
      this.type = 'delete';
      const m = sql.match(/DELETE\s+FROM\s+(\w+)\s+WHERE/i);
      this.table = m ? m[1] : '';
      const whereM = sql.match(/WHERE\s+(.+)$/i);
      this.whereRaw = whereM ? whereM[1].trim() : '';
      return;
    }
  }

  _evalExpr(row, raw) {
    const tokenize = (e) => {
      const tokens = [];
      let cur = '';
      let inStr = false;
      let strCh = '';
      for (let k = 0; k < e.length; k++) {
        const ch = e[k];
        if (inStr) {
          if (ch === strCh) inStr = false;
          else cur += ch;
        } else if (ch === "'" || ch === '"') {
          inStr = true; strCh = ch;
        } else if (/\s/.test(ch)) {
          if (cur) { tokens.push(cur); cur = ''; }
        } else if (ch === '(' || ch === ')' || ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '=') {
          if (cur) { tokens.push(cur); cur = ''; }
          tokens.push(ch);
        } else {
          cur += ch;
        }
      }
      if (cur) tokens.push(cur);
      return tokens;
    };

    const applyOp = (stack, ops) => {
      if (ops.length === 0) return;
      const op = ops.pop();
      const b = stack.pop();
      const a = stack.pop();
      const na = parseFloat(a), nb = parseFloat(b);
      switch (op) {
        case '+': stack.push((isNaN(na) ? 0 : na) + (isNaN(nb) ? 0 : nb)); return;
        case '-': stack.push((isNaN(na) ? 0 : na) - (isNaN(nb) ? 0 : nb)); return;
        case '*': stack.push((isNaN(na) ? 0 : na) * (isNaN(nb) ? 0 : nb)); return;
        case '/': stack.push(nb === 0 ? 0 : (isNaN(na) ? 0 : na) / (isNaN(nb) ? 1 : nb)); return;
        case '=': stack.push(a == b); return;
      }
    };

    try {
      const tokens = tokenize(raw.trim());
      const stack = [];
      const ops = [];
      const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '=': 0 };
      for (let t = 0; t < tokens.length; t++) {
        const token = tokens[t];
        if (['+', '-', '*', '/', '='].includes(token)) {
          while (ops.length && precedence[ops[ops.length - 1]] >= precedence[token]) applyOp(stack, ops);
          ops.push(token);
        } else if (token === '(') {
          ops.push('(');
        } else if (token === ')') {
          while (ops.length && ops[ops.length - 1] !== '(') applyOp(stack, ops);
          ops.pop();
        } else if (token.toUpperCase() === 'NULL') {
          stack.push(null);
        } else if (token.startsWith("'")) {
          stack.push(token.slice(1, -1).replace(/''/g, "'"));
        } else if (/^-?\d+(\.\d+)?$/.test(token)) {
          stack.push(parseFloat(token));
        } else if (row[token] !== undefined) {
          stack.push(row[token]);
        } else {
          stack.push(token);
        }
      }
      while (ops.length) applyOp(stack, ops);
      return stack.pop();
    } catch (e) {
      return null;
    }
  }

  _evalWhere(row, raw, args) {
    if (!raw) return true;
    let i = 0;
    const expr = raw.replace(/\?/g, () => {
      const v = args[i++];
      if (typeof v === 'string') return `'${v.replace(/'/g, "''")}'`;
      return v === null || v === undefined ? 'NULL' : String(v);
    });

    const parseExpr = (e) => {
      e = e.trim();
      if (e.startsWith('(') && e.endsWith(')')) {
        let depth = 0;
        for (let k = 0; k < e.length; k++) {
          if (e[k] === '(') depth++;
          if (e[k] === ')') depth--;
          if (depth === 0 && k < e.length - 1) break;
        }
        if (depth === 0) return parseExpr(e.slice(1, -1));
      }

      const tokens = [];
      let cur = '';
      let inStr = false;
      let strCh = '';
      for (let k = 0; k < e.length; k++) {
        const ch = e[k];
        if (inStr) {
          if (ch === strCh) inStr = false;
          else cur += ch;
        } else if (ch === "'" || ch === '"') {
          inStr = true; strCh = ch;
        } else if (/\s/.test(ch)) {
          if (cur) { tokens.push(cur); cur = ''; }
        } else if (ch === '(' || ch === ')' || ch === '=' || ch === '!' || ch === '<' || ch === '>' || ch === ',') {
          if (cur) { tokens.push(cur); cur = ''; }
          tokens.push(ch);
        } else {
          cur += ch;
        }
      }
      if (cur) tokens.push(cur);

      return evalTokens(row, tokens);
    };

    const evalTokens = (row, tokens) => {
      const stack = [];
      const ops = [];

      const apply = () => {
        if (ops.length === 0) return;
        const op = ops.pop();
        if (op === 'NOT') {
          const a = stack.pop();
          stack.push(!truthy(a));
          return;
        }
        const b = stack.pop();
        const a = stack.pop();
        switch (op) {
          case 'AND': stack.push(truthy(a) && truthy(b)); return;
          case 'OR': stack.push(truthy(a) || truthy(b)); return;
          case '=': case '==': stack.push(eq(a, b)); return;
          case '!=': case '<>': stack.push(!eq(a, b)); return;
          case '>': stack.push(num(a) > num(b)); return;
          case '<': stack.push(num(a) < num(b)); return;
          case '>=': stack.push(num(a) >= num(b)); return;
          case '<=': stack.push(num(a) <= num(b)); return;
          case 'LIKE': stack.push(like(a, b)); return;
          case 'IN': stack.push(Array.isArray(b) && b.includes(a)); return;
        }
      };

      const precedence = { 'NOT': 5, 'AND': 3, 'OR': 2, '=': 4, '!=': 4, '<>': 4, '>': 4, '<': 4, '>=': 4, '<=': 4, 'LIKE': 4, 'IN': 4 };

      for (let t = 0; t < tokens.length; t++) {
        const token = tokens[t];
        const upper = token.toUpperCase();
        if (upper === 'AND' || upper === 'OR' || upper === 'NOT') {
          while (ops.length && precedence[ops[ops.length - 1]] >= precedence[upper]) apply();
          ops.push(upper);
        } else if (['=', '!=', '<>', '>', '<', '>=', '<='].includes(token)) {
          while (ops.length && precedence[ops[ops.length - 1]] >= precedence[token]) apply();
          ops.push(token);
        } else if (upper === 'LIKE' || upper === 'IN') {
          ops.push(upper);
        } else if (token === '(') {
          ops.push('(');
        } else if (token === ')') {
          while (ops.length && ops[ops.length - 1] !== '(') apply();
          ops.pop();
        } else if (upper === 'NULL') {
          stack.push(null);
        } else if (token.startsWith("'")) {
          stack.push(token.slice(1, -1).replace(/''/g, "'"));
        } else if (/^-?\d+(\.\d+)?$/.test(token)) {
          stack.push(parseFloat(token));
        } else if (token.includes('.')) {
          const [tbl, col] = token.split('.');
          if (row[col] !== undefined) stack.push(row[col]);
          else stack.push(row[token] !== undefined ? row[token] : token);
        } else {
          stack.push(row[token] !== undefined ? row[token] : token);
        }
      }
      while (ops.length) apply();
      return stack.pop();
    };

    const truthy = (v) => v !== false && v !== null && v !== undefined && v !== 0 && v !== '';
    const eq = (a, b) => a == b;
    const num = (v) => isNaN(parseFloat(v)) ? 0 : parseFloat(v);
    const like = (a, b) => {
      if (a == null || b == null) return false;
      const pat = String(b).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.');
      return new RegExp(`^${pat}$`, 'i').test(String(a));
    };

    try {
      return !!parseExpr(expr);
    } catch (e) {
      return true;
    }
  }

  get(...args) {
    const all = this.all(...args);
    return all[0] || undefined;
  }

  all(...args) {
    const db = this.db.data;
    switch (this.type) {
      case 'count': {
        let rows = db[this.table] || [];
        rows = rows.filter(r => this._evalWhere(r, this.whereRaw, args));
        return [{ count: rows.length, cnt: rows.length }];
      }
      case 'distinct': {
        const s = new Set();
        (db[this.table] || []).forEach(r => { if (r[this.column] != null) s.add(r[this.column]); });
        return Array.from(s).map(v => ({ [this.column]: v }));
      }
      case 'selectGroup': {
        const books = db.books || [];
        return books.map(b => ({ ...b, real_borrow_count: (db.borrow_records || []).filter(x => x.book_id === b.id).length }))
          .sort((a, b) => b.borrow_count - a.borrow_count).slice(0, typeof args[0] === 'number' ? args[0] : 10);
      }
      case 'select': {
        let rows = db[this.table] ? [...db[this.table]] : [];

        for (const j of this.joins) {
          const rightRows = db[j.table] || [];
          const newRows = [];
          for (const r of rows) {
            const leftCol = j.left.includes('.') ? j.left.split('.')[1] : j.left;
            const rightCol = j.right.includes('.') ? j.right.split('.')[1] : j.right;
            const matches = rightRows.filter(rr => rr[rightCol] == r[leftCol]);
            if (matches.length === 0) {
              newRows.push({ ...r });
            }
            for (const m of matches) newRows.push({ ...r, ...m });
          }
          rows = newRows;
        }

        rows = rows.filter(r => this._evalWhere(r, this.whereRaw, args));

        if (this.orderBy) {
          const { col, dir } = this.orderBy;
          rows.sort((a, b) => {
            let av = a[col], bv = b[col];
            if (typeof av === 'number' && typeof bv === 'number') return dir === 'DESC' ? bv - av : av - bv;
            av = String(av); bv = String(bv);
            return dir === 'DESC' ? bv.localeCompare(av) : av.localeCompare(bv);
          });
        }

        let limit = undefined, offset = 0;
        const len = args.length;
        if (len >= 2 && typeof args[len - 1] === 'number' && typeof args[len - 2] === 'number') {
          limit = args[len - 2]; offset = args[len - 1];
        }
        if (limit !== undefined) rows = rows.slice(offset, offset + limit);

        return rows;
      }
      default:
        return [];
    }
  }

  run(...args) {
    const db = this.db.data;
    switch (this.type) {
      case 'insert': {
        const row = { id: this.db.nextId(this.table), created_at: todayLocal() };
        this.columns.forEach((c, i) => { row[c] = args[i]; });
        if (row.created_at === undefined) row.created_at = todayLocal();
        (db[this.table] ||= []).push(row);
        this.db.save();
        return { lastInsertRowid: row.id, changes: 1 };
      }
      case 'update': {
        const rows = db[this.table] || [];
        let changes = 0;
        for (let i = 0; i < rows.length; i++) {
          if (this._evalWhere(rows[i], this.whereRaw, args.slice(this.setParamCount))) {
            let argIdx = 0;
            this.setClauses.forEach(({ col, expr, placeholders }) => {
              const localArgs = args.slice(argIdx, argIdx + placeholders);
              argIdx += placeholders;
              let value;
              if (expr === '?') {
                value = localArgs[0];
              } else {
                let filled = expr;
                let li = 0;
                filled = filled.replace(/\?/g, () => {
                  const v = localArgs[li++];
                  if (typeof v === 'string') return `'${v.replace(/'/g, "''")}'`;
                  return v === null || v === undefined ? 'NULL' : String(v);
                });
                value = this._evalExpr(rows[i], filled);
              }
              rows[i][col] = value;
            });
            changes++;
          }
        }
        this.db.save();
        return { changes };
      }
      case 'delete': {
        const rows = db[this.table] || [];
        const before = rows.length;
        db[this.table] = rows.filter(r => !this._evalWhere(r, this.whereRaw, args));
        const changes = before - db[this.table].length;
        this.db.save();
        return { changes };
      }
      default:
        return { changes: 0 };
    }
  }

  transaction(fn) {
    return (...args) => {
      try {
        const r = fn(...args);
        this.db.save();
        return r;
      } catch (e) {
        throw e;
      }
    };
  }
}

const db = new JSONDatabase();
export default db;
