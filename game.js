/* Đấu trí: chơi một mình. Mỗi câu có đồng hồ 30 giây; đúng được 500 + tối đa 500 theo tốc độ + thưởng chuỗi đúng (+100 từ câu đúng thứ 2 liên tiếp, tối đa +300).
   Máy chủ bốc câu, tự tính lại điểm và chặn gian lận; HS chỉ chơi bằng câu của bài thầy/cô đã bật cho chơi. */
let GM = null, gTimer = 0;
const gDiem = (conMs, giay, chuoi) => Math.round(500 + 500 * Math.min(1, Math.max(0, conMs / (giay * 1000)))) + 100 * Math.min(3, Math.max(0, chuoi - 1));

VIEW.game = async function veGame() {
  clearInterval(gTimer);
  if (GM && GM.pha === 'choi') return veCauGame();
  if (GM && GM.pha === 'xong') return veKetQuaGame();
  $('#view').innerHTML = '<div class="stack"><span class="kick">Trò chơi</span><h1>Đấu trí</h1></div><p class="muted">Đang tải…</p>';
  let d; try { d = await goi('game/bai'); } catch (e) { if (e.het) return ve(); $('#view').innerHTML += `<div class="banner no" style="width:100%"><b>Chưa tải được</b>${esc(e.message)}</div>`; return; }
  let hs = null; try { hs = HOSO || await goi('ho-so'); } catch (e) {}
  $('#view').innerHTML = `<div class="stack"><span class="kick">Trò chơi</span><h1>Đấu trí</h1><p class="lede">Trả lời thật nhanh và thật chính xác. Mỗi câu có ${d.giay} giây: đúng càng nhanh càng nhiều điểm, đúng liên tiếp được thưởng thêm.</p></div>
  ${d.ds.length ? `<div class="grid" style="width:100%">${d.ds.map(x => { const k = d.ky_luc[x.pham_vi]; return `<div class="card stack bai"><span class="kick">${x.bo ? esc(KHO.KY[KHO.theo[x.bo]?.ky] || '') : 'Nhiều bài'}</span><h3>${esc(x.ten)}</h3>
    <span class="muted">${x.so_cau} câu · ${k ? 'Kỷ lục: <b>' + so(k.diem) + '</b> (' + k.so_lan + ' ván)' : 'Chưa chơi'}</span>
    <div class="row">${d.so_cau.filter(n => n <= x.so_cau).map(n => `<button class="btn btn-primary btn-sm" data-pv="${esc(x.pham_vi)}" data-n="${n}">${n} câu</button>`).join('')}</div></div>`; }).join('')}</div>`
    : '<div class="banner" style="width:100%"><b>Chưa có bài nào mở Đấu trí</b>Thầy/cô bật "cho chơi Đấu trí" ở bài giao thì bài đó sẽ hiện ở đây. Em vẫn làm các bài được giao ở mục "Bài được giao".</div>'}`;
  document.querySelectorAll('[data-pv]').forEach(b => b.onclick = async () => {
    b.disabled = true;
    try {
      const r = await goi('game/bat-dau', { pham_vi: b.dataset.pv, so_cau: +b.dataset.n });
      GM = { pha: 'choi', id: r.game_id, giay: r.giay, cau: r.cau.map(c => ({ ...c, q: KHO.cau(c.bo, c.id) })).filter(c => c.q), i: 0, kq: [], diem: 0, chuoi: 0, hero: heroOf(hs || {}), pet: hs?.nhan_vat?.pet || '', pv: b.dataset.pv };
      veCauGame(); scrollTo(0, 0);
    } catch (e) { toast(e.message); b.disabled = false; }
  });
};
function veCauGame() {
  clearInterval(gTimer);
  const g = GM, c = g.cau[g.i]; if (!c) return ketThucGame();
  const q = c.q, multi = q.t === 'multi', thuTu = q.o.some(s => /tất cả|cả 3|cả ba/i.test(s)) ? q.o.map((_, i) => i) : Chung.xaoCoHat(q.o.map((_, i) => i), g.id + ':' + c.k);
  const chon = new Set(); let t0 = Date.now(), xong = false;
  $('#thanh').innerHTML = '';
  $('#view').innerHTML = `
  <div class="g-top"><span class="pill">Câu ${g.i + 1}/${g.cau.length}</span><span class="g-diem num" id="gDiem">${so(g.diem)}</span><span class="pill warn" id="gChuoi">${g.chuoi > 1 ? '🔥 chuỗi ' + g.chuoi : 'Chuỗi 0'}</span></div>
  <div class="g-clock" role="timer" aria-label="Thời gian còn lại"><i id="gBar"></i><span class="num" id="gGiay">${g.giay}</span></div>
  <div class="g-sk"><span class="g-svg" id="gHero">${heroSVG(g.hero, 'think')}</span>${g.pet && PETS[g.pet] ? `<span class="g-svg g-pet" id="gPet">${petSVG(g.pet, 'idle')}</span>` : ''}<span class="g-bub" id="gBub"></span></div>
  <article class="card stack cau"><p class="hoi">${esc(q.q)}</p>${q.img ? `<img class="anh" src="${q.img}" alt="Hình của câu hỏi">` : ''}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h, n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${multi ? '<span class="muted">Chọn tất cả đáp án đúng rồi bấm "Chốt".</span>' : ''}
    <div class="opts" id="gOpts">${thuTu.map((k, j) => `<button type="button" class="opt ${multi ? 'multi' : ''}" data-k="${k}"><span class="mark"></span><span>${'ABCD'[j]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="">` : esc(q.o[k])}</span></button>`).join('')}</div>
    ${multi ? '<button class="btn btn-primary" id="gChot">Chốt đáp án</button>' : ''}</article>`;
  const ms = () => Date.now() - t0;
  const say = t => { const b = $('#gBub'); if (b) { b.textContent = t; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in'); } };
  const hero = (p, nhay) => { $('#gHero').innerHTML = heroSVG(g.hero, p); const e = $('#gPet'); if (e) e.innerHTML = petSVG(g.pet, p === 'happy' ? 'happy' : p === 'bonk' || p === 'worry' ? 'sad' : 'idle'); if (nhay) say(nhay); };
  const ketThuc = r => {
    if (xong) return; xong = true; clearInterval(gTimer);
    const m = Math.min(g.giay * 1000, ms()), dung = r != null && CHAM.chamCau(q, r) === 1;
    if (dung) { g.chuoi++; g.diem += gDiem(g.giay * 1000 - m, g.giay, g.chuoi); } else g.chuoi = 0;
    g.kq.push({ k: c.k, r: r ?? null, ms: m });
    document.querySelectorAll('#gOpts .opt').forEach(b => { const k = +b.dataset.k, d = multi ? q.a.includes(k) : q.a === k, on = multi ? chon.has(k) : r === k;
      b.disabled = true; b.classList.add('locked'); b.classList.toggle('good', on && d); b.classList.toggle('bad', on && !d); b.classList.toggle('missed', !on && d); });
    $('#gDiem').textContent = so(g.diem); $('#gChuoi').textContent = g.chuoi > 1 ? '🔥 chuỗi ' + g.chuoi : 'Chuỗi 0';
    hero(dung ? 'happy' : 'bonk', dung ? ['Chuẩn!', 'Hay lắm!', 'Quá nhanh!'][g.i % 3] : r == null ? 'Hết giờ!' : 'Tiếc quá!');
    setTimeout(() => { g.i++; veCauGame(); }, dung ? 1100 : 1700);
  };
  document.querySelectorAll('#gOpts .opt').forEach(b => b.onclick = () => {
    if (xong) return; const k = +b.dataset.k;
    if (!multi) return ketThuc(k);
    chon.has(k) ? chon.delete(k) : chon.add(k); b.classList.toggle('on', chon.has(k)); b.setAttribute('aria-pressed', chon.has(k));
  });
  if (multi) $('#gChot').onclick = () => ketThuc([...chon]);
  let lo = false;
  gTimer = setInterval(() => {
    const left = Math.max(0, g.giay * 1000 - ms()), bar = $('#gBar'); if (!bar) return clearInterval(gTimer);
    bar.style.width = left / (g.giay * 1000) * 100 + '%'; $('#gGiay').textContent = Math.ceil(left / 1000);
    bar.classList.toggle('low', left <= 5000); if (left <= 5000 && !xong && !lo) { lo = true; hero('worry', 'Sắp hết giờ!'); }
    if (left <= 0) ketThuc(null);
  }, 100);
}
async function ketThucGame() {
  clearInterval(gTimer); const g = GM;
  $('#view').innerHTML = '<p class="muted">Đang tính điểm…</p>';
  try { g.res = await goi('game/nop', { game_id: g.id, kq: g.kq }); g.pha = 'xong'; HOSO = null; veKetQuaGame(); scrollTo(0, 0); }
  catch (e) { if (e.het) return ve(); toast(e.message); $('#view').innerHTML = `<div class="banner no" style="width:100%"><b>Chưa nộp được ván chơi</b>${esc(e.message)}</div><button class="btn btn-primary" id="thuLai">Thử nộp lại</button>`; $('#thuLai').onclick = ketThucGame; }
}
function veKetQuaGame() {
  const g = GM, r = g.res, moi = (r.thanh_tuu_moi || []).map(id => TT.theo[id]).filter(Boolean), ty = r.tong ? r.dung / r.tong : 0;
  $('#thanh').innerHTML = '';
  $('#view').innerHTML = `<div class="stack"><span class="kick">Kết thúc ván</span><h1>${ty >= .9 ? '⭐⭐⭐ Xuất sắc!' : ty >= .6 ? '⭐⭐ Khá lắm!' : '⭐ Cố lên!'}</h1></div>
  <div class="card card-dark stack ketqua"><div class="g-sk g-sk-end"><span class="g-svg">${heroSVG(g.hero, ty >= .6 ? 'happy' : 'idle')}</span>${g.pet && PETS[g.pet] ? `<span class="g-svg g-pet">${petSVG(g.pet, ty >= .6 ? 'happy' : 'sad')}</span>` : ''}</div>
    <span class="kick">Điểm của em</span><b class="diem num">${so(r.diem)}</b><p>Đúng ${r.dung}/${r.tong} câu${r.ky_luc_moi ? ' · 🏆 Phá kỷ lục! (kỷ lục cũ ' + so(r.ky_luc_cu) + ')' : r.ky_luc_cu ? ' · kỷ lục của em: ' + so(Math.max(r.ky_luc_cu, r.diem)) : ''}</p>
    <p>Cấp ${r.cap} · ${so(r.xp)} XP</p></div>
  ${moi.length ? `<div class="banner ok" style="width:100%"><b>Thành tựu mới!</b>${moi.map(d => `${d.icon} ${esc(d.ten)} (+${d.xp} XP)`).join(' · ')}</div>` : ''}
  <div class="row"><button class="btn btn-primary" id="lai">Chơi tiếp</button><button class="btn btn-ghost" id="hoso">Xem hồ sơ</button></div>`;
  $('#lai').onclick = () => { GM = null; VIEW.game(); };
  $('#hoso').onclick = () => { GM = null; chuyen('hs'); };
}
