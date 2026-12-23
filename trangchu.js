/* Trang chủ: chưa đăng nhập vẫn xem được giới thiệu, số liệu tổng hợp, danh sách bài học và tóm tắt kiến thức.
   Đã đăng nhập: bài chưa làm (sắp theo hạn nộp) → bài đã làm → hồ sơ rút gọn → bảng vàng rút gọn → bài học.
   Làm bài, game, hồ sơ, bảng vàng vẫn cần đăng nhập; HS chỉ làm bài đã giao. */
let hocKhoi = '', boChon = null, baiChon = null, baiTab = '';
const hoTen = ten => ten.trim().split(/\s+/).slice(-1)[0];
const KY_ICON = { bai: '📘', gk1: '🧭', ck1: '🏁', gk2: '🧭', ck2: '🏁' };
const KHOI_NHAN = { '8': '8', '9': '9', '8r': '8R' };

/* nhãn hạn nộp: quá hạn / sắp hết hạn / còn bao lâu */
function nhanHan(b) {
  if (!b.han) return { text: 'Không có hạn nộp', cls: '' };
  const d = b.han - Date.now(), gio_ = Math.floor(d / 36e5), ngay_ = Math.floor(d / 864e5);
  if (d < 0) return { text: 'Quá hạn · ' + gio(b.han), cls: 'no' };
  if (gio_ < 24) return { text: gio_ < 1 ? 'Sắp hết hạn · còn dưới 1 giờ' : `Sắp hết hạn · còn ${gio_} giờ`, cls: 'warn' };
  if (ngay_ < 3) return { text: `Còn ${ngay_} ngày · hạn ${gio(b.han)}`, cls: 'warn' };
  return { text: `Còn ${ngay_} ngày · hạn ${gio(b.han)}`, cls: '' };
}
const svgHero = (id, pose, cls) => `<span class="g-svg ${cls || ''}">${heroSVG(id, pose)}</span>`;
const svgPet = (id, pose, cls) => `<span class="g-svg g-pet ${cls || ''}">${petSVG(id, pose)}</span>`;

/* hiện dần khi cuộn (1 lần) và đếm số; tắt khi máy bật giảm chuyển động */
function hieuUng(goc) {
  const giam = matchMedia('(prefers-reduced-motion: reduce)').matches;
  goc.querySelectorAll('[data-dem]').forEach(e => {
    const dich = +e.dataset.dem; if (giam || !dich) { e.textContent = so(dich); return; }
    const t0 = performance.now(), dt = 900; e.textContent = '0';
    const buoc = t => { const k = Math.min(1, (t - t0) / dt); e.textContent = so(Math.round(dich * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(buoc); };
    requestAnimationFrame(buoc);
  });
  const els = [...goc.querySelectorAll('.rv')];
  if (giam || !('IntersectionObserver' in window)) return els.forEach(e => e.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  els.forEach((e, i) => { if (e.getBoundingClientRect().top < innerHeight) e.classList.add('in'); else { e.style.transitionDelay = (i % 3) * 0.09 + 's'; io.observe(e); } });
}

/* bài thầy/cô giao (trang Bài học, tab khối của chính HS): chưa làm (theo hạn) trước, rồi các bài còn lại */
function giaoHtml() {
  if (!ME || hocKhoi !== ME.khoi) return '';
  if (!bai) return '<p class="muted">Đang tải bài được giao…</p>';
  const chua = b => b.trang_thai === 'mo' && (b.dang_lam || (b.co_the_lam && !b.da_nop));
  const ds = [...bai].sort((a, b) => (chua(b) ? 1 : 0) - (chua(a) ? 1 : 0) || (b.dang_lam ? 1 : 0) - (a.dang_lam ? 1 : 0) || (a.han || Infinity) - (b.han || Infinity));
  return `${tieuMuc('📌', 'c-gold', 'Bài được giao · lớp ' + esc(ME.lop), bai.filter(chua).length)}
  ${ds.length ? `<div class="grid" style="width:100%">${ds.map(theBai).join('')}</div>` : '<div class="banner" style="width:100%"><b>Chưa có bài nào được giao</b>Khi thầy/cô giao bài, bài sẽ hiện ở đây.</div>'}
  ${tieuMuc('📚', 'c-green', 'Bài học')}`;
}

/* danh sách bài học theo khối (bai_hoc.js), kèm các bộ ôn tập / kiểm tra; coGiao: chèn bài được giao (trang Bài học) */
function dsBoHtml(coGiao) {
  const khois = ['8', '9'];
  if (!khois.includes(hocKhoi)) hocKhoi = ME?.khoi === '9' ? '9' : '8';
  const on = KHO.ds.filter(b => b.khoi === hocKhoi && b.ky !== 'bai');
  return `<div class="tabs khoi" role="tablist" aria-label="Khối">${khois.map(k => `<button type="button" class="tab k-${k} ${k === hocKhoi ? 'on' : ''}" data-khoi="${k}" role="tab" aria-selected="${k === hocKhoi}"><b class="kb">${KHOI_NHAN[k]}</b>${TEN_KHOI[k]}</button>`).join('')}</div>
  ${coGiao ? giaoHtml() : ''}
  <div class="bh-ds k-${hocKhoi}">${BAI_HOC.ds.filter(b => b.khoi === hocKhoi).map(b => { const n = BAI_HOC.cau(b).length;
    return `<button type="button" class="bh-o" data-bai="${b.ma}"><span class="bh-so">${b.so}</span><span class="bh-ten">${esc(b.ten)}<small>Slide${BAI_HOC.kienThuc(b).length ? ' · Kiến thức' : ''}${n ? ' · Luyện tập ' + n + ' câu' : ''}</small></span></button>`; }).join('')}</div>
  ${on.length ? `<h3>Ôn tập, kiểm tra</h3><div class="grid bo-grid" style="width:100%">${on.map(b => `<button type="button" class="card card-link bo-card k-${b.khoi}" data-bo="${esc(b.ma)}"><span class="kb kb-lg" aria-hidden="true">${KHOI_NHAN[b.khoi]}</span>
    <span class="bo-in"><span class="kick">${KY_ICON[b.ky]} ${esc(KHO.KY[b.ky])} · ${esc(TEN_KHOI[b.khoi])}</span><h3>${esc(b.ten)}</h3>
    <span class="muted">${b.cau.length} câu · ${(b.chude || []).length || 1} chủ đề</span>
    <span class="bo-go">Vào ôn tập ngay →</span></span></button>`).join('')}</div>` : ''}`;
}
function noiDsBo(goc, sau) {
  goc.querySelectorAll('[data-khoi]').forEach(b => b.onclick = () => { hocKhoi = b.dataset.khoi; sau(); });
  goc.querySelectorAll('[data-bai]').forEach(b => b.onclick = () => { baiChon = b.dataset.bai; baiTab = ''; view = 'bai_hoc'; ve(); scrollTo(0, 0); });
  goc.querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { boChon = b.dataset.bo; view = 'bo'; ve(); scrollTo(0, 0); });
  goc.querySelectorAll('[data-lam]').forEach(b => b.onclick = () => moBai(+b.dataset.lam));
  goc.querySelectorAll('[data-xem]').forEach(b => b.onclick = () => xemLuot(+b.dataset.xem));
}
const khungBo = coGiao => { const lai = () => { $('#dsBo').innerHTML = dsBoHtml(coGiao); noiDsBo($('#dsBo'), lai); }; noiDsBo($('#dsBo'), lai); return lai; };
const tieuMuc = (icon, mau, ten, dem) => `<div class="sec-h rv"><span class="sec-i" style="--sc:var(--${mau})" aria-hidden="true">${icon}</span><h2>${ten}</h2>${dem ? `<span class="pill">${dem}</span>` : ''}</div>`;

/* ---------- chưa đăng nhập ---------- */
async function veCongKhai() {
  const heroes = ['kai', 'mia', 'robo', 'zed'], pets = [['meo', 2], ['cun', 3], ['cu', 5], ['cao', 7], ['tho', 9]];
  $('#view').innerHTML = `
  <section class="hero2">
    <div class="hero2-bg" aria-hidden="true"><i class="sh s1"></i><i class="sh s2"></i><i class="sh s3"></i><i class="sh s4"></i><i class="sh s5"></i></div>
    <div class="hero2-in">
      <div class="stack hero2-txt"><span class="chip-sun">⚡ Trí Trí · Năm học 2026–2027</span>
        <h1>Ôn tập <em>Tin học</em><br>như chơi game</h1>
        <p class="lede">Mỗi bài thầy/cô giao là một ván Đấu trí: trả lời thật nhanh, ghi điểm, lên cấp, mở khóa nhân vật và thú cưng.</p>
        <div class="row"><button class="btn btn-sun btn-lg" id="dnNut">Vào làm bài</button><a class="hero2-link" href="#bai-hoc" id="xemHoc">Xem các bài học ↓</a></div></div>
      <div class="hero2-art" aria-hidden="true">
        <div class="mini-game"><div class="row" style="justify-content:space-between"><span class="pill">Câu 3/10</span><b class="num mg-diem">2.150</b><span class="pill warn">🔥 chuỗi 3</span></div>
          <div class="mg-clock"><i></i></div><div class="mg-q"></div><div class="mg-o on"></div><div class="mg-o"></div></div>
        <div class="stage">${heroes.map((h, i) => svgHero(h, i % 2 ? 'happy' : 'idle', 'st st' + i)).join('')}</div>
        <div class="stage-pets">${pets.slice(0, 3).map(([p]) => svgPet(p, 'happy')).join('')}</div>
        <span class="fl f1">+500</span><span class="fl f2">⭐</span><span class="fl f3">🔥 ×3</span>
      </div>
    </div>
  </section>
  <div class="stats rv" id="soKhai" hidden></div>
  <section class="rv"><div class="sec-h"><span class="sec-i" style="--sc:var(--c-indigo)" aria-hidden="true">🎮</span><h2>Học như thế nào?</h2></div>
    <div class="grid buoc-grid">
      <div class="card stack buoc-card"><span class="buoc" style="--sc:var(--c-blue)">1</span><h3>Nhận bài từ thầy/cô</h3><p class="muted">Chọn lớp và tên của em để vào, bài được giao cho lớp em hiện ngay trên trang chủ, sắp theo hạn nộp.</p></div>
      <div class="card stack buoc-card"><span class="buoc" style="--sc:var(--c-pink)">2</span><h3>Chơi Đấu trí</h3><p class="muted">Mỗi câu có đồng hồ riêng. Đúng càng nhanh càng nhiều điểm, đúng liên tiếp được thưởng thêm.</p></div>
      <div class="card stack buoc-card"><span class="buoc" style="--sc:var(--c-gold)">3</span><h3>Lên cấp, mở khóa</h3><p class="muted">Nhận XP, huy hiệu, kỷ lục. Cấp càng cao càng mở thêm nhân vật và thú cưng.</p></div>
    </div></section>
  <section id="bai-hoc" class="rv">${'' + tieuMuc('📚', 'c-green', 'Các bài học')}
    <p class="muted" style="margin:0 0 12px">Ai cũng xem được kiến thức tóm tắt. Muốn làm bài, em đăng nhập và làm các bài thầy/cô đã giao.</p>
    <div id="dsBo" class="stack" style="width:100%">${dsBoHtml()}</div></section>
  <section class="rv"><div class="sec-h"><span class="sec-i" style="--sc:var(--c-pink)" aria-hidden="true">🐾</span><h2>Bạn đồng hành</h2></div>
    <div class="card showcase"><p class="muted" style="margin:0">Chọn nhân vật, nuôi thú cưng. Lên cấp để mở khóa thêm.</p>
      <div class="show-row">${Object.keys(HEROES).sort((a, b) => HERO_UNLOCK[a] - HERO_UNLOCK[b]).map(h => `<div class="show-i">${svgHero(h, 'idle')}<b>${HEROES[h]}</b><span class="pill ${HERO_UNLOCK[h] <= 1 ? 'ok' : ''}">Cấp ${HERO_UNLOCK[h]}</span></div>`).join('')}</div>
      <div class="show-row">${Object.keys(PETS).sort((a, b) => PET_UNLOCK[a] - PET_UNLOCK[b]).map(p => `<div class="show-i">${svgPet(p, 'idle')}<b>${PETS[p]}</b><span class="pill">Cấp ${PET_UNLOCK[p]}</span></div>`).join('')}</div></div></section>`;
  $('#dnNut').onclick = () => { view = 'dn'; ve(); scrollTo(0, 0); };
  $('#xemHoc').onclick = e => { e.preventDefault(); document.getElementById('bai-hoc').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  khungBo(); hieuUng($('#view'));
  goiNho('cong-khai').then(k => {   // số liệu tổng hợp, không có dữ liệu cá nhân
    const e = $('#soKhai'); if (!e || !k) return;
    const o = [['👩‍🎓', 'c-blue', 'Học sinh đã tham gia', k.hs_da_dung], ['🎯', 'c-pink', 'Lượt làm bài', k.luot], ['💡', 'c-gold', 'Câu hỏi đã trả lời', k.cau]];
    e.innerHTML = o.map(([i, m, t, n]) => `<div class="stat"><span class="stat-i" style="--sc:var(--${m})" aria-hidden="true">${i}</span><b class="num" data-dem="${n}">${so(n)}</b><span class="muted">${t}</span></div>`).join('')
      + (k.lop_tich_cuc?.length ? `<div class="stat"><span class="stat-i" style="--sc:var(--c-green)" aria-hidden="true">🏫</span><b>${k.lop_tich_cuc.map(l => esc(l.lop)).join(' · ')}</b><span class="muted">Lớp tích cực nhất</span></div>` : '');
    e.hidden = false; hieuUng(e);
  }).catch(() => {});
}

/* ---------- đã đăng nhập ---------- */
async function veTrangChuHS() {
  $('#view').innerHTML = `<div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>Chào ${esc(hoTen(ME.ten))}</h1></div><p class="muted">Đang tải…</p>`;
  const [rb, rh, rv] = await Promise.allSettled([goi('bai-giao'), HOSO ? Promise.resolve(HOSO) : goi('ho-so'), goiNho('bang-vang')])   // hồ sơ đã có trong máy thì khỏi gọi lại (HOSO bị xoá sau mỗi lần nộp bài / đổi nhân vật);
  if (rb.status === 'rejected') { if (rb.reason.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(rb.reason.message)}</div><button class="btn btn-ghost" id="thuLai">Thử lại</button>`; $('#thuLai').onclick = veTrangChuHS; return; }
  bai = rb.value.bai; const h = rh.status === 'fulfilled' ? (HOSO = rh.value) : null, bv = rv.status === 'fulfilled' ? rv.value : null;
  const hanSo = b => b.han || Infinity;
  const chua = bai.filter(b => b.trang_thai === 'mo' && (b.dang_lam || (b.co_the_lam && !b.da_nop))).sort((a, b) => (b.dang_lam ? 1 : 0) - (a.dang_lam ? 1 : 0) || hanSo(a) - hanSo(b));
  const xong = bai.filter(b => b.da_nop || (b.trang_thai === 'dong' && b.da_lam)).sort((a, b) => (b.lan_cuoi?.id || 0) - (a.lan_cuoi?.id || 0));
  const khongLam = bai.filter(b => !chua.includes(b) && !xong.includes(b) && b.trang_thai === 'mo' && !b.co_the_lam);   // quá hạn / hết lượt mà chưa nộp
  const hero = h ? heroOf(h) : 'kai', pet = h?.nhan_vat?.pet || '', lv = h?.tien_cap;
  const top3 = (ds, don) => (ds || []).slice(0, 3).map((r, i) => `<li><span class="bv-h">${i + 1}</span><span class="bv-t">${esc(r.ten)} <span class="muted">· ${esc(r.lop)}</span></span><b class="num">${so(r.gia_tri)}${don || ''}</b></li>`).join('');
  $('#view').innerHTML = `
  <section class="hero2 hero2-sm">
    <div class="hero2-bg" aria-hidden="true"><i class="sh s1"></i><i class="sh s2"></i><i class="sh s4"></i></div>
    <div class="hero2-in">
      <div class="stack hero2-txt"><span class="chip-sun">${TEN_KHOI[ME.khoi]} · ${esc(ME.lop)}</span><h1>Chào <em>${esc(hoTen(ME.ten))}</em>!</h1>
        ${lv ? `<div class="pf-lv"><b>Cấp ${lv.lv}</b><span class="num">${so(lv.xp)} XP${lv.lv >= TT.LV_MAX ? '' : ' · còn ' + so(lv.need - lv.into) + ' lên cấp ' + (lv.lv + 1)}</span></div><div class="bar" role="progressbar" aria-valuenow="${lv.pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${lv.pct}%"></i></div>
        <div class="row"><span class="pill warn">🔥 ${h.so_lieu.chuoi_ngay} ngày liên tiếp</span><span class="pill">🎖️ ${h.thanh_tuu.length}/${TT.DS.length} huy hiệu</span><span class="pill">🎯 ${so(h.so_lieu.qok)} câu đúng</span></div>` : ''}
        <div class="row"><button class="btn btn-ghost btn-sm hero-ghost" id="toiHoSo">Xem hồ sơ</button></div></div>
      <div class="hero2-art hero2-art-sm" aria-hidden="true"><div class="stage">${svgHero(hero, 'happy', 'st st1 st-me')}${pet && PETS[pet] ? svgPet(pet, 'happy', 'st st2') : ''}</div><span class="fl f2">⭐</span><span class="fl f1">${chua.length ? '📌 ' + chua.length + ' bài' : '✅'}</span></div>
    </div>
  </section>
  <div id="btMuc" class="bt-trangchu stack" style="width:100%" hidden></div>
  ${tieuMuc('📌', 'c-gold', 'Bài chưa làm', chua.length)}
  ${chua.length ? `<div class="grid rv" style="width:100%">${chua.map(theBai).join('')}</div>`
    : `<div class="banner ok rv" style="width:100%"><b>${bai.length ? 'Em đã làm hết bài được giao!' : 'Chưa có bài nào được giao'}</b>${bai.length ? 'Khi thầy/cô giao bài mới, bài sẽ hiện ngay ở đây. Em có thể xem lại kiến thức ở mục "Bài học".' : 'Khi thầy/cô giao bài, bài sẽ hiện ở đây. Trong lúc chờ, em xem kiến thức ở mục "Bài học".'}</div>`}
  ${khongLam.length ? `<h3>Bài không làm được nữa</h3><div class="grid" style="width:100%">${khongLam.map(theBai).join('')}</div>` : ''}
  ${xong.length ? `${tieuMuc('✅', 'c-green', 'Bài đã làm', xong.length)}<div class="grid rv" style="width:100%">${xong.map(theBai).join('')}</div>${bangDiem(xong)}` : ''}
  ${bv ? `${tieuMuc('🏆', 'c-gold', 'Bảng vàng')}<div class="grid rv" style="width:100%"><div class="card stack bv"><h3>🏆 Điểm trung bình</h3><ol class="bv-ds">${top3(bv.diem) || '<li class="muted">Chưa có ai</li>'}</ol></div><div class="card stack bv"><h3>🔥 Chuỗi ngày học</h3><ol class="bv-ds">${top3(bv.chuoi, ' ngày') || '<li class="muted">Chưa có ai</li>'}</ol></div></div><button class="linkbtn" id="toiBv">Xem cả bảng vàng →</button>` : ''}
  ${tieuMuc('📚', 'c-green', 'Bài học')}<div id="dsBo" class="stack" style="width:100%">${dsBoHtml()}</div>`;
  document.querySelectorAll('[data-lam]').forEach(b => b.onclick = () => moBai(+b.dataset.lam));
  document.querySelectorAll('[data-xem]').forEach(b => b.onclick = () => xemLuot(+b.dataset.xem));
  const hs = $('#toiHoSo'); if (hs) hs.onclick = () => chuyen('hs'); const bb = $('#toiBv'); if (bb) bb.onclick = () => chuyen('bv');
  khungBo(); hieuUng($('#view'));
  BaiThi.muc($('#btMuc'));   // chỉ hiện khi thầy/cô đang bật xem bài thi cho lớp
}

VIEW.home = () => ME ? veTrangChuHS() : veCongKhai();

/* ---------- bài học (kho học liệu, xem được khi chưa đăng nhập) ---------- */
VIEW.hoc = function veHoc() {
  $('#view').innerHTML = `<div class="stack"><span class="kick">${ME ? TEN_KHOI[ME.khoi] : 'Kho học liệu'}</span><h1>Bài học</h1><p class="lede">Chọn khối, mở một bài để xem kiến thức, xem lại slide và luyện tập.${ME ? '' : ' Muốn làm bài, hãy đăng nhập.'}</p></div><div id="dsBo" class="stack" style="width:100%">${dsBoHtml(true)}</div>`;
  const lai = khungBo(true);
  if (ME && !bai) goi('bai-giao').then(r => { bai = r.bai; if (view === 'hoc') lai(); }).catch(e => { if (e.het) ve(); });   // chưa có danh sách (chưa vào trang chủ) thì tải một lần
};
VIEW.bo = function veBo() {
  const b = KHO.theo[boChon]; if (!b) { view = 'hoc'; return ve(); }
  const co = (b.chude || []).some(c => c.y);
  $('#view').innerHTML = `<div class="stack" style="gap:6px"><button class="linkbtn" id="ve">← Các bài học</button><div class="row k-${b.khoi}"><span class="kb kb-lg" aria-hidden="true">${KHOI_NHAN[b.khoi]}</span><div class="stack" style="gap:2px"><span class="kick">${KY_ICON[b.ky]} ${esc(KHO.KY[b.ky])} · ${esc(TEN_KHOI[b.khoi])}</span><h1>${esc(b.ten)}</h1></div></div><span class="muted">${b.cau.length} câu hỏi · ${(b.chude || []).length || 1} chủ đề</span></div>
  <div class="banner" style="width:100%"><b>Ôn tập kiểu game</b>Em chơi ôn tập có đồng hồ, điểm tốc độ và chuỗi đúng; xem kiến thức ở tab "Kiến thức". Chơi ở đây không tính điểm. Bài thầy/cô giao thì làm ở trang chủ.${ME ? '' : ' Muốn chơi, hãy đăng nhập.'}</div>
  <div id="ltBox" style="width:100%"></div>
  ${b.tuluan?.length ? `<h2>Tự luận</h2>${b.tuluan.map((t, i) => `<details class="card kt"><summary><b>Câu ${i + 1}.</b> ${esc(t.q)}</summary><p><b>Gợi ý trả lời:</b> ${esc(t.a)}</p></details>`).join('')}` : ''}`;
  $('#ve').onclick = () => { view = 'hoc'; ve(); scrollTo(0, 0); };
  veLuyenTap(b, $('#ltBox'));
};

/* một bài học: Kiến thức + Slide xem được không cần đăng nhập; Luyện tập (chơi trên máy, không tính điểm) cần đăng nhập */
VIEW.bai_hoc = function veMotBai() {
  const b = BAI_HOC.theo[baiChon]; if (!b) { view = 'hoc'; return ve(); }
  const kt = BAI_HOC.kienThuc(b), cau = BAI_HOC.cau(b);
  const tabs = [['kt', '📖 Kiến thức'], ['slide', '🖥️ Slide'], ['lt', '🎮 Luyện tập']];
  if (!baiTab) baiTab = kt.length ? 'kt' : 'slide';
  hocKhoi = b.khoi;
  $('#view').innerHTML = `<div class="stack" style="gap:6px"><button class="linkbtn" id="ve">← Các bài học</button>
    <div class="row k-${b.khoi}"><span class="kb kb-lg" aria-hidden="true">${b.so}</span><div class="stack" style="gap:2px"><span class="kick">${TEN_KHOI[b.khoi]} · Bài ${b.so}</span><h1>${esc(b.ten)}</h1></div></div></div>
  <div class="bh-tabs" role="tablist">${tabs.map(([v, t]) => `<button type="button" class="chip" data-tab="${v}" role="tab" aria-pressed="${v === baiTab}" aria-selected="${v === baiTab}">${t}</button>`).join('')}</div>
  <div id="bhNoi" class="stack" style="width:100%"></div>`;
  $('#ve').onclick = () => { view = 'hoc'; ve(); scrollTo(0, 0); };
  $('#view').querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { baiTab = x.dataset.tab; veMotBai(); });
  const nd = $('#bhNoi');
  XemSlide.huy();
  if (baiTab === 'slide') return XemSlide.ve(nd, b.slide, BAI_HOC.ten(b.ma), b.ma + '.pdf');
  if (baiTab === 'kt') {
    nd.innerHTML = kt.length ? kt.map(c => `<div class="card bh-kt"><h3>${esc(c.ten)}</h3><ul>${c.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></div>`).join('')
      : '<div class="banner" style="width:100%"><b>Chưa có tóm tắt kiến thức</b>Em xem slide của bài nhé.</div>';
    return;
  }
  if (!cau.length) { nd.innerHTML = '<div class="banner" style="width:100%"><b>Bài này chưa có câu hỏi luyện tập</b>Em xem slide của bài nhé.</div>'; return; }
  if (!ME) { nd.innerHTML = '<div class="banner" style="width:100%"><b>Đăng nhập để chơi</b>Kiến thức và slide thì xem được ngay. Muốn chơi luyện tập, hãy đăng nhập.</div><button class="btn btn-primary" id="bhDn">Đăng nhập</button>'; $('#bhDn').onclick = () => { view = 'dn'; ve(); scrollTo(0, 0); }; return; }
  nd.innerHTML = `<div class="card stack" style="width:100%"><h3>🎮 Chơi kiểu game</h3><p class="muted">${cau.length} câu của bài, có đồng hồ, điểm tốc độ và chuỗi đúng. Không nộp cho thầy/cô, không tính điểm.</p>
    <div class="row"><button class="btn btn-primary btn-lg" id="bhChoi">Bắt đầu chơi</button></div></div>`;
  $('#bhChoi').onclick = () => batDauTap(KHO.theo[b.bo], cau, { ten: BAI_HOC.ten(b.ma), bai: b.ma });
};
