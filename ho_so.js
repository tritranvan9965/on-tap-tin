/* Hồ sơ học sinh (cấp, XP, thành thạo theo chủ đề, câu hay sai, thành tựu, nhân vật + thú cưng) và Bảng vàng. Dữ liệu do máy chủ tính. */
let HOSO = null;
const heroOf = h => HEROES[h?.nhan_vat?.hero] ? h.nhan_vat.hero : 'kai';
const avatar = (id, pose) => `<span class="g-svg">${heroSVG(id, pose)}</span>`;
const petBox = (id, pose) => id && PETS[id] ? `<span class="g-svg g-pet" data-pet="${id}">${petSVG(id, pose)}</span>` : '';
const nhomMuc = p => p >= 80 ? ['Vững', 'ok'] : p >= 50 ? ['Khá', 'warn'] : ['Cần ôn thêm', 'no'];

VIEW.hs = async function veHoSo() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Hồ sơ</span><h1>Hồ sơ của em</h1></div><p class="muted">Đang tải…</p>';
  try { HOSO = await goi('ho-so'); } catch (e) { if (e.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; return; }
  const h = HOSO, s = h.so_lieu, lv = h.tien_cap, got = new Map(h.thanh_tuu.map(t => [t.ma, t.luc])), hero = heroOf(h), pet = h.nhan_vat.pet;
  const bests = Object.values(h.ky_luc).reduce((a, k) => Math.max(a, k.diem), 0);
  $('#view').innerHTML = `
  <section class="ps-show"><div class="ps-show-in">
    <div class="ps-show-top"><span class="ps-kick">Hồ sơ của em</span>
      <div class="ps-top-btns"><button class="btn ps-change" type="button" id="doiNv">🎭 Đổi nhân vật</button></div></div>
    <div class="ps-arena">
      <div class="ps-col ps-left">${cupBox(3, bests ? so(bests) : '0', 'Kỷ lục Đấu trí')}${badgeBox('🔥', s.chuoi_ngay, 'Ngày liên tiếp')}</div>
      <div class="ps-star"><i class="ps-spot" aria-hidden="true"></i>
        <div class="ps-pose" id="psPose"><span class="ps-bub" id="psBub" aria-live="polite"></span>
          <span class="ps-hero-w"><span class="g-svg ps-hero">${heroSVG(hero, 'happy')}</span></span>
          ${pet && PETS[pet] ? `<span class="ps-pet-w" role="button" tabindex="0" aria-label="Bấm vào thú cưng để xem động tác đặc biệt"><span class="ps-bub ps-bub-pet" id="psBubPet"></span><span class="g-svg ps-pet" data-pet="${pet}">${petSVG(pet, 'happy')}</span></span>` : ''}
          <i class="ps-spark s1" aria-hidden="true">✦</i><i class="ps-spark s2" aria-hidden="true">✦</i><i class="ps-spark s3" aria-hidden="true">★</i></div>
        <i class="ps-podium" aria-hidden="true"></i></div>
      <div class="ps-col ps-right">${badgeBox('🏅', got.size, 'Thành tựu', 'huy')}${badgeBox('✅', s.qok, 'Câu đúng')}</div>
    </div>
    <div class="ps-name"><span class="ps-lv">Cấp ${lv.lv}${lv.lv >= TT.LV_MAX ? ' · tối đa' : ''}</span><h1>${esc(ME.ten)}</h1>
      <p>${esc(TEN_KHOI[ME.khoi])} · ${esc(ME.lop)} · ${esc(HEROES[hero])}${pet && PETS[pet] ? ' & ' + esc(PETS[pet]) : ''}</p>
      <div class="ps-xp"><div class="xp-bar" role="progressbar" aria-label="XP lên cấp sau" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${lv.pct}"><i style="width:${lv.pct}%"></i></div>
        <small>${so(lv.xp)} XP · ${lv.lv >= TT.LV_MAX ? 'cấp tối đa' : `còn ${so(lv.need - lv.into)} XP lên cấp ${lv.lv + 1}`}</small></div>
      <div class="ps-act"><button class="btn btn-ghost" type="button" data-nhay="#hsSo">Số liệu ↓</button><button class="btn btn-ghost" type="button" data-nhay="#hsTt">Thành tựu ${got.size}/${TT.DS.length} ↓</button></div></div>
  </div></section>
  <div class="so-lieu" id="hsSo">
    <div class="card"><span class="muted">Câu đã làm đúng</span><b class="num">${s.qok}</b></div>
    <div class="card"><span class="muted">Lượt làm bài</span><b class="num">${s.baiNop}</b></div>
    <div class="card"><span class="muted">Chuỗi đúng dài nhất</span><b class="num">${s.maxRun}</b></div>
    <div class="card"><span class="muted">Kỷ lục Đấu trí</span><b class="num">${so(bests)}</b></div>
  </div>
  <h2>Mức thành thạo theo chủ đề</h2>
  ${h.thanh_thao.length ? `<div class="card stack" style="width:100%">${h.thanh_thao.sort((a, b) => a.pct - b.pct).map(t => { const [nhan, m] = nhomMuc(t.pct);
    return `<div class="tt-row"><div class="row" style="justify-content:space-between"><span><b>${esc(KHO.tenChuDe(t.bo, t.g))}</b> <span class="muted">· đã làm ${t.da}/${t.tong} câu</span></span><span class="pill ${m}">${nhan} · ${t.pct}%</span></div><div class="bar bar-${m}"><i style="width:${t.pct}%"></i></div></div>`; }).join('')}</div>`
    : '<p class="muted">Em làm bài rồi, mức thành thạo từng chủ đề sẽ hiện ở đây.</p>'}
  <h2>Câu em hay sai</h2>
  ${h.hay_sai.length ? `<div class="stack" style="width:100%">${h.hay_sai.map(x => { const q = KHO.cau(x.bo, x.id); return q ? `<div class="card hay-sai"><div class="row"><span class="kick">${esc(q.label || '')}</span><span class="pill no">sai ${x.sai}/${x.lan} lần</span></div><p class="hoi">${esc(q.q)}</p></div>` : ''; }).join('')}</div>` : '<p class="muted">Chưa có câu nào em làm sai. Giỏi lắm!</p>'}
  <h2 id="hsTt">Thành tựu</h2>
  ${TT.NHOM.map(([k, ten]) => `<h3>${ten}</h3><div class="ach-grid">${TT.DS.filter(d => d.nhom === k).map(d => { const c = got.has(d.id), an = d.an && !c;
    return `<div class="ach ${c ? 'got' : ''}" title="${esc(an ? 'Thành tựu bí mật' : d.mo)}"><span class="ach-i">${an ? '❔' : d.icon}</span><b>${an ? 'Bí mật' : esc(d.ten)}</b><span class="muted">${an ? '???' : esc(d.mo)}</span><span class="pill ${c ? 'ok' : ''}">${c ? 'Đã nhận · ' + gio(got.get(d.id)) : '+' + d.xp + ' XP'}</span></div>`; }).join('')}</div>`).join('')}
  ${h.gan_day.length ? `<h2>Gần đây</h2><div class="table-wrap" style="width:100%"><table class="table"><thead><tr><th>Bài</th><th>Điểm</th><th>Nộp lúc</th></tr></thead><tbody>${h.gan_day.map(g => `<tr><td>${esc(g.bai)}</td><td class="num"><b>${so(g.diem)}</b></td><td class="num">${gio(g.luc)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="row"><button class="btn btn-ghost btn-sm" id="doiMk">Đổi mật khẩu</button></div>`;
  $('#doiMk').onclick = () => { view = 'tk'; ve(); scrollTo(0, 0); };
  document.querySelectorAll('[data-nhay]').forEach(b => b.onclick = () => document.querySelector(b.dataset.nhay)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  $('#doiNv').onclick = () => hopDoiNv(lv.lv);
  psBatDau(h);
};

/* Hồ sơ kiểu GenAI: cúp / huy hiệu hai bên, nhân vật tạo dáng + nói, thú cưng bấm vào để diễn */
const CUP_C = { 3: ['#F2B705', '#FFE27A', '#B07D00'], 2: ['#A9B4C2', '#EEF2F7', '#6F7C8C'], 1: ['#C9803F', '#F0BC87', '#8A5222'] };
function cupSVG(t, on) {
  const [a, b, d] = on ? CUP_C[t] : ['#7C8698', '#A3ACBB', '#5E6778'];
  return `<svg viewBox="0 0 64 72" aria-hidden="true"><path d="M14 8h36v10c0 13-8 22-18 22S14 31 14 18z" fill="${a}"/><path d="M14 12H6c0 11 6 16 12 16M50 12h8c0 11-6 16-12 16" fill="none" stroke="${a}" stroke-width="4" stroke-linecap="round"/><path d="M20 12h8c0 10 0 18 4 24c-8-2-12-12-12-24z" fill="${b}" opacity=".75"/><rect x="28" y="40" width="8" height="10" fill="${d}"/><rect x="19" y="50" width="26" height="7" rx="2" fill="${a}"/><rect x="15" y="57" width="34" height="9" rx="2" fill="${d}"/>${on ? `<text x="32" y="28" text-anchor="middle" font-size="13" font-weight="900" fill="${d}">1</text>` : ''}</svg>`;
}
const cupBox = (t, n, nhan) => `<div class="ps-cup on t${t}"><span class="ps-cup-i">${cupSVG(t, true)}</span><b>${n}</b><small>${nhan}</small></div>`;
const badgeBox = (ico, n, nhan, cls) => `<div class="ps-cup on ${cls || ''}"><span class="ps-cup-i ps-ico">${ico}</span><b>${n}</b><small>${nhan}</small></div>`;
let psTimer = 0;
function psBatDau(h) {
  clearInterval(psTimer);
  const ten = (ME.ten || '').trim().split(/\s+/).pop(), lv = h.tien_cap, s = h.so_lieu;
  const loi = ['Hehe 😆', 'Nhìn tui ngầu chưa 😎', 'Học vui ghê! ✨', 'Cố lên, sắp lên cấp rồi! ⭐', `Tui có ${h.thanh_tuu.length} thành tựu rồi đó!`,
    `${s.qok} câu đúng rồi nè! 💯`, lv.lv >= TT.LV_MAX ? 'Cấp tối đa luôn! 👑' : `Còn ${so(lv.need - lv.into)} XP là lên cấp ${lv.lv + 1}!`, `${ten} ơi, luyện thêm một bài nha? 📚`];
  const loiPet = ['🎉', '💖', 'Yay!', '♪ ♫', '👏👏'], dong = ['laugh', 'jump', 'shake', 'wave', 'laugh'];
  const noi = (id, t) => { const b = document.getElementById(id); if (!b) return; b.textContent = t; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); };
  const pbox = () => document.querySelector('.ps-pet');
  const dienPet = () => { const b = pbox(); if (b) petSpecial(b, b.dataset.pet, () => petSVG(b.dataset.pet, 'happy'), t => noi('psBubPet', t)); };
  const pw = document.querySelector('.ps-pet-w'); if (pw) { pw.onclick = dienPet; pw.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); dienPet(); } }; }
  let k = 0, last = '', spAt = Date.now() + 8000 + Math.random() * 4000;
  const buoc = () => {
    const p = document.getElementById('psPose'); if (!p || !document.body.contains(p)) return clearInterval(psTimer);
    const mv = dong[k++ % dong.length]; p.classList.remove('laugh', 'jump', 'shake', 'wave'); void p.offsetWidth; p.classList.add(mv);
    let t; do { t = loi[Math.random() * loi.length | 0]; } while (t === last && loi.length > 1); last = t; noi('psBub', mv === 'laugh' ? 'Hahaha 😆' : t);
    const b = pbox();
    if (Date.now() > spAt && b && !b.dataset.sp) { spAt = Date.now() + 8000 + Math.random() * 4000; dienPet(); }
    else if (k % 2 === 0 && !(b && b.dataset.sp)) noi('psBubPet', loiPet[Math.random() * loiPet.length | 0]);
  };
  setTimeout(buoc, 600); psTimer = setInterval(buoc, 2800);
}

/* Hộp thoại "Đổi nhân vật": chọn nhân vật + thú cưng, mở khóa theo cấp */
function hopDoiNv(cap) {
  document.querySelector('.cd-ov')?.remove();
  const hero = heroOf(HOSO), pet = HOSO.nhan_vat.pet, o = (loai, id, ten, on, ok, svg, khoa) => `<button type="button" class="g-heroopt ${on ? 'on' : ''} ${ok ? '' : 'lock'}" ${ok ? '' : 'disabled'} data-${loai}="${id}" aria-pressed="${on}"><span class="g-svg">${svg}</span><b>${ok ? ten : '🔒 Cấp ' + khoa}</b></button>`;
  const ov = document.createElement('div'); ov.className = 'cd-ov';
  ov.innerHTML = `<div class="cd-box" role="dialog" aria-modal="true" aria-labelledby="cdT"><div class="cd-top"><h3 id="cdT">Đổi nhân vật</h3><button type="button" class="btn btn-primary btn-sm" id="cdXong">Xong</button></div>
    <p class="muted">Em đang ở cấp ${cap}. Lên cấp để mở khóa thêm nhân vật và thú cưng.</p>
    <h4>Nhân vật</h4><div class="g-heroes">${Object.entries(HEROES).map(([id, ten]) => o('hero', id, ten, id === hero, HERO_UNLOCK[id] <= cap, heroSVG(id, id === hero ? 'happy' : 'idle'), HERO_UNLOCK[id])).join('')}</div>
    <h4>Thú cưng</h4><div class="g-heroes"><button type="button" class="g-heroopt ${!pet ? 'on' : ''}" data-pet="" aria-pressed="${!pet}"><span class="g-svg" style="display:flex;align-items:center;justify-content:center;font-size:2rem">🚫</span><b>Không có pet</b></button>
    ${Object.entries(PETS).map(([id, ten]) => o('pet', id, ten, id === pet, PET_UNLOCK[id] <= cap, petSVG(id, id === pet ? 'happy' : 'idle'), PET_UNLOCK[id])).join('')}</div></div>`;
  document.body.appendChild(ov);
  const dong = () => { ov.remove(); document.removeEventListener('keydown', esc2); }, esc2 = e => { if (e.key === 'Escape') dong(); };
  document.addEventListener('keydown', esc2); ov.onclick = e => { if (e.target === ov) dong(); }; ov.querySelector('#cdXong').onclick = dong;
  ov.querySelectorAll('[data-hero],[data-pet]').forEach(b => b.onclick = async () => {
    try { await goi('ho-so/nhan-vat', b.dataset.hero !== undefined ? { hero: b.dataset.hero } : { pet: b.dataset.pet }); dong(); await VIEW.hs(); hopDoiNv(cap); } catch (e) { toast(e.message); }
  });
}

/* ---------- Bảng vàng ---------- */
VIEW.bv = async function veBangVang() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Cả trường</span><h1>Bảng vàng</h1></div><p class="muted">Đang tải…</p>';
  let b; try { b = await goiNho('bang-vang'); } catch (e) { if (e.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; return; }
  const bang = (ten, icon, ds, don, truoc) => `<div class="card stack bv"><h3>${icon} ${ten}</h3>${ds.length ? `<ol class="bv-ds">${ds.map((r, i) => `<li><span class="bv-h">${i + 1}</span><span class="bv-t">${esc(r.ten || r.lop)}${r.ten ? ` <span class="muted">· ${esc(r.lop)}</span>` : ''}${r.ghi ? ` <span class="muted">· ${esc(r.ghi)}</span>` : ''}</span><b class="num">${truoc || ''}${so(r.gia_tri)}${don || ''}</b></li>`).join('')}</ol>` : '<p class="muted">Chưa có ai. Em có thể là người đầu tiên!</p>'}</div>`;
  $('#view').innerHTML = `<div class="stack"><span class="kick">Cả trường</span><h1>Bảng vàng</h1><p class="lede">Những bạn nổi bật nhất. Chỉ hiện thành tích${b.hien_ten === 'an' ? ', không hiện tên' : ', tên viết gọn'}.</p></div>
  <div class="grid bv-grid" style="width:100%">${bang('Điểm trung bình cao nhất', '🏆', b.diem)}${bang('Cấp độ cao nhất', '⭐', b.cap || [], '', 'Cấp ')}${bang('Số câu đã làm nhiều nhất', '✍️', b.cau || [], ' câu')}${bang('Chuỗi ngày học dài nhất', '🔥', b.chuoi, ' ngày')}${bang('Nhiều huy hiệu nhất', '🎖️', b.huy_hieu)}${bang('Lớp tích cực nhất', '🏫', b.lop, ' lượt/bạn')}</div>`;
};
