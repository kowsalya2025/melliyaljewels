import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { setCartSessionToken, setCsrfToken } from '../services/api';

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [siteConfig, setSiteConfig] = useState({
    settings: {
      business_name: 'MelliYaal Boutique',
      business_name_tamil: 'மெல்லியாழ்',
      tagline: 'ALL JEWELS. ONE PLACE. YOU.',
      announcement_text: 'Free Pan-India Shipping above ₹999 • Use code MELLIYAL10 for 10% OFF on orders above ₹799!',
      announcement_active: '1',
      contact_phone: '+91 93422 45971',
      whatsapp_number: '918526855565',
      contact_email: '',
      business_address: 'Paramathi Velur, Namakkal, Tamil Nadu',
      instagram_url: 'https://instagram.com/melliyaal.boutique',
      instagram_handle: '@melliyaal.boutique',
      shipping_fee: '60',
      free_shipping_threshold: '999',
    },
    banners: [],
    testimonials: [],
  });
  const [categories, setCategories] = useState([]);
  const [backendConnected, setBackendConnected] = useState(true);
  const [cart, setCart] = useState({
    items: [],
    item_count: 0,
    subtotal: 0,
    product_savings: 0,
    shipping_amount: 0,
    free_shipping_threshold: 999,
    total_amount: 0,
    has_stock_issues: false,
  });
  const [wishlistIds, setWishlistIds] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const res = await api.get('/api/site-config');
      const payload = res.data?.data;
      if (payload) {
        const s = { ...(payload.settings || {}) };
        if (!s.instagram_handle || s.instagram_handle === '@melliyalboutique') {
          s.instagram_handle = '@melliyaal.boutique';
        }
        if (!s.instagram_url || s.instagram_url === 'https://instagram.com/melliyalboutique') {
          s.instagram_url = 'https://instagram.com/melliyaal.boutique';
        }
        if (s.business_name === 'MelliYal Boutique') {
          s.business_name = 'MelliYaal Boutique';
        }
        if (s.business_name_tamil === 'மெல்லியல் Boutique') {
          s.business_name_tamil = 'மெல்லியாழ்';
        }
        setSiteConfig({ ...payload, settings: s });
      }
    } catch {
      // Keep graceful defaults
    }
  }, []);

  const refreshCategories = useCallback(async () => {
    try {
      const res = await api.get('/api/categories');
      if (Array.isArray(res.data?.data)) {
        setCategories(res.data.data);
        setBackendConnected(true);
      } else {
        setCategories([]);
        setBackendConnected(false);
      }
    } catch {
      setCategories([]);
      setBackendConnected(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const res = await api.get('/api/cart');
      const data = res.data?.data;
      if (data) {
        if (data.cart_session) setCartSessionToken(data.cart_session);
        setCart(data);
      }
    } catch {
      // ignore
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const res = await api.get('/api/wishlist');
      const list = res.data?.data || [];
      setWishlistIds(list.map((p) => Number(p.id)));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  const refreshSessions = useCallback(async () => {
    try {
      const csrfRes = await api.get('/api/csrf-token');
      if (csrfRes.data?.data?.csrf_token) {
        setCsrfToken(csrfRes.data.data.csrf_token);
      }
    } catch {
      // ignore
    }

    const [custRes, admRes] = await Promise.allSettled([
      api.get('/api/auth/me'),
      api.get('/api/admin/auth/me'),
    ]);

    if (custRes.status === 'fulfilled' && custRes.value.data?.data?.customer) {
      setCustomer(custRes.value.data.data.customer);
      refreshWishlist();
    } else {
      setCustomer(null);
    }

    if (admRes.status === 'fulfilled' && admRes.value.data?.data?.admin) {
      setAdmin(admRes.value.data.data.admin);
    } else {
      setAdmin(null);
    }

    setAuthReady(true);
  }, [refreshWishlist]);

  useEffect(() => {
    refreshSiteConfig();
    refreshCategories();
    refreshCart();
    refreshSessions();
  }, [refreshSiteConfig, refreshCategories, refreshCart, refreshSessions]);

  const addToCart = async (productId, quantity = 1, variantId = null, openDrawer = true) => {
    try {
      const res = await api.post('/api/cart', {
        product_id: productId,
        quantity,
        variant_id: variantId,
      });
      if (res.data?.data) {
        if (res.data.data.cart_session) setCartSessionToken(res.data.data.cart_session);
        setCart(res.data.data);
      }
      if (openDrawer) {
        setCartDrawerOpen(true);
      }
      showToast(res.data?.message || 'Added to shopping bag');
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to add item to bag.', 'danger');
      return false;
    }
  };

  const updateCartQty = async (itemId, quantity) => {
    try {
      const res = await api.put(`/api/cart/${itemId}`, { quantity });
      if (res.data?.data) setCart(res.data.data);
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update quantity.', 'danger');
      return false;
    }
  };

  const removeCartItem = async (itemId) => {
    try {
      const res = await api.delete(`/api/cart/${itemId}`);
      if (res.data?.data) setCart(res.data.data);
      showToast('Item removed from bag');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to remove item.', 'danger');
    }
  };

  const toggleWishlist = async (productId) => {
    if (!customer) {
      showToast('Please sign in to save pieces to your wishlist.', 'warning');
      return false;
    }
    try {
      const res = await api.post('/api/wishlist/toggle', { product_id: productId });
      const wishlisted = res.data?.data?.wishlisted;
      setWishlistIds((prev) =>
        wishlisted ? [...new Set([...prev, Number(productId)])] : prev.filter((id) => id !== Number(productId))
      );
      showToast(res.data?.message || 'Wishlist updated');
      return true;
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update wishlist.', 'danger');
      return false;
    }
  };

  const customerLogout = async () => {
    try {
      await api.post('/api/auth/logout');
    } catch {
      // ignore
    }
    setCustomer(null);
    setWishlistIds([]);
    refreshCart();
    showToast('Signed out successfully');
  };

  const adminLogout = async () => {
    try {
      await api.post('/api/admin/auth/logout');
    } catch {
      // ignore
    }
    setAdmin(null);
    showToast('Admin signed out');
  };

  return (
    <StoreContext.Provider
      value={{
        siteConfig,
        settings: siteConfig?.settings || {},
        categories,
        backendConnected,
        cart,
        wishlistIds,
        customer,
        admin,
        authReady,
        quickViewProduct,
        setQuickViewProduct,
        cartDrawerOpen,
        setCartDrawerOpen,
        setCustomer,
        setAdmin,
        refreshSiteConfig,
        refreshCategories,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartQty,
        removeCartItem,
        toggleWishlist,
        customerLogout,
        adminLogout,
        showToast,
      }}
    >
      {children}

      {/* Global Toast Stack */}
      <div
        className="position-fixed global-toast-stack no-print"
        style={{ zIndex: 1090 }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`alert shadow-sm mb-2 py-2 px-3 d-flex align-items-center justify-content-between ${
              t.type === 'danger'
                ? 'alert-danger'
                : t.type === 'warning'
                ? 'alert-warning'
                : 'text-white'
            }`}
            style={
              t.type === 'success'
                ? { backgroundColor: '#49351F', borderColor: '#C5A253', borderRadius: '10px' }
                : { borderRadius: '10px' }
            }
          >
            <span className="small fw-medium">{t.message}</span>
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
