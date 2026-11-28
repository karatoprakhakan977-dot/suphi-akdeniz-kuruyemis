(() => {
  const SESSION_KEY = 'suphi-akdeniz-supabase-session';

  function getConfig() {
    const config = window.SUPABASE_CONFIG;
    if (!config || !config.url || !config.anonKey) {
      throw new Error('Supabase bağlantısı yapılandırılmamış. supabase-config.js dosyasına proje URL’si ve anon key ekleyin.');
    }
    let url;
    try {
      url = new URL(config.url);
      if (!['https:', 'http:'].includes(url.protocol)) throw new Error();
    } catch {
      throw new Error('Supabase proje adresi geçersiz. URL https:// ile başlayan geçerli bir adres olmalıdır.');
    }
    return {
      url: url.toString().replace(/\/+$/, ''),
      anonKey: config.anonKey
    };
  }

  async function request(path, options = {}) {
    const config = getConfig();
    const headers = new Headers(options.headers || {});
    headers.set('apikey', config.anonKey);
    if (options.token) {
      headers.set('Authorization', 'Bearer ' + options.token);
    }

    if (options.body !== undefined) headers.set('Content-Type', 'application/json');
    const controller = typeof AbortController === 'undefined' ? null : new AbortController();
    const timeoutId = controller
      ? window.setTimeout(() => controller.abort(), 12000)
      : null;

    let response;
    try {
      response = await fetch(`${config.url}${path}`, {
        method: options.method || 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        signal: controller?.signal
      });
    } catch (error) {
      if (error?.name === 'AbortError') {
        throw new Error('Supabase isteği zaman aşımına uğradı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
      }
      throw new Error('Supabase sunucusuna bağlanılamadı. Proje adresini ve internet bağlantısını kontrol edin.');
    } finally {
      if (timeoutId) window.clearTimeout(timeoutId);
    }
    const text = await response.text();
    let result = null;
    if (text) {
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error(`Supabase yanıtı okunamadı (HTTP ${response.status}).`);
      }
    }
    if (!response.ok) {
      throw new Error(result?.message || result?.msg || result?.error_description || `Supabase isteği başarısız (HTTP ${response.status}).`);
    }
    return result;
  }

  function readSession() {
    const stored = localStorage.getItem(SESSION_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      localStorage.removeItem(SESSION_KEY);
      throw new Error('Kayıtlı oturum okunamadı. Lütfen yeniden giriş yapın.');
    }
  }

  function saveSession(session) {
    const normalized = {
      ...session,
      expires_at: session.expires_at || Math.floor(Date.now() / 1000) + session.expires_in
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
    return normalized;
  }

  async function signIn(email, password) {
    const result = await request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: { email, password }
    });
    return saveSession(result);
  }

  async function sendPasswordReset(email, redirectTo) {
    const query = new URLSearchParams({ redirect_to: redirectTo });
    await request(`/auth/v1/recover?${query}`, {
      method: 'POST',
      body: { email }
    });
  }

  async function updatePassword(password, accessToken) {
    await request('/auth/v1/user', {
      method: 'PUT',
      token: accessToken,
      body: { password }
    });
  }

  async function getSession() {
    const session = readSession();
    if (!session) return null;
    if (session.expires_at > Math.floor(Date.now() / 1000) + 60) return session;
    if (!session.refresh_token) {
      localStorage.removeItem(SESSION_KEY);
      throw new Error('Oturum süresi doldu. Lütfen yeniden giriş yapın.');
    }
    try {
      const refreshed = await request('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: { refresh_token: session.refresh_token }
      });
      return saveSession(refreshed);
    } catch (error) {
      localStorage.removeItem(SESSION_KEY);
      throw new Error(`Oturum yenilenemedi. Yeniden giriş yapın: ${error.message}`);
    }
  }

  async function getPrices() {
    const query = '?select=product_id,price,unit,updated_at';
    return request(`/rest/v1/product_prices${query}`);
  }

  async function updatePrice(productId, price, unit) {
    const session = await getSession();
    if (!session) throw new Error('Oturum açmanız gerekiyor.');
    const result = await request(`/rest/v1/product_prices?product_id=eq.${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      token: session.access_token,
      headers: { Prefer: 'return=representation' },
      body: { price, unit }
    });
    if (!Array.isArray(result) || result.length !== 1) {
      throw new Error('Fiyat kaydedilemedi. Ürün kaydı bulunamadı veya hesabınızın düzenleme yetkisi yok.');
    }
    return result[0];
  }

  function signOut() {
    localStorage.removeItem(SESSION_KEY);
  }

  window.priceService = {
    isConfigured() {
      const config = window.SUPABASE_CONFIG;
      return Boolean(config && config.url && config.anonKey);
    },
    getPrices,
    signIn,
    sendPasswordReset,
    updatePassword,
    getSession,
    updatePrice,
    signOut
  };
})();
