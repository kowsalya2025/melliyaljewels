import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const CART_SESSION_KEY = 'melliyal_cart_session';

export function getCartSessionToken() {
  let token = localStorage.getItem(CART_SESSION_KEY);
  if (!token) {
    token = 'myb_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(CART_SESSION_KEY, token);
  }
  return token;
}

export function setCartSessionToken(token) {
  if (token) {
    localStorage.setItem(CART_SESSION_KEY, token);
  }
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith('/') ? url : '/' + url}`;
}

export function formatINR(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function buildWhatsAppUrl(whatsappNumber, message) {
  const rawDigits = String(whatsappNumber || '')
    .replace(/\D/g, '')
    .replace(/^0+/, '');
  const digits = rawDigits || '919840077889';
  const cleanNumber = digits.length === 10 ? `91${digits}` : digits;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${cleanNumber}${text}`;
}

export function formatPaymentMethodLabel(method) {
  if (method === 'WHATSAPP') return 'WhatsApp Order';
  if (method === 'UPI_ONLINE') return 'UPI / Online Payment';
  return 'Cash on Delivery';
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
});

let csrfTokenCache = null;

export function setCsrfToken(token) {
  csrfTokenCache = token;
}

export async function ensureCsrfToken() {
  if (csrfTokenCache) return csrfTokenCache;
  const res = await api.get('/api/csrf-token');
  csrfTokenCache = res.data?.data?.csrf_token || '';
  return csrfTokenCache;
}

api.interceptors.request.use(async (config) => {
  config.headers['X-Cart-Session'] = getCartSessionToken();
  const method = (config.method || 'get').toLowerCase();
  if (['post', 'put', 'patch', 'delete'].includes(method)) {
    const token = await ensureCsrfToken();
    if (token) {
      config.headers['X-CSRF-Token'] = token;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 403 && !original?._csrfRetried) {
      original._csrfRetried = true;
      csrfTokenCache = null;
      const token = await ensureCsrfToken();
      if (token) {
        original.headers['X-CSRF-Token'] = token;
        return api(original);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
