const loginPanel = document.querySelector('#login-panel');
const resetRequestPanel = document.querySelector('#reset-request-panel');
const newPasswordPanel = document.querySelector('#new-password-panel');
const pricesPanel = document.querySelector('#prices-panel');
const loginForm = document.querySelector('#login-form');
const resetRequestForm = document.querySelector('#reset-request-form');
const newPasswordForm = document.querySelector('#new-password-form');
const editorList = document.querySelector('#price-editor-list');
const adminStatus = document.querySelector('#admin-status');
const logoutButton = document.querySelector('#logout-button');

function showPanel(panel) {
  [loginPanel, resetRequestPanel, newPasswordPanel, pricesPanel].forEach((item) => {
    item.hidden = item !== panel;
  });
}

function showAdminStatus(message, isError = false) {
  adminStatus.textContent = message;
  adminStatus.classList.toggle('is-error', isError);
  adminStatus.hidden = !message;
}

function setAuthenticated(isAuthenticated) {
  showPanel(isAuthenticated ? pricesPanel : loginPanel);
}

function renderPriceEditors(prices) {
  const pricesById = new Map(prices.map((price) => [price.product_id, price]));
  editorList.replaceChildren();

  window.PRODUCT_CATALOG.forEach((product) => {
    const price = pricesById.get(product.id);
    const row = document.createElement('form');
    row.className = 'price-editor';
    row.dataset.productId = product.id;

    const heading = document.createElement('h3');
    heading.textContent = product.name;
    row.append(heading);

    const priceLabel = document.createElement('label');
    priceLabel.className = 'admin-field';
    const priceCaption = document.createElement('span');
    priceCaption.textContent = 'Fiyat (TL)';
    const priceInput = document.createElement('input');
    priceInput.name = 'price';
    priceInput.type = 'number';
    priceInput.min = '0';
    priceInput.step = '0.01';
    priceInput.inputMode = 'decimal';
    priceInput.value = price?.price ?? '';
    priceInput.setAttribute('aria-label', `${product.name} fiyatı (TL)`);
    priceLabel.append(priceCaption, priceInput);

    const unitLabel = document.createElement('label');
    unitLabel.className = 'admin-field';
    const unitCaption = document.createElement('span');
    unitCaption.textContent = 'Birim';
    const unitInput = document.createElement('input');
    unitInput.name = 'unit';
    unitInput.type = 'text';
    unitInput.maxLength = 30;
    unitInput.required = true;
    unitInput.value = price?.unit || 'kg';
    unitInput.setAttribute('aria-label', `${product.name} satış birimi`);
    unitLabel.append(unitCaption, unitInput);

    const saveButton = document.createElement('button');
    saveButton.className = 'button button-dark admin-save';
    saveButton.type = 'submit';
    saveButton.textContent = 'Kaydet';
    row.append(priceLabel, unitLabel, saveButton);
    row.addEventListener('submit', savePrice);
    editorList.append(row);
  });
}

async function loadPriceEditors() {
  const prices = await window.priceService.getPrices();
  renderPriceEditors(prices);
}

function requireAdminRole(session) {
  if (session?.user?.app_metadata?.role !== 'admin') {
    throw new Error('Bu hesap yönetici yetkisine sahip değil. Supabase kurulumundaki yönetici rolü adımını tamamlayın.');
  }
}

async function savePrice(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const product = window.PRODUCT_CATALOG.find((item) => item.id === form.dataset.productId);
  const priceInput = form.elements.namedItem('price');
  const unitInput = form.elements.namedItem('unit');
  const saveButton = form.querySelector('button[type="submit"]');
  const price = priceInput.value === '' ? null : Number(priceInput.value);
  const unit = unitInput.value.trim();

  if (!product || (price !== null && (!Number.isFinite(price) || price < 0)) || !unit) {
    showAdminStatus('Geçerli bir sıfır veya pozitif fiyat ve satış birimi girin.', true);
    return;
  }

  saveButton.disabled = true;
  showAdminStatus(`${product.name} fiyatı kaydediliyor…`);
  try {
    await window.priceService.updatePrice(product.id, price, unit);
    showAdminStatus(`${product.name} fiyatı kaydedildi ve ziyaretçiler için güncellendi.`);
  } catch (error) {
    showAdminStatus(`Fiyat kaydedilemedi: ${error.message}`, true);
  } finally {
    saveButton.disabled = false;
  }
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = loginForm.querySelector('button[type="submit"]');
  const formData = new FormData(loginForm);
  submitButton.disabled = true;
  showAdminStatus('Giriş yapılıyor…');

  try {
    const session = await window.priceService.signIn(formData.get('email').trim(), formData.get('password'));
    requireAdminRole(session);
    await loadPriceEditors();
    setAuthenticated(true);
    loginForm.reset();
    showAdminStatus('Giriş başarılı. Fiyatları düzenleyebilirsiniz.');
  } catch (error) {
    setAuthenticated(false);
    showAdminStatus(`Giriş yapılamadı: ${error.message}`, true);
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector('#show-reset-request').addEventListener('click', () => {
  resetRequestForm.reset();
  showPanel(resetRequestPanel);
  showAdminStatus('');
  resetRequestForm.elements.namedItem('email').focus();
});

document.querySelector('.return-to-login').addEventListener('click', () => {
  showPanel(loginPanel);
  showAdminStatus('');
  loginForm.elements.namedItem('email').focus();
});

resetRequestForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = resetRequestForm.querySelector('button[type="submit"]');
  const email = resetRequestForm.elements.namedItem('email').value.trim();
  submitButton.disabled = true;
  showAdminStatus('Sıfırlama e-postası gönderiliyor…');

  try {
    if (!['https:', 'http:'].includes(window.location.protocol)) {
      throw new Error('Şifre sıfırlama e-postası için siteyi HTTPS üzerinden açın.');
    }
    const redirectTo = new URL(window.location.pathname, window.location.href).href;
    await window.priceService.sendPasswordReset(email, redirectTo);
    showAdminStatus('Adres kayıtlıysa, şifre sıfırlama bağlantısı e-posta adresinize gönderildi. Gelen kutunuzu ve spam klasörünü kontrol edin.');
    resetRequestForm.reset();
  } catch (error) {
    showAdminStatus(`Sıfırlama e-postası gönderilemedi: ${error.message}`, true);
  } finally {
    submitButton.disabled = false;
  }
});

newPasswordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = newPasswordForm.querySelector('button[type="submit"]');
  const password = newPasswordForm.elements.namedItem('password').value;
  const confirmation = newPasswordForm.elements.namedItem('password-confirmation').value;
  if (password !== confirmation) {
    showAdminStatus('Girilen şifreler eşleşmiyor.', true);
    return;
  }

  const recoveryParams = new URLSearchParams(window.location.hash.slice(1));
  const accessToken = recoveryParams.get('access_token');
  if (recoveryParams.get('type') !== 'recovery' || !accessToken) {
    showAdminStatus('Şifre sıfırlama bağlantısı geçersiz veya süresi dolmuş. Yeni bağlantı isteyin.', true);
    return;
  }

  submitButton.disabled = true;
  showAdminStatus('Yeni şifreniz güncelleniyor…');
  try {
    await window.priceService.updatePassword(password, accessToken);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    newPasswordForm.reset();
    showPanel(loginPanel);
    showAdminStatus('Şifreniz güncellendi. Yeni şifrenizle giriş yapabilirsiniz.');
    loginForm.elements.namedItem('email').focus();
  } catch (error) {
    showAdminStatus(`Şifre güncellenemedi: ${error.message}`, true);
  } finally {
    submitButton.disabled = false;
  }
});

logoutButton.addEventListener('click', () => {
  window.priceService.signOut();
  editorList.replaceChildren();
  loginForm.reset();
  setAuthenticated(false);
  showAdminStatus('Oturum kapatıldı.');
});

document.querySelector('#year').textContent = new Date().getFullYear();

const recoveryParams = new URLSearchParams(window.location.hash.slice(1));
if (recoveryParams.get('type') === 'recovery') {
  showPanel(newPasswordPanel);
  if (!recoveryParams.get('access_token')) {
    showAdminStatus('Şifre sıfırlama bağlantısı eksik veya geçersiz. Yeni bir bağlantı isteyin.', true);
  } else {
    showAdminStatus('');
  }
} else if (!window.priceService.isConfigured()) {
  showAdminStatus('Supabase bağlantısı henüz yapılandırılmadı. Önce README dosyasındaki kurulum adımlarını tamamlayın.', true);
} else {
  window.priceService.getSession().then(async (session) => {
    if (!session) return;
    requireAdminRole(session);
    await loadPriceEditors();
    setAuthenticated(true);
    showAdminStatus('Oturumunuz açık. Fiyatları düzenleyebilirsiniz.');
  }).catch((error) => {
    setAuthenticated(false);
    showAdminStatus(`Kayıtlı oturum açılamadı: ${error.message}`, true);
  });
}
