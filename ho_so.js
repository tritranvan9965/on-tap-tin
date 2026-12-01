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
  <div class="card card-dark pf-top">
    <div class="pf-chars">${avatar(hero, 'happy')}${petBox(pet, 'happy')}</div>
    <div class="stack pf-info"><span class="kick">${esc(TEN_KHOI[ME.khoi])} · ${esc(ME.lop)}</span><h1 class="pf-ten">${esc(ME.ten)}</h1>
      <div class="pf-lv"><b>Cấp ${lv.lv}</b><span class="num">${so(lv.xp)} XP${lv.lv >= TT.LV_MAX ? ' · cấp tối đa' : ` · còn ${so(lv.need - lv.into)} XP lên cấp ${lv.lv + 1}`}</span></div>
      <div class="bar" role="progressbar" aria-valuenow="${lv.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${lv.pct}%"></i></div>
      <div class="row"><span class="pill warn">🔥 ${s.chuoi_ngay} ngày liên tiếp</span><span class="pill">${got.size}/${TT.DS.length} huy hiệu</span></div></div>
  </div>
  <div class="so-lieu">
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
  <h2>Thành tựu</h2>
  ${TT.NHOM.map(([k, ten]) => `<h3>${ten}</h3><div class="ach-grid">${TT.DS.filter(d => d.nhom === k).map(d => { const c = got.has(d.id), an = d.an && !c;
    return `<div class="ach ${c ? 'got' : ''}" title="${esc(an ? 'Thành tựu bí mật' : d.mo)}"><span class="ach-i">${an ? '❔' : d.icon}</span><b>${an ? 'Bí mật' : esc(d.ten)}</b><span class="muted">${an ? '???' : esc(d.mo)}</span><span class="pill ${c ? 'ok' : ''}">${c ? 'Đã nhận · ' + gio(got.get(d.id)) : '+' + d.xp + ' XP'}</span></div>`; }).join('')}</div>`).join('')}
  <h2>Nhân vật và thú cưng</h2>
  <div class="card stack" style="width:100%"><p class="muted">Cấp càng cao, mở khóa càng nhiều. Bấm vào thú cưng ở đầu trang để xem nó làm động tác riêng.</p>
    <div class="ch-grid" id="chonNv">
      ${Object.entries(HEROES).map(([id, ten]) => { const ok = HERO_UNLOCK[id] <= lv.lv; return `<button type="button" class="ch-opt ${id === hero ? 'on' : ''} ${ok ? '' : 'lock'}" ${ok ? '' : 'disabled'} data-hero="${id}" aria-pressed="${id === hero}">${avatar(id, id === hero ? 'happy' : 'idle')}<b>${ok ? ten : '🔒 Cấp ' + HERO_UNLOCK[id]}</b></button>`; }).join('')}
    </div>
    <div class="ch-grid" id="chonPet">
      <button type="button" class="ch-opt ${!pet ? 'on' : ''}" data-pet="" aria-pressed="${!pet}"><span class="g-svg ch-none">🚫</span><b>Không có pet</b></button>
      ${Object.entries(PETS).map(([id, ten]) => { const ok = PET_UNLOCK[id] <= lv.lv; return `<button type="button" class="ch-opt ${id === pet ? 'on' : ''} ${ok ? '' : 'lock'}" ${ok ? '' : 'disabled'} data-pet="${id}" aria-pressed="${id === pet}"><span class="g-svg">${petSVG(id, id === pet ? 'happy' : 'idle')}</span><b>${ok ? ten : '🔒 Cấp ' + PET_UNLOCK[id]}</b></button>`; }).join('')}
    </div></div>
  ${h.gan_day.length ? `<h2>Gần đây</h2><div class="table-wrap" style="width:100%"><table class="table"><thead><tr><th>Bài</th><th>Điểm</th><th>Nộp lúc</th></tr></thead><tbody>${h.gan_day.map(g => `<tr><td>${esc(g.bai)}</td><td class="num"><b>${so(g.diem)}</b></td><td class="num">${gio(g.luc)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="row"><button class="btn btn-ghost btn-sm" id="doiMk">Đổi mật khẩu</button></div>`;
  $('#doiMk').onclick = () => { view = 'tk'; ve(); scrollTo(0, 0); };
  document.querySelectorAll('[data-hero]').forEach(b => b.onclick = async () => { try { await goi('ho-so/nhan-vat', { hero: b.dataset.hero }); VIEW.hs(); } catch (e) { toast(e.message); } });
  document.querySelectorAll('#chonPet [data-pet]').forEach(b => b.onclick = async () => { try { await goi('ho-so/nhan-vat', { pet: b.dataset.pet }); VIEW.hs(); } catch (e) { toast(e.message); } });
  const box = document.querySelector('.pf-chars .g-pet');
  if (box) box.onclick = () => petSpecial(box, box.dataset.pet, () => petSVG(box.dataset.pet, 'happy'), null);
};

/* ---------- Bảng vàng ---------- */
VIEW.bv = async function veBangVang() {
  $('#view').innerHTML = '<div class="stack"><span class="kick">Cả trường</span><h1>Bảng vàng</h1></div><p class="muted">Đang tải…</p>';
  let b; try { b = await goi('bang-vang'); } catch (e) { if (e.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; return; }
  const bang = (ten, icon, ds, don) => `<div class="card stack bv"><h3>${icon} ${ten}</h3>${ds.length ? `<ol class="bv-ds">${ds.map((r, i) => `<li><span class="bv-h">${i + 1}</span><span class="bv-t">${esc(r.ten || r.lop)}${r.ten ? ` <span class="muted">· ${esc(r.lop)}</span>` : ''}${r.ghi ? ` <span class="muted">· ${esc(r.ghi)}</span>` : ''}</span><b class="num">${so(r.gia_tri)}${don || ''}</b></li>`).join('')}</ol>` : '<p class="muted">Chưa có ai. Em có thể là người đầu tiên!</p>'}</div>`;
  $('#view').innerHTML = `<div class="stack"><span class="kick">Cả trường</span><h1>Bảng vàng</h1><p class="lede">Những bạn nổi bật nhất. Chỉ hiện thành tích${b.hien_ten === 'an' ? ', không hiện tên' : ', tên viết gọn'}.</p></div>
  <div class="grid bv-grid" style="width:100%">${bang('Điểm trung bình cao nhất', '🏆', b.diem)}${bang('Chuỗi ngày học dài nhất', '🔥', b.chuoi, ' ngày')}${bang('Nhiều huy hiệu nhất', '🎖️', b.huy_hieu)}${bang('Kỷ lục Đấu trí', '🎮', b.game)}${bang('Lớp tích cực nhất', '🏫', b.lop, ' lượt/bạn')}</div>`;
};
