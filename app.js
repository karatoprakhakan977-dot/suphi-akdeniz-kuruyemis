const filterButtons = document.querySelectorAll('.filter-button');
const productCards = document.querySelectorAll('.product-card');
const menuToggle = document.querySelector('.menu-toggle');
const mainNav = document.querySelector('.main-nav');
const whatsappOrder = document.querySelector('#whatsapp-order');
const whatsappNumber = '905013782121';

const priceStatus = document.querySelector('#price-status');
const priceFields = document.querySelectorAll('[data-price-for]');

function showPriceStatus(message, isError = false) {
  priceStatus.textContent = message;
  priceStatus.classList.toggle('is-error', isError);
}

async function loadPrices() {
  if (!window.priceService.isConfigured()) {
    priceFields.forEach((field) => {
      field.textContent = 'Fiyat bilgisi henüz eklenmedi.';
    });
    showPriceStatus('Ortak fiyat listesi henüz bağlanmadı. Yönetici bağlantı ayarlarını tamamladığında fiyatlar burada görünür.', true);
    return;
  }

  try {
    const prices = await window.priceService.getPrices();
    const pricesById = new Map(prices.map((item) => [item.product_id, item]));

    priceFields.forEach((field) => {
      const price = pricesById.get(field.dataset.priceFor);
      if (!price || price.price === null) {
        field.textContent = 'Fiyat bilgisi için arayınız.';
        return;
      }

      const formattedPrice = new Intl.NumberFormat('tr-TR', {
        style: 'currency',
        currency: 'TRY'
      }).format(Number(price.price));
      field.textContent = `${formattedPrice} / ${price.unit}`;
    });

    showPriceStatus('Fiyat listesi güncel.');
  } catch (error) {
    priceFields.forEach((field) => {
      field.textContent = 'Fiyat bilgisi şu anda görüntülenemiyor.';
    });
    showPriceStatus(`Fiyat listesi yüklenemedi: ${error.message}`, true);
  }
}

loadPrices();
window.addEventListener('focus', loadPrices);

if (/^90\d{10}$/.test(whatsappNumber)) {
  whatsappOrder.disabled = false;
  whatsappOrder.title = 'WhatsApp üzerinden sipariş ver';
  whatsappOrder.addEventListener('click', () => {
    const message = encodeURIComponent('Merhaba, Suphi Akdeniz Kuruyemiş ürünleri hakkında bilgi almak ve sipariş vermek istiyorum.');
    window.open(`https://wa.me/${whatsappNumber}?text=${message}`, '_blank', 'noopener,noreferrer');
  });
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const selectedCategory = button.dataset.filter;

    filterButtons.forEach((item) => {
      const isSelected = item === button;
      item.classList.toggle('is-active', isSelected);
      item.setAttribute('aria-pressed', String(isSelected));
    });

    productCards.forEach((card) => {
      card.hidden = selectedCategory !== 'all' && card.dataset.category !== selectedCategory;
    });
  });
});

menuToggle.addEventListener('click', () => {
  const isExpanded = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isExpanded));
  menuToggle.setAttribute('aria-label', isExpanded ? 'Menüyü aç' : 'Menüyü kapat');
  mainNav.classList.toggle('is-open', !isExpanded);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && mainNav.classList.contains('is-open')) {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Menüyü aç');
    mainNav.classList.remove('is-open');
    menuToggle.focus();
  }
});

mainNav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Menüyü aç');
    mainNav.classList.remove('is-open');
  });
});

document.querySelector('#year').textContent = new Date().getFullYear();
