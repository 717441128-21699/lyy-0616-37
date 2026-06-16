const BASE = '/api';

const request = async <T>(url: string, options: RequestInit = {}): Promise<T> => {
  const res = await fetch(BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: '请求失败' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
};

export const api = {
  books: {
    list: (params: { search?: string; category?: string; page?: number; pageSize?: number }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<{ books: any[]; total: number; page: number; pageSize: number }>(`/books?${q}`);
    },
    categories: () => request<string[]>('/books/categories'),
    get: (id: number) => request<any>(`/books/${id}`),
    lookup: (isbn: string) => request<any>(`/books/lookup/${isbn}`),
    create: (data: any) => request<any>('/books', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => request<any>(`/books/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    delete: (id: number) => request<any>(`/books/${id}`, { method: 'DELETE' }),
  },
  readers: {
    list: (search?: string) => {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      return request<any[]>(`/readers${q}`);
    },
    get: (id: number) => request<any>(`/readers/${id}`),
    create: (data: any) => request<any>('/readers', { method: 'POST', body: JSON.stringify(data) }),
  },
  borrow: {
    create: (data: { card_number: string; isbn: string }) =>
      request<any>('/borrow', { method: 'POST', body: JSON.stringify(data) }),
    return: (recordId: number, data?: any) =>
      request<any>(`/return/${recordId}`, { method: 'POST', body: JSON.stringify(data || {}) }),
    records: (params: { status?: string; page?: number; pageSize?: number }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<any>(`/borrow-records?${q}`);
    },
    activeRecords: (search?: string) => {
      const q = search ? `?search=${encodeURIComponent(search)}` : '';
      return request<{ list: any[] }>(`/borrow-records/active${q}`);
    },
    compensation: (recordId: number, data: any) =>
      request<any>(`/compensation/${recordId}`, { method: 'POST', body: JSON.stringify(data) }),
  },
  reserve: {
    create: (data: { card_number: string; isbn: string }) =>
      request<any>('/reserve', { method: 'POST', body: JSON.stringify(data) }),
    list: (params?: { status?: string; search?: string; page?: number; pageSize?: number }) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : '';
      return request<any>(`/reservations${q}`);
    },
    listByBook: (bookId: number) => request<any>(`/reservations/book/${bookId}`),
    fulfill: (id: number) => request<any>(`/reservations/${id}/fulfill`, { method: 'POST' }),
    cancel: (id: number) => request<any>(`/reservations/${id}/cancel`, { method: 'POST' }),
  },
  inventory: {
    logs: (bookId: number, params?: { page?: number; pageSize?: number }) => {
      const q = params ? `?${new URLSearchParams(params as any).toString()}` : '';
      return request<any>(`/inventory-logs/${bookId}${q}`);
    },
  },
  compensations: {
    list: (params: { type?: string; paid?: string; search?: string; page?: number; pageSize?: number }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<any>(`/compensations?${q}`);
    },
  },
  notifications: {
    list: (readerId: number) => request<any[]>(`/notifications/${readerId}`),
    read: (id: number) => request<any>(`/notifications/${id}/read`, { method: 'POST' }),
  },
  stats: {
    overview: () => request<any>('/stats/overview'),
    hotBooks: (limit = 10) => request<any[]>(`/stats/hot-books?limit=${limit}`),
    monthlyTrend: () => request<any[]>('/stats/monthly-trend'),
    overdueList: () => request<any[]>('/stats/overdue-list'),
  },
  admin: {
    runNotify: () => request<any>('/admin/run-notify', { method: 'POST' }),
  },
};
