const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

const TOKEN_KEY = 'game1_admin_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  window.localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  if (options.auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      message = body.message || message;
    } catch {
      // ignore — not a JSON error body
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  get: <T>(path: string, auth = false) => request<T>(path, { method: 'GET', auth }),
  post: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined, auth }),
  put: <T>(path: string, body?: unknown, auth = false) =>
    request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined, auth }),
  delete: <T>(path: string, auth = false) => request<T>(path, { method: 'DELETE', auth }),
  uploadImage: async (file: File): Promise<{ url: string }> => {
    const form = new FormData();
    form.append('file', file);
    const token = getToken();
    const res = await fetch(`${API_URL}/uploads/image`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: form,
    });
    if (!res.ok) throw new Error('Image upload failed');
    return res.json();
  },
  fileUrl: (path?: string | null) => {
    if (!path) return undefined;
    if (path.startsWith('http')) return path;
    return `${API_URL}${path}`;
  },
};

export interface Settings {
  primaryColor: string;
  primaryDeepColor: string;
  primaryContainerColor: string;
  surfaceLowColor: string;
  surfaceContainerColor: string;
  dangerColor: string;
  inkColor: string;
  logoText: string;
  logoUrl: string | null;
  memorizeSeconds: number;
  roundSeconds: number;
  matchesToWin: number;
  gridSize: string;
  cardBackMode: string;
  cardBackImageUrl: string | null;
  updatedAt: string;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
}
