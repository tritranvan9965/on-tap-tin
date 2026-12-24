/* "Chọn theo Game": lớp phủ chọn một học sinh bằng trò chơi. Em trúng được bốc ngẫu nhiên TRƯỚC (ưu tiên em chưa có điểm,
   không trùng em đã gọi, bỏ em vắng), hoạt hình chỉ diễn lại kết quả đó.
   Thêm trò mới: thêm một mục vào TRO_CHON. choi(san, {ds, em}, het): vẽ trong khung san, ds = mọi em còn được gọi,
   em = em đã bốc; diễn xong gọi het(). Hẹn giờ phải dùng troHen() để bấm "Bỏ qua" / "Đóng" thì dừng được.
   tuBam: trò chờ người bấm, vẫn chơi khi máy bật giảm chuyển động. */
let troDem = [];
const troHen = (f, ms) => troDem.push(setTimeout(f, ms));
const troDung = () => { troDem.forEach(clearTimeout); troDem = []; };
const itChuyenDong = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const tenGoi = h => h.ten.trim().split(/\s+/).pop();
/* em trúng + vài em khác ngẫu nhiên, thứ tự xáo trộn */
const nhomChoi = (ds, em, n) => CHAM.shuffle([em, ...CHAM.shuffle(ds.filter(h => h.id !== em.id)).slice(0, n - 1)]);
/* chạy t từ 0 đến 1 trong tg ms (tính theo đồng hồ nên tab ẩn vẫn tới đích) */
function troChay(o, tg, buoc, xong) {
  const dau = Date.now();
  const lap = () => { if (!o.isConnected) return; const t = Math.min(1, (Date.now() - dau) / tg); buoc(t); if (t < 1) troHen(lap, 25); else troHen(xong, 700); };
  lap();
}

const TRO_CHON = [
  { ma: 'ngau', bieu: '🎲', ten: 'Ngẫu nhiên', choi(san, { ds, em }, het) {
    san.innerHTML = '<div class="mc-quay"></div>';
    const o = san.firstChild; let k = 0;
    const buoc = () => { if (!o.isConnected) return; if (++k > 22) return het(); o.textContent = ds[ngauNhien(ds.length)].ten; troHen(buoc, 50 + k * k * 0.6); };
    buoc();
  } },
  { ma: 'vong', bieu: '🎡', ten: 'Vòng quay', choi(san, { ds, em }, het) {
    const n = ds.length, buoc = 360 / n, w = ds.findIndex(h => h.id === em.id), mau = ['var(--navy-soft)', 'var(--accent-soft)', 'var(--good-soft)', 'var(--surface)'];
    const diem = (goc, r) => { const a = (goc - 90) * Math.PI / 180; return (200 + r * Math.cos(a)).toFixed(1) + ' ' + (200 + r * Math.sin(a)).toFixed(1); };
    const chu = n <= 16 ? 17 : n <= 30 ? 15 : 12;
    san.innerHTML = `<div class="tro-vong"><svg viewBox="0 0 400 400" aria-hidden="true"><g>${ds.map((h, i) => {
      const giua = (i + .5) * buoc, nhan = n <= 16 ? tenGoi(h) : h.stt ?? tenGoi(h);
      return `<path d="M200 200 L${diem(i * buoc, 192)} A192 192 0 ${buoc > 180 ? 1 : 0} 1 ${diem((i + 1) * buoc, 192)} Z" style="fill:${mau[(i + (i === n - 1 && n % 4 === 1 ? 1 : 0)) % 4]}"/>
        <text transform="rotate(${giua - 90} 200 200) translate(382 ${200 + chu / 3})" text-anchor="end" style="font-size:${chu}px">${esc(nhan)}</text>`; }).join('')}</g>
      <circle cx="200" cy="200" r="26" class="tro-truc"/><path d="M200 34 L184 2 L216 2 Z" class="tro-kim"/></svg><div class="tro-doc"></div></div>`;
    const g = san.querySelector('g'), doc = san.querySelector('.tro-doc'), dich = 360 * 5 + 360 - (w + .5) * buoc + (Math.random() - .5) * buoc * .7;
    troChay(g, 3600, t => {
      const q = dich * (1 - (1 - t) ** 3);
      g.setAttribute('transform', `rotate(${q} 200 200)`);
      const h = ds[Math.floor(((360 - q % 360) % 360) / buoc) % n];
      doc.textContent = (h.stt != null ? h.stt + '. ' : '') + h.ten;
    }, het);
  } },
  { ma: 'the', bieu: '🃏', ten: 'Lật thẻ', tuBam: true, choi(san, { ds, em }, het) {
    const n = Math.min(ds.length, 12);
    san.innerHTML = `<div class="tro-the-hop"><p class="muted">Mời một bạn chọn thẻ.</p><div class="tro-the">${Array.from({ length: n }, (_, i) =>
      `<button type="button" class="tro-mot" style="--i:${i}" aria-label="Thẻ ${i + 1}"><span class="up num">${i + 1}</span><span class="ngua">${esc(em.ten)}</span></button>`).join('')}</div></div>`;
    let xong = false;
    san.querySelectorAll('.tro-mot').forEach(x => x.onclick = () => { if (xong) return; xong = true; x.classList.add('lat'); troHen(het, itChuyenDong() ? 600 : 1400); });
  } },
  { ma: 'dua', bieu: '🏁', ten: 'Đua thú', choi(san, { ds, em }, het) {
    const tay = nhomChoi(ds, em, 6), thu = CHAM.shuffle(['meo', 'cun', 'cu', 'cao', 'tho', 'voi']);
    san.innerHTML = `<div class="tro-dua">${tay.map((h, i) => `<div class="tro-lan"><span class="ten">${h.stt != null ? h.stt + '. ' : ''}${esc(tenGoi(h))}</span><div class="duong"><span class="thu">${petSVG(thu[i], 'idle')}</span></div></div>`).join('')}</div>`;
    const thus = [...san.querySelectorAll('.thu')], lans = [...san.querySelectorAll('.tro-lan')];
    /* mỗi con một nhịp riêng; con của em trúng về đích đúng lúc hết giờ, các con khác dừng cách đích một đoạn */
    const nhip = tay.map(h => ({ dich: h.id === em.id ? 1 : .6 + Math.random() * .32, a: .03 + Math.random() * .06, f: 2 + Math.random() * 3 }));
    troChay(thus[0], 3800, t => {
      thus.forEach((o, i) => { const c = nhip[i], p = Math.max(0, Math.min(c.dich, c.dich * t + c.a * Math.sin(t * Math.PI * c.f) * (1 - t))); o.style.left = p * 100 + '%'; });
      if (t === 1) tay.forEach((h, i) => { if (h.id === em.id) { lans[i].classList.add('thang'); thus[i].innerHTML = petSVG(thu[i], 'happy'); } });
    }, het);
  } },
  { ma: 'bom', bieu: '💣', ten: 'Chuyền bom', choi(san, { ds, em }, het) {
    const tay = nhomChoi(ds, em, 12), w = tay.findIndex(h => h.id === em.id);
    san.innerHTML = `<div class="tro-bom">${tay.map(h => `<span class="tro-nguoi"><b class="num">${h.stt ?? '–'}</b> ${esc(tenGoi(h))}<i aria-hidden="true">💣</i></span>`).join('')}</div>`;
    const o = [...san.querySelectorAll('.tro-nguoi')], SO = 22, duong = [w];
    while (duong.length < SO) { let k = ngauNhien(tay.length); if (tay.length > 1 && k === duong[0]) k = (k + 1) % tay.length; duong.unshift(k); }   // xếp ngược từ em trúng
    let i = 0;
    const buoc = () => {
      if (!o[0].isConnected) return;
      o.forEach((x, k) => x.classList.toggle('cam', k === duong[i]));
      if (++i < duong.length) return troHen(buoc, 70 + i * i * 0.55);
      troHen(() => { o[w].classList.add('no'); o[w].querySelector('i').textContent = '💥'; troHen(het, 900); }, 500);
    };
    buoc();
  } },
  { ma: 'hop', bieu: '🎁', ten: 'Đập hộp quà', tuBam: true, choi(san, { ds, em }, het) {
    const n = Math.min(9, Math.max(3, ds.length));
    san.innerHTML = `<div class="tro-the-hop"><p class="muted">Mời một bạn chọn hộp quà để đập.</p><div class="tro-qua">${Array.from({ length: n }, (_, i) =>
      `<button type="button" class="tro-hopqua" style="--i:${i}" aria-label="Hộp quà ${i + 1}"><span class="qua" aria-hidden="true">🎁</span><b class="num">${i + 1}</b></button>`).join('')}</div></div>`;
    let xong = false;
    san.querySelectorAll('.tro-hopqua').forEach(x => x.onclick = () => {
      if (xong) return; xong = true; const it = itChuyenDong();
      x.parentNode.classList.add('da-chon'); x.classList.add('rung');
      troHen(() => {
        x.classList.remove('rung'); x.classList.add('no'); x.removeAttribute('aria-label');
        x.innerHTML = `<span class="phao" aria-hidden="true">🎉</span><span class="ten">${esc(em.ten)}</span>`;
        troHen(het, it ? 600 : 1500);
      }, it ? 0 : 600);
    });
  } },
  { ma: 'gap', bieu: '🕹️', ten: 'Gắp thú', choi(san, { ds, em }, het) {
    const tay = nhomChoi(ds, em, matchMedia('(max-width: 640px)').matches ? 5 : 7), n = tay.length, w = tay.findIndex(h => h.id === em.id);
    san.innerHTML = `<div class="tro-gap" style="--n:${n}"><div class="ray"></div><div class="can"><i class="day"></i><span class="kep" aria-hidden="true"><svg viewBox="0 0 60 40"><path d="M30 0 V10 M12 38 Q4 20 18 12 H42 Q56 20 48 38" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span></div>
      <div class="bong-hang">${tay.map((h, i) => `<div class="bong m${i % 4}"><span>${h.stt != null ? `<b class="num">${h.stt}</b>` : ''}${esc(tenGoi(h))}</span></div>`).join('')}</div></div>`;
    const can = san.querySelector('.can'), bong = san.querySelectorAll('.bong')[w], dich = (w + .5) / n, NGAN = 14, DAI = 146;
    const muot = t => t * t * (3 - 2 * t);
    troChay(can, 4600, t => {
      /* 0 → .62: chạy qua lại rồi dừng trên quả bóng của em; .62 → .8: thả cần; .8 → 1: kéo bóng lên */
      const a = Math.min(1, t / .62), lac = .5 + .42 * Math.sin(a * Math.PI * 5);
      can.style.left = (lac + (dich - lac) * muot(Math.max(0, (a - .55) / .45))) * 100 + '%';
      const tha = muot(Math.max(0, Math.min(1, (t - .62) / .18))), keo = muot(Math.max(0, (t - .8) / .2)), dai = NGAN + (DAI - NGAN) * tha * (1 - keo * .8);
      can.style.setProperty('--dai', dai + 'px');
      if (keo > 0) { bong.classList.add('duoc'); bong.style.transform = `translateY(${-(DAI - dai)}px)`; }
    }, het);
  } },
  { ma: 'so', bieu: '🔢', ten: 'Số may mắn', choi(san, { ds, em }, het) {
    const co = ds.filter(h => h.stt != null), lay = () => co.length ? co[ngauNhien(co.length)].stt : ds[ngauNhien(ds.length)].ten;
    san.innerHTML = `<div class="tro-so"><span class="xx" aria-hidden="true">🎲</span><div class="o num"></div><p class="ten"> </p></div>`;
    const o = san.querySelector('.o'), ten = san.querySelector('.ten'), xx = san.querySelector('.xx'); let k = 0;
    const buoc = () => {
      if (!o.isConnected) return;
      if (++k > 24) {
        o.textContent = em.stt ?? '★'; o.classList.add('trung'); xx.classList.add('dung');
        ten.textContent = (em.stt != null ? 'Số ' + em.stt + ' là ' : '') + em.ten;
        return troHen(het, 1600);
      }
      o.textContent = lay(); troHen(buoc, 50 + k * k * 0.55);
    };
    buoc();
  } },
  { ma: 'chidinh', bieu: '👉', ten: 'Bạn chỉ định bạn', tuBam: true, choi(san, { ds, em, truoc }, het) {
    const n = Math.min(9, Math.max(3, ds.length));
    san.innerHTML = `<div class="tro-the-hop"><p class="tro-moi">${truoc ? `Mời <b>${esc(truoc.ten)}</b> chọn một ô bí mật cho bạn tiếp theo.` : 'Mời một bạn chọn một ô bí mật.'}</p><div class="tro-the bimat">${Array.from({ length: n }, (_, i) =>
      `<button type="button" class="tro-mot" style="--i:${i}" aria-label="Ô bí mật ${i + 1}"><span class="up">❓</span><span class="ngua">${esc(em.ten)}</span></button>`).join('')}</div></div>`;
    let xong = false;
    san.querySelectorAll('.tro-mot').forEach(x => x.onclick = () => { if (xong) return; xong = true; x.parentNode.classList.add('da-chon'); x.classList.add('lat'); troHen(het, itChuyenDong() ? 600 : 1500); });
  } },
];

function dhDongGame() { troDung(); document.querySelector('.dh-game')?.remove(); document.body.style.overflow = ''; }
function dhMoGame(lop) {
  dhDongGame(); gdBaoDong(); document.body.style.overflow = 'hidden';
  const truoc = TRO_CHON.some(t => t.ma === dhDoc('tro', '')) ? dhDoc('tro', '') : 'ngau';
  document.body.insertAdjacentHTML('beforeend', `<div class="dh-game" role="dialog" aria-modal="true" aria-label="Chọn học sinh theo game"><div class="dh-game-hop">
    <div class="dh-game-dau"><b>Chọn theo Game · Lớp ${esc(lop)}</b><button type="button" class="linkbtn" data-g="dong">✕ Đóng</button></div>
    <div class="dh-tro">${TRO_CHON.map(t => `<button type="button" class="btn ${t.ma === truoc ? 'btn-primary' : 'btn-ghost'}" data-tro="${t.ma}">${t.bieu} ${t.ten}</button>`).join('')}</div>
    <div class="dh-san" aria-live="polite"><p class="muted">Bấm vào một trò chơi để chọn học sinh.</p></div><div class="mc-chan dh-game-chan"></div></div></div>`);
  const g = document.querySelector('.dh-game'), san = g.querySelector('.dh-san'), chan = g.querySelector('.dh-game-chan'), nutTro = [...g.querySelectorAll('[data-tro]')];
  const dong = () => { dhDongGame(); gdVe(); };
  g.querySelector('[data-g="dong"]').onclick = dong;
  g.onkeydown = e => { if (e.key === 'Escape') dong(); };
  const choi = tro => {
    troDung(); dhLuu('tro', tro.ma);
    nutTro.forEach(x => { const c = x.dataset.tro === tro.ma; x.classList.toggle('btn-primary', c); x.classList.toggle('btn-ghost', !c); });
    const b = buoi(lop), coMat = dsLop(lop).filter(h => !b.vang.includes(h.id)), ds = coMat.filter(h => !b.goi.includes(h.id));
    chan.innerHTML = '';
    if (!ds.length) {
      san.innerHTML = `<p>${coMat.length ? 'Đã gọi hết lớp.' : 'Không còn em nào có mặt.'}</p>`;
      if (coMat.length) { chan.innerHTML = '<button type="button" class="btn btn-primary btn-lg">Gọi lại từ đầu</button>'; chan.firstChild.onclick = () => { const x = buoi(lop); x.goi = []; luuBuoi(lop, x); choi(tro); }; }
      return;
    }
    const coDiem = new Set((dhDiem[lop] || []).map(d => d.hs_id)), uu = ds.filter(h => !coDiem.has(h.id)), nguon = uu.length ? uu : ds;
    const em = nguon[ngauNhien(nguon.length)];
    let daXong = false;
    const het = () => {
      if (daXong || !g.isConnected) return; daXong = true; troDung();
      const x = buoi(lop); if (!x.goi.includes(em.id)) x.goi.push(em.id); luuBuoi(lop, x);
      san.innerHTML = `<div class="tro-trung"><span class="muted">${em.stt != null ? 'Số thứ tự ' + em.stt : 'Mời em'}</span><div class="mc-quay xong">${esc(em.ten)}</div></div>`;
      const inBai = gdTrongBai();
      chan.innerHTML = `<button type="button" class="btn btn-lg ${inBai ? 'btn-ghost' : 'btn-primary'}" data-g="cham">Chấm điểm</button><button type="button" class="btn btn-lg ${inBai ? 'btn-primary' : 'btn-ghost'}" data-g="bai">Làm bài trên màn chiếu</button><button type="button" class="btn btn-ghost" data-g="vang">Em vắng</button>`;
      chan.querySelector('[data-g="cham"]').onclick = () => { dong(); gdMoBang([em.id], lop); };
      chan.querySelector('[data-g="bai"]').onclick = () => { dong(); gdLamBai(em.id, lop); };
      chan.querySelector('[data-g="vang"]').onclick = () => { const y = buoi(lop); y.goi = y.goi.filter(i => i !== em.id); luuBuoi(lop, y); dhDoiVang(lop, em.id); toast('Đã đánh dấu ' + em.ten + ' vắng.'); choi(tro); };
      chan.querySelector(`[data-g="${inBai ? 'bai' : 'cham'}"]`).focus();
    };
    if (ds.length < 2 || (itChuyenDong() && !tro.tuBam)) return het();
    chan.innerHTML = '<button type="button" class="linkbtn" data-g="qua">Bỏ qua ⏭</button>';
    chan.firstChild.onclick = het;
    tro.choi(san, { ds, em, truoc: dsLop(lop).find(h => h.id === b.goi[b.goi.length - 1]) }, het);
  };
  nutTro.forEach(x => x.onclick = () => choi(TRO_CHON.find(t => t.ma === x.dataset.tro)));
  nutTro.find(x => x.dataset.tro === truoc).focus();
}
