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
  const digits = rawDigits || '918526855565';
  const cleanNumber = digits.length === 10 ? `91${digits}` : digits;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${cleanNumber}${text}`;
}

export function formatWhatsAppDisplay(whatsappNumber) {
  const rawDigits = String(whatsappNumber || '')
    .replace(/\D/g, '')
    .replace(/^0+/, '');
  if (!rawDigits) return '';
  if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
    return `+91 ${rawDigits.slice(2, 7)} ${rawDigits.slice(7)}`;
  }
  if (rawDigits.length === 10) {
    return `+91 ${rawDigits.slice(0, 5)} ${rawDigits.slice(5)}`;
  }
  return `+${rawDigits}`;
}

/**
 * Downscales & compresses large smartphone images in-browser before multipart upload
 * so camera photos (e.g. 5-15 MB iPhone JPEGs) stay within server PHP limits.
 */
export async function compressImageForUpload(file, maxDimension = 1600, quality = 0.86) {
  if (!(file instanceof File)) return file;
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml') return file;
  if (file.size <= 900 * 1024) return file;

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(file);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(file);
        ctx.drawImage(img, 0, 0, width, height);

        const outMime = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'upload';
        const outName = `${baseName}.${outMime === 'image/webp' ? 'webp' : 'jpg'}`;
        canvas.toBlob(
          (blob) => {
            if (blob && blob.size < file.size) {
              resolve(new File([blob], outName, { type: outMime }));
            } else {
              resolve(file);
            }
          },
          outMime,
          quality
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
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
