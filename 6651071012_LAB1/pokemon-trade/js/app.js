'use strict';
/* ---------- Hằng số ---------- */
const RARITIES = ['•', '••', '•••', '••••', '★', '★★'];
const TYPES = { pokemon: 'Pokémon', trainer: 'Supporter' };
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);

/* ---------- Lưu trữ ----------
   Hiện dùng localStorage (chỉ chạy trong 1 trình duyệt).
   Muốn nhiều người dùng thật: thay Store bằng Firebase/Supabase. */
const Store = {
  load() {
    try { return JSON.parse(localStorage.getItem('ptcg_db')) || { users: {}, offers: [] }; }
    catch { return { users: {}, offers: [] }; }
  },
  save(db) { try { localStorage.setItem('ptcg_db', JSON.stringify(db)); return true; } catch { return false; } }
};
let db = Store.load();
let meId = sessionStorage.getItem('ptcg_me'); // mỗi tab 1 tài khoản → dễ thử với 2 người
let wants = [];
let photos = [];
const MAX_PHOTOS = 3;
let view = 'market';
const commit = () => { Store.save(db); render(); };

/* ---------- Thẻ ---------- */
const slug = n => n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const cardImg = n => `img/${slug(n)}.png`; // ví dụ img/pikachu-ex.png
const rarIdx = r => RARITIES.indexOf(r) + 1;
function cardEl(c) {
  return `<div class="card">
    <div class="art"><span>${esc(c.name[0].toUpperCase())}</span><img src="${esc(cardImg(c.name))}" alt="" onerror="this.remove()"></div>
    <div class="meta"><b>${esc(c.name)}</b><span class="rar r${rarIdx(c.rarity)}">${c.rarity}</span><small>${TYPES[c.type]}</small></div>
  </div>`;
}
const user = id => db.users[id] || { ign: '(không rõ)', fid: '' };
const fmtFid = d => d.replace(/(\d{4})(?=\d)/g, '$1 ');
const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'vừa xong' : m < 60 ? m + ' phút trước' : m < 1440 ? Math.floor(m / 60) + ' giờ trước' : Math.floor(m / 1440) + ' ngày trước'; };
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); }

/* ---------- Đăng nhập ---------- */
$('#authForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const fid = String(f.get('fid')).replace(/\D/g, '');
  const ign = String(f.get('ign')).trim();
  if (fid.length !== 16) { $('#authErr').textContent = 'Friend ID phải gồm đúng 16 chữ số.'; return; }
  db = Store.load();
  db.users[fid] = { fid, ign };
  Store.save(db);
  meId = fid; sessionStorage.setItem('ptcg_me', fid);
  $('#authErr').textContent = ''; e.target.reset(); render();
});
$('#logout').onclick = () => { sessionStorage.removeItem('ptcg_me'); meId = null; render(); };

/* ---------- Điều hướng ---------- */
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  view = b.dataset.view; render();
});

/* ---------- Form tạo offer ---------- */
const rarOpts = RARITIES.map(r => `<option>${r}</option>`).join('');
$('#haveRar').innerHTML = rarOpts;
$('#fRar').insertAdjacentHTML('beforeend', rarOpts);
function renderWants() {
  $('#wantHint').textContent = `Thẻ mong muốn phải cùng cấp độ với thẻ bạn đưa (${$('#haveRar').value}).`;
  $('#wantList').innerHTML = wants.map((w, i) => `<span class="chip">${esc(w.name)} (${TYPES[w.type]}) <button type="button" data-rm="${i}" aria-label="Xoá">✕</button></span>`).join('');
}
$('#haveRar').onchange = renderWants;
$('#addWant').onclick = () => {
  const name = $('#wantName').value.trim(); if (!name) return;
  wants.push({ name, type: $('#wantType').value, rarity: $('#haveRar').value });
  $('#wantName').value = ''; renderWants();
};
$('#wantList').addEventListener('click', e => { const i = e.target.dataset.rm; if (i !== undefined) { wants.splice(+i, 1); renderWants(); } });
$('#offerForm').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target), rarity = f.get('haveRar');
  const pending = $('#wantName').value.trim();
  if (pending) wants.push({ name: pending, type: $('#wantType').value });
  db = Store.load();
  db.offers.unshift({
    id: uid(), owner: meId, created: Date.now(), status: 'open', accepted: null, responses: [],
    have: { name: String(f.get('haveName')).trim(), type: f.get('haveType'), rarity },
    want: wants.map(w => ({ name: w.name, type: w.type, rarity })),
    photos: photos.slice()
  });
  if (!Store.save(db)) { db.offers.shift(); toast('Bộ nhớ trình duyệt đã đầy. Hãy bớt ảnh hoặc xoá offer cũ.'); return; }
  wants = []; photos = []; e.target.reset(); $('#wantName').value = ''; renderPhotos();
  view = 'mine'; render(); toast('Đã đăng offer');
});

/* ---------- Ảnh minh họa ---------- */
function shrinkPhoto(file) {
  return new Promise((ok, fail) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, 720 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); fail(); };
    img.src = url;
  });
}
function renderPhotos() {
  $('#photoList').innerHTML = photos.map((p, i) => `<span class="pv"><img class="thumb" src="${p}" alt="Ảnh ${i + 1}"><button type="button" data-rmphoto="${i}" aria-label="Xoá ảnh">✕</button></span>`).join('');
}
$('#photoInput').addEventListener('change', async e => {
  const err = $('#photoErr'); err.textContent = '';
  const files = [...e.target.files].filter(f => f.type.startsWith('image/'));
  const room = MAX_PHOTOS - photos.length;
  if (files.length > room) err.textContent = `Chỉ thêm được tối đa ${MAX_PHOTOS} ảnh.`;
  for (const f of files.slice(0, room)) {
    try { photos.push(await shrinkPhoto(f)); } catch { err.textContent = 'Không đọc được một ảnh, hãy thử file khác.'; }
  }
  e.target.value = ''; renderPhotos();
});
$('#photoList').addEventListener('click', e => { const i = e.target.dataset.rmphoto; if (i !== undefined) { photos.splice(+i, 1); renderPhotos(); } });
// bấm ảnh để xem lớn
document.addEventListener('click', e => {
  if (!e.target.matches('.thumb') || e.target.closest('#photoList')) return;
  const d = $('#dlg'); d.onclick = null;
  d.innerHTML = `<img class="zoom" src="${e.target.src}" alt="Ảnh minh họa"><button class="ghost" id="closeZoom">Đóng</button>`;
  $('#closeZoom').onclick = () => d.close(); d.showModal();
});

/* ---------- Chợ ---------- */
['fQ', 'fType', 'fRar'].forEach(id => $('#' + id).addEventListener('input', renderMarket));
function offerCard(o, extra = '', body = '') {
  const wantHtml = o.want.length ? o.want.map(cardEl).join('') : '<div class="muted">Mở cho mọi đề xuất cùng cấp độ</div>';
  return `<article class="offer ${o.status !== 'open' ? 'done' : ''}">
    <div class="swap">
      <div><div class="side-title">Đang có</div><div class="cards">${cardEl(o.have)}</div></div>
      <div class="arrow" aria-hidden="true">⇄</div>
      <div><div class="side-title">Mong muốn</div><div class="cards">${wantHtml}</div></div>
    </div>
    ${o.photos && o.photos.length ? `<div class="thumbs">${o.photos.map((p, i) => `<img class="thumb" src="${p}" alt="Ảnh minh họa ${i + 1}">`).join('')}</div>` : ''}
    <div class="offer-foot"><span>${esc(user(o.owner).ign)} · ${ago(o.created)}</span>${extra}</div>${body}
  </article>`;
}
function renderMarket() {
  const q = $('#fQ').value.trim().toLowerCase(), t = $('#fType').value, r = $('#fRar').value;
  const list = db.offers.filter(o => o.status === 'open' &&
    (!t || o.have.type === t) && (!r || o.have.rarity === r) && (!q || o.have.name.toLowerCase().includes(q)));
  $('#offers').innerHTML = list.length ? list.map(o => {
    const act = o.owner === meId ? '<span class="badge">Offer của bạn</span>'
      : o.responses.some(x => x.user === meId) ? '<span class="badge ok">Đã phản hồi</span>'
      : `<button class="primary" data-respond="${o.id}">Phản hồi</button>`;
    return offerCard(o, act);
  }).join('') : '<p class="empty">Chưa có offer nào khớp bộ lọc. Hãy tạo offer đầu tiên.</p>';
}
$('#offers').addEventListener('click', e => { const id = e.target.dataset.respond; if (id) openRespond(id); });

/* ---------- Phản hồi ---------- */
function openRespond(id) {
  const o = db.offers.find(x => x.id === id), d = $('#dlg');
  const wantBtns = o.want.length ? `<p class="muted">Bạn có thẻ chủ offer mong muốn? Chọn để đồng ý ngay:</p>
    <div class="stack">${o.want.map((w, i) => `<div class="resp plain">${cardEl(w)}<button class="primary" data-accept="${i}">Tôi có thẻ này</button></div>`).join('')}</div>
    <p class="muted">Hoặc đề xuất thẻ khác:</p>` : '<p class="muted">Đề xuất thẻ của bạn:</p>';
  d.innerHTML = `<h2>Phản hồi offer</h2>${offerCard(o)}${wantBtns}
    <form id="respForm" class="stack">
      <label>Tên thẻ (cấp độ ${o.have.rarity}) <input name="name" required maxlength="40"></label>
      <label>Loại <select name="type"><option value="pokemon">Pokémon</option><option value="trainer">Supporter</option></select></label>
      <div class="row"><button type="button" class="ghost" id="closeDlg">Đóng</button><button class="primary">Gửi đề xuất</button></div>
    </form>`;
  const send = (card, wanted) => {
    db = Store.load();
    const off = db.offers.find(x => x.id === id);
    if (!off || off.status !== 'open') { toast('Offer này đã đóng'); d.close(); return render(); }
    off.responses.push({ id: uid(), user: meId, wanted, created: Date.now(), card: { name: card.name, type: card.type, rarity: off.have.rarity } });
    d.close(); commit(); toast('Đã gửi phản hồi');
  };
  d.onclick = e => { const i = e.target.dataset.accept; if (i !== undefined) send(o.want[+i], true); };
  $('#respForm').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target); send({ name: String(f.get('name')).trim(), type: f.get('type') }, false); };
  $('#closeDlg').onclick = () => d.close();
  d.showModal();
}

/* ---------- Giao dịch của tôi ---------- */
const friendBox = u => `<span class="friend">${esc(u.ign)} · ${fmtFid(u.fid)} <button class="ghost" data-copy="${u.fid}">Sao chép</button></span>`;
function renderMine() {
  const mine = db.offers.filter(o => o.owner === meId);
  const replies = db.offers.flatMap(o => o.responses.filter(r => r.user === meId).map(r => ({ o, r })));
  const offersHtml = mine.map(o => {
    let body = '';
    if (o.status === 'done') {
      const r = o.responses.find(x => x.id === o.accepted);
      body = `<div class="resp"><span>Bạn nhận:</span>${cardEl(r.card)}</div>
        <div class="resp"><span>Kết bạn trong game:</span>${friendBox(user(r.user))}</div>`;
    } else if (o.status === 'cancelled') {
      body = '<div class="muted">Offer đã huỷ.</div>';
    } else {
      body = (o.responses.length ? o.responses.map(r => `<div class="resp">
          <div><div class="side-title">${esc(user(r.user).ign)} · ${r.wanted ? 'có đúng thẻ bạn muốn' : 'đề xuất thẻ khác'}</div>${cardEl(r.card)}</div>
          <button class="primary" data-ok="${o.id}|${r.id}">Đồng ý trao đổi</button></div>`).join('')
        : '<div class="muted">Chưa có phản hồi.</div>') +
        `<div><button class="danger" data-cancel="${o.id}">Huỷ offer</button></div>`;
    }
    const badge = { open: '', done: '<span class="badge ok">Hoàn tất</span>', cancelled: '<span class="badge bad">Đã huỷ</span>' }[o.status];
    return offerCard(o, badge, body);
  }).join('') || '<p class="empty">Bạn chưa tạo offer nào.</p>';

  const repHtml = replies.map(({ o, r }) => {
    let st, extra = '';
    if (o.status === 'open') st = '<span class="badge">Đang chờ</span>';
    else if (o.status === 'cancelled') st = '<span class="badge bad">Offer đã huỷ</span>';
    else if (o.accepted === r.id) { st = '<span class="badge ok">Được đồng ý</span>'; extra = `<div class="resp"><span>Kết bạn với chủ offer:</span>${friendBox(user(o.owner))}</div>`; }
    else st = '<span class="badge bad">Không được chọn</span>';
    return offerCard(o, st, `<div class="resp"><span>Bạn đề xuất:</span>${cardEl(r.card)}</div>${extra}`);
  }).join('') || '<p class="empty">Bạn chưa phản hồi offer nào.</p>';

  $('#mine').innerHTML = `<h2 class="section-title">Offer của tôi</h2><div class="grid">${offersHtml}</div>
    <h2 class="section-title">Phản hồi của tôi</h2><div class="grid">${repHtml}</div>`;
}
$('#mine').addEventListener('click', e => {
  const t = e.target;
  if (t.dataset.ok) {
    const [oid, rid] = t.dataset.ok.split('|');
    db = Store.load(); const o = db.offers.find(x => x.id === oid);
    if (o && o.status === 'open') { o.status = 'done'; o.accepted = rid; commit(); toast('Đã đồng ý trao đổi'); }
  } else if (t.dataset.cancel) {
    db = Store.load(); const o = db.offers.find(x => x.id === t.dataset.cancel);
    if (o && o.status === 'open') { o.status = 'cancelled'; commit(); }
  } else if (t.dataset.copy) {
    navigator.clipboard?.writeText(t.dataset.copy).then(() => toast('Đã sao chép Friend ID'));
  }
});

/* ---------- Render tổng ---------- */
function render() {
  db = Store.load();
  const logged = meId && db.users[meId];
  $('#auth').hidden = !!logged; $('#app').hidden = !logged; $('#me').hidden = !logged;
  if (!logged) return;
  $('#meName').textContent = db.users[meId].ign;
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  ['market', 'create', 'mine'].forEach(v => $('#' + v).hidden = v !== view);
  renderMarket(); renderMine(); renderWants();
}
window.addEventListener('storage', e => { if (e.key === 'ptcg_db' && !$('#dlg').open) render(); });
render();
