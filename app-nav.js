/* Menu dưới dùng chung cho cả website: Trang chủ · 3 sổ ghim · Tất cả sổ (giữa)
   Thêm sổ mới: thêm 1 dòng vào NOTEBOOKS. */
(function () {
  const NOTEBOOKS = [
    { id: 'travel', name: 'Du lịch', icon: 'travel', bg: '#0d4a5b', dark: true, href: '/du-lich' },
    { id: 'books', name: 'Tủ sách', icon: 'book', bg: '#f3cbe7', href: '/tu-sach' },
    { id: 'recipes', name: 'Làm bánh', icon: 'cake', bg: '#d9d5f6', href: '/lam-banh' },
    { id: 'yarn', name: 'Đan móc len', icon: 'yarn', bg: '#cfe5ec', href: '/dan-moc' },
    { id: 'calo', name: 'Calories', icon: 'flame', bg: '#edf3a6', href: '/calories' },
    { id: 'thuchi', name: 'Thu chi', icon: 'wallet', bg: '#dcf1e0', href: '/thu-chi' },
    { id: 'tarot', name: 'Tarot', icon: 'tarot', bg: '#f3cbe7', href: '/tarot' },
    { id: 'personal', name: 'Cá nhân', icon: 'person', bg: '#d9d5f6', href: '/ca-nhan' }
  ];
  const QUICK = [
    ['flame', 'Ghi một bữa ăn', '#edf3a6', '/calories#them'], ['book', 'Thêm một cuốn sách', '#f3cbe7', '/tu-sach#them'],
    ['cake', 'Thêm công thức bánh', '#d9d5f6', '/lam-banh#them'], ['yarn', 'Thêm mẫu đan móc', '#cfe5ec', '/dan-moc#them'],
    ['tarot', 'Thêm trải bài', '#f3cbe7', '/tarot#them'],
    ['travel', 'Thêm chuyến đi', '#cfe5ec', '/du-lich#home'],
    ['wallet', 'Ghi thu chi', '#edf3a6', '/#thuchi']
  ];
  const DEFAULT_PINS = ['calo', 'travel', 'personal'];
  const MAX_PINS = 3;
  const P = {
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    travel: '<path d="M3 20h18M6 20l7-14 3 6 2-2 3 10"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z"/>',
    cake: '<path d="M5 11h14l-1.5 9h-11z"/><path d="M7 11q1-6 5-6t5 6"/>',
    yarn: '<circle cx="11" cy="13" r="7"/><path d="M5 11q6 3 12 0M5 15q6 3 12 0M15 7l5-4"/>',
    wallet: '<path d="M4 8a3 3 0 0 1 3-3h10v3M4 8v9a3 3 0 0 0 3 3h13V8H4z"/><path d="M16 14h.01"/>',
    flame: '<path d="M12 3q6 6 6 11a6 6 0 0 1-12 0q0-3 3-6 0 3 2 4 1-5 1-9z"/>',
    tarot: '<rect x="4" y="6" width="9" height="14" rx="2"/><path d="M9 3h8a3 3 0 0 1 3 3v11"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-7 8-7s8 3 8 7"/>'
  };
  const ic = (n, sw = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

  const css = `
#gnav{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom));width:min(360px,calc(100% - 32px));background:#fff;border-radius:32px;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));align-items:center;padding:6px;box-shadow:0 10px 30px rgba(10,40,50,.14);z-index:50;font-family:"Be Vietnam Pro",system-ui,sans-serif}
#gnav[hidden]{display:none}
#gnav a,#gnav button{display:grid;place-items:center;height:52px;border-radius:26px;color:#5d6f74;border:0;background:none;padding:0;cursor:pointer;text-decoration:none}
#gnav svg{width:24px;height:24px}
#gnav [aria-current=page]{background:#f3cbe7;color:#14242a}
#gnav .gn-center{justify-self:center;width:56px;height:56px;border-radius:50%;background:#0d4a5b;color:#fff;box-shadow:0 6px 16px rgba(13,74,91,.3)}
#gnav .gn-center svg{width:26px;height:26px}
#gnav :focus-visible,.gn-sh :focus-visible{outline:2px solid #e0469b;outline-offset:2px}
.gn-ov{position:fixed;inset:0;background:rgba(8,25,30,.45);display:flex;align-items:flex-end;justify-content:center;z-index:60;font-family:"Be Vietnam Pro",system-ui,sans-serif;color:#14242a}
.gn-sh{background:#fff;width:min(480px,100%);max-height:88%;overflow:auto;border-radius:30px 30px 0 0;padding:20px 18px calc(20px + env(safe-area-inset-bottom))}
.gn-sh h2{font-size:22px;font-weight:500;margin:0;flex:1}
.gn-hd{display:flex;align-items:center;gap:10px}
.gn-x{width:44px;height:44px;border-radius:50%;background:#f2f6f6;border:0;display:grid;place-items:center;cursor:pointer;color:#14242a}
.gn-x svg{width:20px;height:20px}
.gn-mute{color:#5d6f74;font-size:14px;margin:4px 0 0}
.gn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}
.gn-nb{border-radius:24px;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:120px}
.gn-nb a{display:flex;align-items:center;gap:8px;color:inherit;text-decoration:none;font-weight:700;font-size:16px}
.gn-nb a svg{width:22px;height:22px}
.gn-pin{align-self:flex-start;min-height:36px;padding:0 12px;border-radius:99px;font:600 13px "Be Vietnam Pro",system-ui,sans-serif;border:0;cursor:pointer;background:rgba(255,255,255,.6);color:#14242a}
.gn-pin[aria-pressed=true]{background:#0d4a5b;color:#fff}
.gn-nb.dk{color:#fff}.gn-nb.dk .gn-pin{background:rgba(255,255,255,.2);color:#fff}.gn-nb.dk .gn-pin[aria-pressed=true]{background:#fff;color:#0d4a5b}
.gn-divider{height:1px;background:#dbe4e5;margin:18px 0 14px}
.gn-qa-title{font-size:15px;font-weight:600;margin-bottom:10px;color:#14242a}
.gn-qa{display:grid;gap:8px}
.gn-qa a,.gn-qa button{display:flex;align-items:center;gap:12px;padding:12px;border-radius:20px;background:#f2f6f6;text-align:left;font:500 16px "Be Vietnam Pro",system-ui,sans-serif;border:0;cursor:pointer;color:#14242a;text-decoration:none}
.gn-qa span{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;flex:none}
.gn-qa svg{width:22px;height:22px}
.gn-toast{position:fixed;left:50%;transform:translateX(-50%);bottom:110px;background:#0d4a5b;color:#fff;padding:10px 18px;border-radius:18px;font:14px "Be Vietnam Pro",system-ui,sans-serif;z-index:70;max-width:min(90vw,420px);text-align:center}
@media (prefers-reduced-motion:no-preference){.gn-sh{animation:gnup .22s ease-out}@keyframes gnup{from{transform:translateY(40px);opacity:.4}}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.append(st);

  const migrate = () => {
    try {
      const old = JSON.parse(localStorage.getItem('pins'));
      if (Array.isArray(old) && old.length === 2) {
        localStorage.setItem('pins', JSON.stringify(DEFAULT_PINS));
        return DEFAULT_PINS;
      }
      return old;
    } catch { return null; }
  };
  const get = () => { const v = migrate(); return Array.isArray(v) ? v : DEFAULT_PINS; };
  let pins = get();
  const nb = id => NOTEBOOKS.find(n => n.id === id);
  const path = location.pathname.replace(/\/+$/, '') || '/';
  const here = n => !n.href.includes('#') && n.href === path;

  const nav = document.createElement('nav');
  nav.id = 'gnav'; nav.setAttribute('aria-label', 'Menu chính');
  document.body.append(nav);

  const guest = () => path.startsWith('/du-lich') && !localStorage.getItem('stdl-auth');
  function render() {
    nav.hidden = guest();
    if (nav.hidden) return;
    const pinned = pins.map(nb).filter(Boolean);
    const left = pinned[0];
    const right1 = pinned[1];
    const right2 = pinned[2];
    const slot = n => n ? `<a href="${n.href}" aria-label="${n.name}"${here(n) ? ' aria-current="page"' : ''}>${ic(n.icon)}</a>` : '<span></span>';
    nav.innerHTML =
      `<a href="/" aria-label="Trang chủ"${path === '/' ? ' aria-current="page"' : ''}>${ic('home')}</a>` +
      slot(left) +
      `<button class="gn-center" data-gn="all" aria-label="Tất cả sổ">${ic('grid')}</button>` +
      slot(right1) +
      slot(right2);
  }

  const layer = document.createElement('div'); document.body.append(layer);
  const close = () => { layer.innerHTML = '' };
  function sheet(html) {
    layer.innerHTML = `<div class="gn-ov" data-gn="ov"><div class="gn-sh" role="dialog" aria-modal="true">${html}</div></div>`;
    layer.querySelector('.gn-sh button,.gn-sh a')?.focus();
  }
  const head = t => `<div class="gn-hd"><h2>${t}</h2><button class="gn-x" data-gn="x" aria-label="Đóng">${ic('x')}</button></div>`;
  function all() {
    const at = href => href === '/#thuchi' && window.TC ? '#thuchi' : href;
    const nbGrid = NOTEBOOKS.map(n => `<div class="gn-nb${n.dark ? ' dk' : ''}" style="background:${n.bg}"><a href="${n.href}">${ic(n.icon)}${n.name}</a><button class="gn-pin" data-pin="${n.id}" aria-pressed="${pins.includes(n.id)}">${pins.includes(n.id) ? 'Đã ghim' : 'Ghim'}</button></div>`).join('');
    const qaItems = QUICK.map(([i, l, bg, href]) => href ? `<a href="${at(href)}"><span style="background:${bg}">${ic(i)}</span>${l}</a>` : `<button data-soon="${l}"><span style="background:${bg}">${ic(i)}</span>${l}</button>`).join('');
    sheet(
      head('Tất cả sổ') +
      `<p class="gn-mute">Ghim tối đa ${MAX_PINS} sổ để hiện ở menu dưới (Trang chủ luôn hiện).</p>` +
      `<div class="gn-grid">${nbGrid}</div>` +
      `<div class="gn-divider"></div>` +
      `<div class="gn-qa-title">Thêm nhanh</div>` +
      `<div class="gn-qa">${qaItems}</div>`
    );
  }
  let tt;
  function toast(t) { clearTimeout(tt); document.querySelector('.gn-toast')?.remove(); const d = document.createElement('div'); d.className = 'gn-toast'; d.setAttribute('role', 'status'); d.textContent = t; document.body.append(d); tt = setTimeout(() => d.remove(), 2200) }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-gn],[data-pin],.gn-qa [data-soon],.gn-qa a,.gn-nb a');
    if (!el) return;
    const k = el.dataset.gn;
    if (k === 'ov') { if (e.target === el) close(); return }
    if (k === 'all') return all();
    if (k === 'x') return close();
    if (el.dataset.pin) {
      const id = el.dataset.pin;
      if (pins.includes(id)) {
        pins = pins.filter(x => x !== id);
      } else {
        if (pins.length >= MAX_PINS) {
          toast(`Chỉ ghim tối đa ${MAX_PINS} sổ. Bỏ ghim 1 sổ trước.`);
          return;
        }
        pins = [...pins, id];
      }
      localStorage.setItem('pins', JSON.stringify(pins)); render(); all(); return;
    }
    if (el.dataset.soon) { close(); toast(`${el.dataset.soon}: sắp có`); return }
    if (el.tagName === 'A') close();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && layer.innerHTML) close() });
  addEventListener('hashchange', render);
  addEventListener('storage', render);
  if (guest()) { const t = setInterval(() => { if (!guest()) { clearInterval(t); render() } }, 1500) }
  render();
  window.GN = { NOTEBOOKS, toast };
})();
