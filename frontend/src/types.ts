export interface Book {
  id: number;
  isbn: string;
  title: string;
  author: string;
  category: string;
  publisher?: string;
  published_date?: string;
  description?: string;
  cover_url?: string;
  total_quantity: number;
  borrow_count: number;
  available_count?: number;
  is_available?: boolean;
  created_at?: string;
  reservations?: Reservation[];
}

export interface Reader {
  id: number;
  card_number: string;
  name: string;
  phone?: string;
  email?: string;
  created_at?: string;
  borrows?: BorrowRecord[];
  reservations?: Reservation[];
}

export interface BorrowRecord {
  id: number;
  book_id: number;
  reader_id: number;
  borrow_date: string;
  due_date: string;
  return_date?: string;
  status: 'borrowed' | 'overdue' | 'due_soon' | 'returned';
  overdue_days: number;
  fine_amount: number;
  damage_note?: string;
  loss_note?: string;
  compensation_amount?: number;
  compensation_paid?: number;
  title?: string;
  isbn?: string;
  cover_url?: string;
  name?: string;
  card_number?: string;
  phone?: string;
}

export interface Reservation {
  id: number;
  book_id: number;
  reader_id: number;
  reservation_date: string;
  status: 'waiting' | 'notified' | 'fulfilled' | 'cancelled';
  notified: number;
  reader_name?: string;
  card_number?: string;
  title?: string;
  isbn?: string;
  cover_url?: string;
}

export interface Notification {
  id: number;
  reader_id: number;
  type: 'borrow' | 'return' | 'reservation' | 'due_soon' | 'overdue';
  title: string;
  content: string;
  created_at: string;
  read: number;
}

export interface OverviewStats {
  total_books: number;
  total_titles: number;
  total_readers: number;
  current_borrowed: number;
  overdue: number;
  today_borrow: number;
  total_reservations: number;
  overdue_rate: string;
}
