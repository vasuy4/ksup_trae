const BASE_URL = 'http://localhost:4000/api';
let token: string | null = null;

export function setToken(t: string) {
  token = t;
  localStorage.setItem('ksup_token', t);
}

export function loadToken() {
  token = localStorage.getItem('ksup_token');
  return token;
}

export async function request(path: string, options: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (!token) loadToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Request failed');
  }
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return res.json();
  return res.text();
}