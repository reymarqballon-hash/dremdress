/* ============================================
   DREAMDRESS BACKEND — auth.js
   Handles: Auth, Cart, Products, AI Advisor
   ============================================ */

// ── DATA STORE (localStorage-backed) ──

const DB = {
  get(key) {
    try { return JSON.parse(localStorage.getItem('dd_' + key)); }
    catch { return null; }
  },
  set(key, val) {
    localStorage.setItem('dd_' + key, JSON.stringify(val));
  },
  del(key) { localStorage.removeItem('dd_' + key); }
};

// ── USERS ──

const Auth = {
  register(name, email, password) {
    if (!name || !email || !password) return { ok: false, msg: 'All fields are required.' };
    if (password.length < 6) return { ok: false, msg: 'Password must be at least 6 characters.' };

    const users = DB.get('users') || {};
    if (users[email]) return { ok: false, msg: 'Email already registered.' };

    users[email] = { name, email, password: btoa(password), joined: Date.now() };
    DB.set('users', users);
    DB.set('session', { email, name });
    return { ok: true, msg: 'Account created!' };
  },

  login(email, password) {
    if (!email || !password) return { ok: false, msg: 'Enter email and password.' };

    const users = DB.get('users') || {};
    const u = users[email];
    if (!u || u.password !== btoa(password)) return { ok: false, msg: 'Invalid email or password.' };

    DB.set('session', { email, name: u.name });
    return { ok: true, msg: 'Welcome back, ' + u.name + '!' };
  },

  logout() {
    DB.del('session');
    window.location.href = 'index.html';
  },

  session() { return DB.get('session'); },

  isLoggedIn() { return !!DB.get('session'); }
};

// ── CART ──

const Cart = {
  get() { return DB.get('cart') || []; },

  add(product) {
    const cart = this.get();
    const existing = cart.find(i => i.id === product.id);
    if (existing) { existing.qty = (existing.qty || 1) + 1; }
    else { cart.push({ ...product, qty: 1 }); }
    DB.set('cart', cart);
    this.updateBadge();
    showToast(`"${product.name}" added to cart!`);
  },

  remove(id) {
    const cart = this.get().filter(i => i.id !== id);
    DB.set('cart', cart);
    this.updateBadge();
    renderCartPanel();
  },

  clear() { DB.del('cart'); this.updateBadge(); },

  total() {
    return this.get().reduce((sum, i) => sum + (parseFloat(i.price) * (i.qty || 1)), 0).toFixed(2);
  },

  count() {
    return this.get().reduce((sum, i) => sum + (i.qty || 1), 0);
  },

  updateBadge() {
    const badge = document.getElementById('cartBadge');
    if (badge) {
      const c = this.count();
      badge.textContent = c;
      badge.style.display = c > 0 ? 'flex' : 'none';
    }
  }
};

// ── WISHLIST ──

const Wishlist = {
  get() { return DB.get('wishlist') || []; },
  toggle(id) {
    let list = this.get();
    if (list.includes(id)) {
      list = list.filter(i => i !== id);
      showToast('Removed from wishlist');
    } else {
      list.push(id);
      showToast('Added to wishlist ♥');
    }
    DB.set('wishlist', list);
    return list.includes(id);
  },
  has(id) { return this.get().includes(id); }
};

// ── PRODUCTS DATA ──

const PRODUCTS = [
  { id: 1, name: 'Floral Summer Dress',   price: '49.99',  category: 'Summer',  size: ['S','M','L'],     emoji: '🌸', badge: 'New' },
  { id: 2, name: 'Elegant Black Gown',     price: '89.99',  category: 'Evening', size: ['M','L','XL'],    emoji: '🖤', badge: 'Popular' },
  { id: 3, name: 'Red Party Dress',        price: '69.99',  category: 'Party',   size: ['XS','S','M'],    emoji: '❤️', badge: null },
  { id: 4, name: 'Soft Pink Midi',         price: '54.99',  category: 'Casual',  size: ['S','M','L','XL'], emoji: '🌷', badge: null },
  { id: 5, name: 'Green Summer Dress',     price: '64.99',  category: 'Summer',  size: ['XS','S','M'],    emoji: '🌿', badge: 'New' },
  { id: 6, name: 'Elegant White Dress',    price: '95.00',  category: 'Wedding', size: ['S','M','L'],     emoji: '🤍', badge: 'Popular' },
  { id: 7, name: 'Soft Pink Party Dress',  price: '72.99',  category: 'Party',   size: ['XS','S','M','L'], emoji: '🎀', badge: null },
  { id: 8, name: 'Black Evening Gown',     price: '120.00', category: 'Evening', size: ['M','L','XL'],    emoji: '✨', badge: 'Luxury' },
  { id: 9, name: 'Blue Casual Dress',      price: '48.99',  category: 'Casual',  size: ['S','M','L'],     emoji: '💙', badge: null },
  { id: 10, name: 'Casual Red Dress',      price: '49.99',  category: 'Casual',  size: ['XS','S','M'],    emoji: '🍓', badge: null },
  { id: 11, name: 'Stylish Office Wear',   price: '69.99',  category: 'Work',    size: ['S','M','L','XL'], emoji: '💼', badge: 'New' },
  { id: 12, name: 'Floral Summer Style',   price: '59.99',  category: 'Summer',  size: ['XS','S','M'],    emoji: '🌺', badge: null },
  { id: 13, name: 'Elegant Party Look',    price: '89.99',  category: 'Party',   size: ['S','M','L'],     emoji: '💫', badge: 'Popular' },
  { id: 14, name: 'Maxi Boho Dress',       price: '74.99',  category: 'Summer',  size: ['S','M','L','XL'], emoji: '🌙', badge: null },
  { id: 15, name: 'Velvet Evening Dress',  price: '109.00', category: 'Evening', size: ['M','L'],         emoji: '👑', badge: 'Luxury' },
  { id: 16, name: 'Wrap Casual Dress',     price: '44.99',  category: 'Casual',  size: ['XS','S','M','L'], emoji: '🎋', badge: null },
];

// ── PRODUCT CARD BUILDER ──

function buildProductCard(p, opts = {}) {
  const wished = Wishlist.has(p.id);
  return `
    <div class="product-card" data-id="${p.id}" data-category="${p.category}">
      <div class="img-wrap">
        <div class="img-placeholder">${p.emoji}</div>
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <div class="wishlist" onclick="toggleWishlist(${p.id}, event)" title="Wishlist">
          <i class="${wished ? 'fas' : 'far'} fa-heart" style="${wished ? 'color:var(--gold)' : ''}"></i>
        </div>
      </div>
      <div class="product-info">
        <h4>${p.name}</h4>
        <div class="category-tag">${p.category}</div>
        <div class="price-row">
          <span class="price">$${p.price}</span>
          <button class="add-btn" onclick="addToCart(${p.id})">Add to Cart</button>
        </div>
      </div>
    </div>
  `;
}

// ── CART PANEL ──

function openCart() {
  document.getElementById('cartOverlay')?.classList.add('open');
  document.getElementById('cartPanel')?.classList.add('open');
  renderCartPanel();
}

function closeCart() {
  document.getElementById('cartOverlay')?.classList.remove('open');
  document.getElementById('cartPanel')?.classList.remove('open');
}

function renderCartPanel() {
  const items = Cart.get();
  const el = document.getElementById('cartItems');
  if (!el) return;

  if (!items.length) {
    el.innerHTML = `
      <div class="empty-cart">
        <i class="fas fa-shopping-bag"></i>
        <p>Your cart is empty</p>
      </div>`;
    document.getElementById('cartTotal').textContent = '$0.00';
    return;
  }

  el.innerHTML = items.map(i => `
    <div class="cart-item">
      <div class="cart-item-img">${i.emoji}</div>
      <div class="cart-item-info">
        <h4>${i.name}</h4>
        <div class="item-price">$${i.price} × ${i.qty || 1}</div>
        <span class="cart-item-remove" onclick="Cart.remove(${i.id})">Remove</span>
      </div>
    </div>
  `).join('');

  document.getElementById('cartTotal').textContent = '$' + Cart.total();
}

// ── ACTIONS ──

function addToCart(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (p) Cart.add(p);
}

function toggleWishlist(id, e) {
  e?.stopPropagation();
  const wished = Wishlist.toggle(id);
  const el = e?.currentTarget?.querySelector('i');
  if (el) {
    el.className = wished ? 'fas fa-heart' : 'far fa-heart';
    el.style.color = wished ? 'var(--gold)' : '';
  }
}

// ── TOAST ──

function showToast(msg) {
  let t = document.getElementById('globalToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'globalToast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// ── AUTH HANDLERS (for landing page) ──

function handleLogin() {
  const email = document.getElementById('loginEmail')?.value.trim();
  const pass  = document.getElementById('loginPassword')?.value;
  const msg   = document.getElementById('loginMsg');

  const result = Auth.login(email, pass);
  if (msg) {
    msg.textContent = result.msg;
    msg.className = 'auth-msg ' + (result.ok ? 'success' : 'error');
  }
  if (result.ok) setTimeout(() => window.location.href = 'home.html', 800);
}

function handleRegister() {
  const name  = document.getElementById('regName')?.value.trim();
  const email = document.getElementById('regEmail')?.value.trim();
  const pass  = document.getElementById('regPass')?.value;
  const pass2 = document.getElementById('regPass2')?.value;
  const msg   = document.getElementById('regMsg');

  if (pass !== pass2) {
    if (msg) { msg.textContent = 'Passwords do not match.'; msg.className = 'auth-msg error'; }
    return;
  }

  const result = Auth.register(name, email, pass);
  if (msg) {
    msg.textContent = result.msg;
    msg.className = 'auth-msg ' + (result.ok ? 'success' : 'error');
  }
  if (result.ok) setTimeout(() => window.location.href = 'home.html', 900);
}

// ── ACTIVE NAV ──

function setActiveNav() {
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navbar nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href && page.includes(href.replace('.html', ''))) a.classList.add('active');
  });
}

// ── AI STYLE ADVISOR ──

const AIAdvisor = {
  history: [],

  async ask(question) {
    this.history.push({ role: 'user', content: question });

    const systemPrompt = `You are Aria, the AI style advisor for DreamDress — an elegant women's fashion boutique. 
You help customers find the perfect dress for their occasion, body type, and style preference.
You know our product catalog: ${JSON.stringify(PRODUCTS.map(p => ({ name: p.name, category: p.category, price: '$' + p.price })))}
Be warm, stylish, and concise. Give specific dress recommendations from our catalog when relevant.
Keep responses under 100 words. Format nicely.`;

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: systemPrompt,
          messages: this.history
        })
      });

      const data = await res.json();
      const reply = data.content?.[0]?.text || "I'd love to help you find the perfect dress! Tell me about the occasion.";
      this.history.push({ role: 'assistant', content: reply });
      return reply;
    } catch (err) {
      return "I'm having a moment — please try again shortly!";
    }
  }
};

// ── AI CHAT UI ──

function initAIAdvisor() {
  const container = document.getElementById('aiMessages');
  const input = document.getElementById('aiInput');
  const btn = document.getElementById('aiSendBtn');
  if (!container) return;

  function appendMsg(text, role) {
    const div = document.createElement('div');
    div.className = 'ai-msg ' + role;
    div.textContent = text;
    container.appendChild(div);
    container.scrollTop = container.scrollHeight;
    return div;
  }

  async function sendMsg() {
    const q = input?.value.trim();
    if (!q) return;
    if (input) input.value = '';

    appendMsg(q, 'user');
    const loading = appendMsg('Aria is thinking…', 'bot loading');

    const reply = await AIAdvisor.ask(q);
    loading.textContent = reply;
    loading.classList.remove('loading');
  }

  btn?.addEventListener('click', sendMsg);
  input?.addEventListener('keydown', e => { if (e.key === 'Enter') sendMsg(); });

  // Initial greeting
  appendMsg("Hi! I'm Aria, your personal style advisor 👗 Tell me about your occasion and I'll find the perfect DreamDress for you!", 'bot');
}

// ── INIT ──

document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();
  Cart.updateBadge();
  initAIAdvisor();

  // Session display
  const sess = Auth.session();
  const nameEl = document.getElementById('userGreeting');
  if (nameEl && sess) nameEl.textContent = 'Hi, ' + sess.name.split(' ')[0];

  // Cart overlay close on backdrop click
  document.getElementById('cartOverlay')?.addEventListener('click', closeCart);
});
