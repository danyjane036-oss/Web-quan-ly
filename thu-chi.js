/* Thu chi: lưu các khoản, đồng bộ online và form thêm. Trang nào cần thì nạp file này sau /app-nav.js.
   Mỗi khoản là một dòng trong bảng thu_chi_items (Supabase), chỉ chủ tài khoản đọc và ghi được.
   Máy giữ một bản theo tài khoản: localStorage "thuchi:<uid>" = { since, items: {id: khoản}, dirty: [id chưa đẩy lên] }.
   Luôn đọc lại localStorage trước khi ghi, vì có thể đang mở nhiều thẻ. */
(function () {
  const SB_URL = 'https://viomxkocjtzcddwiwkkf.supabase.co', SB_KEY = 'sb_publishable_fjTVaoxdLsBXpM6NpdQrxQ_7-jqhLTg';
  const AUTH = 'stdl-auth', PRE = 'thuchi:';
  const CATS = {
    chi: ['Ăn uống', 'Di chuyển', 'Mua sắm', 'Hóa đơn', 'Giải trí', 'Sức khỏe', 'Giáo dục', 'Làm đẹp', 'Nhà cửa', 'Quà tặng', 'Con cái', 'Khác'],
    thu: ['Lương', 'Thưởng', 'Bán hàng', 'Hoàn tiền', 'Khác']
  };
  const PAYS = { mat: 'Tiền mặt', ck: 'Chuyển khoản' };
  const vnd = n => String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.');
  const pad = n => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` };

  /* ===== Bản lưu trong máy ===== */
  const read = k => { try { return JSON.parse(localStorage.getItem(k)) } catch { return null } };
  const me = () => read(AUTH)?.user?.id || '';
  const load = uid => read(PRE + uid) || { since: '', items: {}, dirty: [] };
  const save = (uid, s) => localStorage.setItem(PRE + uid, JSON.stringify(s));
  function change(uid, id, item) {
    const s = load(uid);
    if (item) s.items[id] = item; else delete s.items[id];
    if (!s.dirty.includes(id)) s.dirty.push(id);
    save(uid, s);
  }
  /* Đã đăng xuất thì xóa bản trong máy, trừ khi còn khoản chưa kịp lưu online */
  function tidy() {
    if (me()) return;
    Object.keys(localStorage).filter(k => k.startsWith(PRE) && !read(k)?.dirty?.length).forEach(k => localStorage.removeItem(k));
  }
  function month(ym = today().slice(0, 7)) {
    const uid = me();
    if (!uid) return null;
    const sum = { thu: 0, chi: 0 };
    Object.values(load(uid).items).forEach(x => { if (x.date.startsWith(ym)) sum[x.kind] += x.n });
    return { ...sum, left: sum.thu - sum.chi };
  }

  /* ===== Online ===== */
  let sb = null, connecting = null, syncing = null, again = false, timer = 0, failed = false;
  const must = ({ data, error }) => { if (error) throw error; return data };
  const later = (ms = 0) => { clearTimeout(timer); timer = setTimeout(sync, ms) };
  function connect() {
    return connecting = connecting || (async () => {
      if (!window.supabase) await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js';
        s.onload = ok; s.onerror = () => { s.remove(); no(new Error('cdn')) };
        document.head.append(s);
      });
      sb = supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: AUTH } });
      /* Không gọi Supabase ngay trong hàm này, thư viện sẽ bị khóa chờ nhau */
      sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') setTimeout(() => { note = null; tidy(); paint() }) });
    })().catch(e => { connecting = null; throw e });
  }
  function sync() {
    if (!me()) return;
    if (syncing) { again = true; return }
    syncing = run().then(() => { failed = false }, e => { console.warn('thu chi', e); failed = true; if (me()) later(30000) })
      .then(() => { syncing = null; paint(); if (again) { again = false; later(300) } });
  }
  async function run() {
    await connect();
    const { data } = await sb.auth.getSession();
    if (!data.session) { if (me()) throw new Error('offline'); return }
    const uid = data.session.user.id, since = load(uid).since, rows = [];
    for (;;) {
      let q = sb.from('thu_chi_items').select('id,data,deleted,updated_at').order('updated_at').order('id').range(rows.length, rows.length + 999);
      /* lùi 1 phút phòng dòng ghi trễ */
      if (since) q = q.gte('updated_at', new Date(Date.parse(since) - 6e4).toISOString());
      const part = must(await q); rows.push(...part);
      if (part.length < 1000) break;
    }
    let s = load(uid);
    rows.forEach(r => {
      if (r.updated_at > s.since) s.since = r.updated_at;
      if (s.dirty.includes(r.id)) return;
      if (r.deleted) delete s.items[r.id]; else s.items[r.id] = r.data;
    });
    save(uid, s);
    for (let ids; (ids = load(uid).dirty.slice(0, 200)).length;) {
      const sent = load(uid).items;
      must(await sb.from('thu_chi_items').upsert(ids.map(id => ({ user_id: uid, id, data: sent[id] || null, deleted: !sent[id] })), { onConflict: 'user_id,id' }));
      s = load(uid);
      s.dirty = s.dirty.filter(id => !ids.includes(id) || JSON.stringify(s.items[id]) !== JSON.stringify(sent[id]));
      save(uid, s);
    }
  }

  /* ===== Hiện số liệu lên trang: [data-tc-sum] là ô tổng kết, [data-tc-note] là dòng báo ===== */
  let note = null;
  function paint() {
    const m = month(), row = (l, v, c = '') => `<span class="tc-row"><span>${l}</span><b${c && ` style="color:${c}"`}>${v}</b></span>`;
    document.querySelectorAll('[data-tc-sum]').forEach(el => {
      el.innerHTML = m ? row('Thu', vnd(m.thu), '#1b7a47') + row('Chi', vnd(m.chi), '#c02f7c') + row('Còn', (m.left < 0 ? '-' : '') + vnd(m.left)) : '<small>Đăng nhập để xem</small>';
    });
    const wait = failed && me() && load(me()).dirty.length;
    document.querySelectorAll('[data-tc-note]').forEach(el => {
      el.innerHTML = (note ? `<p class="tc-ok">${note.text}${note.id ? ' <button type="button" data-tc="undo">Hoàn tác</button>' : ''}</p>` : '')
        + (wait ? '<p class="tc-wait">Có khoản chưa lưu online được, sẽ tự thử lại.</p>' : '');
    });
  }

  /* ===== Form (dùng khung sheet của app-nav.js) ===== */
  const st = document.createElement('style');
  st.textContent = `
.tc-row{display:flex;justify-content:space-between;gap:6px;font-size:13px;line-height:1.55}.tc-row span{color:#5d6f74}.tc-row b{font-size:13px!important;font-weight:600}
.tc-ok,.tc-wait{margin:10px 0 0;font-size:14px}.tc-ok{color:#0d4a5b;font-weight:600}.tc-wait{color:#5d6f74}
.tc-ok button{min-height:44px;padding:0 8px;font:inherit;border:0;background:none;cursor:pointer;color:#14242a;text-decoration:underline 2px #e0469b;text-underline-offset:5px}
.tc-f{--c:#0d4a5b;--t:#f2f6f6;display:flex;flex-direction:column;gap:14px;margin-top:14px}
.tc-f[data-k=chi]{--c:#c02f7c;--t:#fae3f2}.tc-f[data-k=thu]{--c:#1b7a47;--t:#dcf1e0}
.tc-f fieldset{border:0;margin:0;padding:0;min-width:0}.tc-f legend,.tc-f label.l{display:block;padding:0;margin:0 0 6px;font-size:13px;color:#5d6f74}
.tc-two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.tc-cats{display:flex;flex-wrap:wrap;gap:6px}
.tc-f .o{position:relative}.tc-f .o input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.tc-f .o span{display:grid;place-items:center;min-height:44px;padding:0 14px;border-radius:99px;background:#f2f6f6;font-size:14px;font-weight:500}.tc-two .o span{font-size:15px;font-weight:600}
.tc-cats .o:nth-child(4n+1) span{background:#f3cbe7}.tc-cats .o:nth-child(4n+2) span{background:#d9d5f6}.tc-cats .o:nth-child(4n+3) span{background:#cfe5ec}.tc-cats .o:nth-child(4n) span{background:#edf3a6}
.tc-f .o input:checked+span{background:var(--c)!important;color:#fff}.tc-f .o input:focus-visible+span{outline:2px solid #e0469b;outline-offset:2px}
.tc-f .in{display:block;width:100%;min-width:0;box-sizing:border-box;min-height:48px;border:0;border-radius:16px;background:#f2f6f6;padding:12px 14px;font:16px/24px "Be Vietnam Pro",system-ui,sans-serif;color:#14242a;-webkit-appearance:none;appearance:none}
.tc-day{position:relative;display:block}.tc-day input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.tc-day input:focus-visible+.in{outline:2px solid #e0469b;outline-offset:2px}
.tc-f .tc-day .in{display:flex;align-items:center;gap:8px;white-space:nowrap}.tc-day svg{width:20px;height:20px;margin-left:auto;flex:none;color:var(--c)}
.tc-n{display:flex;align-items:baseline;gap:6px;background:var(--t);color:var(--c);border-radius:20px;padding:6px 16px}.tc-n:focus-within{outline:2px solid #e0469b;outline-offset:2px}
.tc-n input{flex:1;min-width:0;border:0;margin:0;padding:0;-webkit-appearance:none;appearance:none;background:none;outline:none!important;font:700 30px/1.5 "Be Vietnam Pro",system-ui,sans-serif;color:inherit}.tc-n input::placeholder{color:#5d6f74}
.tc-err{margin:4px 0 0;font-size:14px;font-weight:600;color:#b3246f}.tc-err:empty{display:none}
.tc-go{min-height:52px;border:0;border-radius:99px;background:var(--c);color:#fff;font:600 16px "Be Vietnam Pro",system-ui,sans-serif;cursor:pointer}.tc-go:disabled{opacity:.6}`;
  document.head.append(st);
  const layer = document.createElement('div'); document.body.append(layer);
  const $ = q => layer.querySelector(q);
  let from = null;
  function close() { if (!layer.innerHTML) return; layer.innerHTML = ''; document.body.style.overflow = ''; from?.focus?.() }
  function sheet(title, body) {
    layer.innerHTML = `<div class="gn-ov" data-tc="ov"><div class="gn-sh" role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1" style="outline:none">
      <div class="gn-hd"><h2>${title}</h2><button type="button" class="gn-x" data-tc="x" aria-label="Đóng"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>${body}</div></div>`;
    document.body.style.overflow = 'hidden';
    $('.gn-sh').focus();
  }
  const opts = (name, list, on) => list.map(([v, l]) => `<label class="o"><input type="radio" name="${name}" value="${v}"${v === on ? ' checked' : ''}><span>${l}</span></label>`).join('');
  /* Chữ ngày tự hiện, ô chọn ngày thật nằm trong suốt ở trên vì mỗi máy vẽ một kiểu */
  const dayText = v => { const [y, m, d] = v.split('-'); return v === today() ? 'Hôm nay' : `${d}/${m}/${y}` };
  const same = l => l.map(x => [x, x]);
  function open(kind = 'chi') {
    if (!layer.innerHTML) from = document.activeElement;
    if (!me()) return login(kind);
    sheet('Thêm giao dịch', `<form class="tc-f" data-tc-form="add" data-k="${kind}" novalidate>
      <fieldset aria-label="Loại"><div class="tc-two">${opts('kind', [['chi', 'Chi'], ['thu', 'Thu']], kind)}</div></fieldset>
      <div><label class="l" for="tcN">Số tiền</label><div class="tc-n"><input id="tcN" name="n" inputmode="numeric" autocomplete="off" placeholder="0" aria-describedby="tcErr"><b>đ</b></div><p class="tc-err" id="tcErr" role="alert"></p></div>
      <fieldset><legend>Danh mục</legend><div class="tc-cats">${opts('cat', same(CATS[kind]), CATS[kind][0])}</div></fieldset>
      <fieldset><legend id="tcPay">${kind === 'chi' ? 'Trả bằng' : 'Nhận bằng'}</legend><div class="tc-two">${opts('pay', Object.entries(PAYS), 'mat')}</div></fieldset>
      <div class="tc-two"><div><label class="l" for="tcD">Ngày</label><div class="tc-day"><input id="tcD" name="date" type="date" value="${today()}"><span class="in"><b id="tcDay" style="font-weight:400">${dayText(today())}</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/></svg></span></div></div>
      <div><label class="l" for="tcG">Ghi chú</label><input class="in" id="tcG" name="note" maxlength="120" autocomplete="off" placeholder="Ví dụ: trà sữa"></div></div>
      <button class="tc-go">Lưu</button></form>`);
  }
  function login(kind) {
    sheet('Đăng nhập', `<form class="tc-f" data-tc-form="login" data-kind="${kind}"><p class="gn-mute" style="margin:0">Thu chi là sổ riêng tư. Dùng email và mật khẩu của sổ tay du lịch.</p>
      <div><label class="l" for="tcE">Email</label><input class="in" id="tcE" name="email" type="email" autocomplete="username" required></div>
      <div><label class="l" for="tcP">Mật khẩu</label><input class="in" id="tcP" name="password" type="password" autocomplete="current-password" required></div>
      <p class="tc-err" id="tcErr" role="alert"></p><button class="tc-go">Đăng nhập</button></form>`);
  }
  async function doLogin(f) {
    const b = f.querySelector('.tc-go'), fail = t => { f.querySelector('.tc-err').textContent = t; b.disabled = false; b.textContent = 'Đăng nhập' };
    b.disabled = true; b.textContent = 'Đang đăng nhập…'; f.querySelector('.tc-err').textContent = '';
    try {
      await connect();
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      if (error) return fail(error.status === 400 ? 'Email hoặc mật khẩu chưa đúng.' : 'Chưa đăng nhập được. Bạn kiểm tra mạng rồi thử lại.');
      const owner = await sb.rpc('stdl_is_owner');
      if (owner.error || !owner.data) { await sb.auth.signOut({ scope: 'local' }); return fail(owner.error ? 'Chưa đăng nhập được. Bạn thử lại nhé.' : 'Tài khoản này không có quyền mở sổ.') }
      paint(); sync();
      if (f.isConnected) open(f.dataset.kind);
    } catch { fail('Chưa đăng nhập được. Bạn kiểm tra mạng rồi thử lại.') }
  }
  function add(f) {
    const err = $('#tcErr'), n = Number(f.n.value.replace(/\D/g, '')), uid = me();
    if (!n) { err.textContent = 'Nhập số tiền trước khi lưu nhé.'; f.n.focus(); return }
    if (!uid) { err.textContent = 'Phiên đăng nhập đã hết. Bạn đóng form rồi đăng nhập lại nhé.'; return }
    const x = { kind: f.kind.value, n, cat: f.cat.value, pay: f.pay.value, date: f.date.value || today(), note: f.note.value.trim() };
    const id = Date.now();
    try { change(uid, id, x) } catch { err.textContent = 'Máy đã hết chỗ lưu nên chưa ghi được khoản này.'; return }
    const [y, m] = x.date.split('-');
    note = { id, uid, text: `Đã lưu khoản ${x.kind} ${vnd(n)} đ${x.date.slice(0, 7) === today().slice(0, 7) ? '' : ` vào tháng ${+m}/${y}`}.` };
    close(); paint(); sync();
  }

  document.addEventListener('submit', e => {
    const k = e.target.dataset?.tcForm;
    if (!k) return;
    e.preventDefault();
    if (k === 'add') add(e.target); else doLogin(e.target);
  });
  layer.addEventListener('change', e => {
    if (e.target.name === 'date') { if (!e.target.value) e.target.value = today(); $('#tcDay').textContent = dayText(e.target.value) }
    if (e.target.name !== 'kind') return;
    const k = e.target.value;
    $('.tc-f').dataset.k = k;
    $('.tc-cats').innerHTML = opts('cat', same(CATS[k]), CATS[k][0]);
    $('#tcPay').textContent = k === 'chi' ? 'Trả bằng' : 'Nhận bằng';
  });
  layer.addEventListener('input', e => {
    const i = e.target;
    if (i.name !== 'n') return;
    const right = i.value.slice(i.selectionEnd).replace(/\D/g, '').length;
    const v = i.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12);
    i.value = v ? vnd(v) : '';
    let p = i.value.length;
    for (let left = right; left > 0 && p > 0;) if (/\d/.test(i.value[--p])) left--;
    i.setSelectionRange(p, p);
    $('#tcErr').textContent = '';
  });
  layer.addEventListener('click', e => { if (e.target.id === 'tcD') try { e.target.showPicker() } catch { } });
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-tc]');
    if (!el) return;
    const k = el.dataset.tc;
    if (k === 'ov') { if (e.target === el) close() }
    else if (k === 'x') close();
    else if (k === 'chi' || k === 'thu') open(k);
    else if (k === 'undo' && note?.id) {
      if (me() === note.uid) { change(note.uid, note.id, null); note = { text: 'Đã bỏ khoản vừa ghi.' }; paint(); sync() }
    }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close() });
  /* Nút Thêm nhanh ở menu dưới dẫn tới /#thuchi */
  const byHash = () => { if (location.hash === '#thuchi') { history.replaceState(null, '', location.pathname); open('chi') } };
  addEventListener('hashchange', byHash);
  addEventListener('storage', e => { if (!e.key || e.key === AUTH || e.key.startsWith(PRE)) paint() });
  addEventListener('online', () => later(300));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { paint(); later(300) } });

  window.TC = { month, open, paint };
  tidy(); paint(); byHash(); sync();
})();
