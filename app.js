/* Ôn tập HK1: nộp bài rồi thì khoá, muốn sửa phải làm lại cả đề. Điểm lưu trên trình duyệt của máy. */
const HIEN_DAP_AN = true;            // đổi thành false nếu chỉ muốn báo câu đúng/sai, không lộ đáp án
const SO_CAU = 20, SO_CAU_DS = 2;    // đề ôn tập: 20 câu trắc nghiệm (Tin 9 thêm 2 câu đúng/sai)
const KHONG_BOC = ['9-40','9-48'];   // câu còn tranh cãi: chỉ có trong đề chủ đề
const TRUNG = [['9-7','9-36'],['9-9','9-16'],['9-10','9-38'],['9-24','9-35']];
const TEN_KHOI = {'8':'Tin học 8','9':'Tin học 9','8r':'Tin học 8 · đề rút gọn'};

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('othk1:'+k)) ?? d; } catch(e) { return d; } };
const save = (k, v) => { try { localStorage.setItem('othk1:'+k, JSON.stringify(v)); } catch(e) { toast('Máy không lưu được. Hãy gọi thầy chấm ngay khi nộp.'); } };
const shuffle = a => { a = [...a]; for (let i = a.length-1; i > 0; i--) { const j = Math.random()*(i+1)|0; [a[i],a[j]] = [a[j],a[i]]; } return a; };
const so = n => n.toLocaleString('vi-VN', {maximumFractionDigits:2});
const gio = t => new Date(t).toLocaleString('vi-VN', {hour:'2-digit', minute:'2-digit', day:'2-digit', month:'2-digit'});

let me = load('me', null), view = 'home', de = null;
const key = x => `${me.ten.toLowerCase()}|${me.lop.toLowerCase()}|${me.khoi}|${x}`;
const cau = id => CAU[me.khoi].find(q => q.id === id);
const danhSachDe = () => [
  ...CHUDE[me.khoi].map((c,i) => ({id:'cd-'+c.g, ten:c.ten, nhan:'Chủ đề '+(i+1), g:c.g})),
  {id:'ot1', ten:'Đề ôn tập 1', nhan:'Tổng hợp'},
  {id:'ot2', ten:'Đề ôn tập 2', nhan:'Tổng hợp'}
];
const tenDe = id => danhSachDe().find(d => d.id === id).ten;

/* Lấy n câu, rải đều theo chủ đề; ưu tiên câu không nằm trong "tranh" (đề ôn tập kia); không lấy cả cặp câu trùng */
function boc(pool, n, tranh) {
  const nhom = {};
  shuffle(pool).sort((a,b) => tranh.has(a.id) - tranh.has(b.id)).forEach(q => (nhom[q.g] ??= []).push(q));
  const out = [], co = new Set(), ds = shuffle(Object.values(nhom));
  while (out.length < n && ds.some(x => x.length)) {
    for (const x of ds) {
      if (out.length >= n) break;
      const q = x.shift();
      if (!q || TRUNG.some(c => c.includes(q.id) && c.some(i => co.has(i)))) continue;
      out.push(q); co.add(q.id);
    }
  }
  return shuffle(out);
}
function taoLuot(id) {
  let qs;
  if (id.startsWith('cd-')) {
    qs = shuffle(CAU[me.khoi].filter(q => q.g === id.slice(3)));
    qs.sort((a,b) => (a.t === 'tf') - (b.t === 'tf'));
  } else {
    const kia = load(key(id === 'ot1' ? 'ot2' : 'ot1'), null);
    const tranh = new Set(kia ? kia.cau.map(c => c.id) : []);
    const pool = CAU[me.khoi].filter(q => !KHONG_BOC.includes(q.id));
    qs = [...boc(pool.filter(q => q.t !== 'tf'), SO_CAU, tranh), ...boc(pool.filter(q => q.t === 'tf'), SO_CAU_DS, tranh)];
  }
  return {cau: qs.map(q => {
    const thuTu = q.o.map((_,i) => i);
    const coDinh = q.t === 'tf' || q.o.some(s => /tất cả|cả 3|cả ba/i.test(s));
    return {id:q.id, o: coDinh ? thuTu : shuffle(thuTu)};
  }), tl:{}, xong:null};
}
const daLam = (q, r) => q.t === 'mc' ? r != null : q.t === 'multi' ? !!r?.length : !!r && q.o.every((_,i) => r[i] != null);
function chamCau(q, r) {            // trả về phần điểm đạt được, từ 0 đến 1
  if (q.t === 'mc') return r === q.a ? 1 : 0;
  if (q.t === 'multi') return r && r.length === q.a.length && q.a.every(i => r.includes(i)) ? 1 : 0;
  const dung = q.a.filter((v,i) => r && r[i] === v).length;
  return [0, .1, .25, .5, 1][dung];
}
function cham(luot) {
  let diem = 0, tong = 0, dung = 0;
  luot.cau.forEach(c => {
    const q = cau(c.id), w = q.t === 'tf' ? 2.5 : 1, p = chamCau(q, luot.tl[c.id]);
    diem += p*w; tong += w; if (p === 1) dung++;
  });
  return {diem: Math.round(diem/tong*1000)/100, dung, tong: luot.cau.length};
}

/* ---------- Các màn ---------- */
function ve() {
  document.querySelectorAll('.tlink').forEach(a => a.classList.toggle('on', a.dataset.v === (view === 'de' || view === 'diem' ? 'home' : view)));
  $('#nav').hidden = !me; $('#menuBtn').hidden = !me;
  $('#thanh').innerHTML = '';
  if (!me) return veChao();
  if (view === 'kt') return veKienThuc();
  if (view === 'de') return veDe();
  veNha();
}
function veChao() {
  $('#view').innerHTML = `
  <div class="stack"><span class="kick">Cuối học kì I · năm học 2026–2027</span><h1>Ôn tập Tin học</h1>
    <p class="lede">Nhập họ tên, lớp và chọn khối để vào đúng đề cương.</p></div>
  <form class="card" id="chao" style="width:100%">
    <div class="field"><label for="ten">Họ và tên</label><input id="ten" maxlength="60" autocomplete="off"></div>
    <div class="field"><label for="lop">Lớp</label><input id="lop" maxlength="8" placeholder="8A3" autocomplete="off"></div>
    <div class="field"><label for="khoi">Đề cương</label><select id="khoi" class="input">
      ${Object.entries(TEN_KHOI).map(([k,v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <button class="btn btn-primary" type="submit">Vào ôn tập</button>
  </form>`;
  $('#chao').onsubmit = e => {
    e.preventDefault();
    const ten = $('#ten').value.trim().replace(/\s+/g,' '), lop = $('#lop').value.trim().toUpperCase();
    if (!ten || !lop) return toast('Em nhập đủ họ tên và lớp nhé.');
    me = {ten, lop, khoi:$('#khoi').value}; save('me', me); view = 'home'; ve();
  };
}
function veNha() {
  const ds = danhSachDe();
  $('#view').innerHTML = `
  <div class="row" style="justify-content:space-between;width:100%">
    <div class="stack" style="gap:4px"><span class="kick">${TEN_KHOI[me.khoi]}</span><h1>${esc(me.ten)} · ${esc(me.lop)}</h1></div>
    <button class="linkbtn" id="doi">Đổi học sinh</button>
  </div>
  <div class="banner" style="width:100%"><b>Cách làm</b>Làm xong bấm Nộp bài. Đã nộp thì không sửa được từng câu, muốn làm lại phải làm lại cả đề.</div>
  <div class="grid" style="width:100%">${ds.map(d => {
    const l = load(key(d.id), null), ls = load(key(d.id+':ls'), []);
    const tt = l && !l.xong ? '<span class="pill">Đang làm</span>' : ls.length ? `<span class="pill ok">${so(ls.at(-1).diem)} điểm</span>` : '';
    return `<button class="card card-link stack de-card" data-de="${d.id}"><span class="kick">${d.nhan}</span><h3>${esc(d.ten)}</h3>
      <span class="muted">${d.g ? CAU[me.khoi].filter(q => q.g === d.g).length + ' câu' : 'Câu hỏi ngẫu nhiên'}</span>${tt}</button>`;
  }).join('')}</div>
  <h2>Bảng điểm trên máy này</h2>
  ${bangDiem(ds)}`;
  $('#doi').onclick = () => { me = null; save('me', null); ve(); };
  document.querySelectorAll('[data-de]').forEach(b => b.onclick = () => moDe(b.dataset.de));
}
function bangDiem(ds) {
  const rows = ds.map(d => ({d, ls:load(key(d.id+':ls'), [])})).filter(x => x.ls.length);
  if (!rows.length) return '<p class="muted">Chưa nộp đề nào.</p>';
  return `<div class="table-wrap" style="width:100%"><table class="table"><thead><tr><th>Đề</th><th>Số lần</th><th>Lần đầu</th><th>Gần nhất</th><th>Cao nhất</th><th>Nộp lúc</th></tr></thead><tbody>
  ${rows.map(({d,ls}) => `<tr><td>${esc(d.ten)}</td><td class="num">${ls.length}</td><td class="num">${so(ls[0].diem)}</td><td class="num">${so(ls.at(-1).diem)}</td><td class="num">${so(Math.max(...ls.map(x => x.diem)))}</td><td class="num">${gio(ls.at(-1).t)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function moDe(id) {
  de = id; view = 'de';
  const l = load(key(id), null);
  if (!l || !l.cau.every(c => cau(c.id))) save(key(id), taoLuot(id));
  ve(); scrollTo(0,0);
}
function veDe() {
  const l = load(key(de), null), x = l.xong;
  const dem = () => l.cau.filter(c => daLam(cau(c.id), l.tl[c.id])).length;
  $('#view').innerHTML = `
  <div class="stack" style="gap:4px"><span class="kick">${esc(me.ten)} · ${esc(me.lop)} · ${TEN_KHOI[me.khoi]}</span><h1>${esc(tenDe(de))}</h1></div>
  ${x ? `<div class="card card-dark stack ketqua"><span class="kick">Kết quả lần ${x.lan} · nộp ${gio(x.t)}</span>
      <b class="diem num">${so(x.diem)}<small>/10</small></b><p>Đúng hoàn toàn ${x.dung}/${x.tong} câu. Em giữ màn hình này để thầy chấm.</p></div>` : ''}
  ${l.cau.map((c,i) => theCau(cau(c.id), c, l.tl[c.id], i, !!x)).join('')}`;
  $('#thanh').innerHTML = `<div class="pnav"><button class="linkbtn" id="ve">← Danh sách đề</button><span class="grow"></span>
    ${x ? '<button class="btn btn-primary" id="lai">Làm lại cả đề</button>'
        : `<span class="muted num" id="dem">${dem()}/${l.cau.length} câu</span><button class="btn btn-primary" id="nop">Nộp bài</button>`}</div>`;
  $('#ve').onclick = () => { view = 'home'; ve(); scrollTo(0,0); };
  if (x) { $('#lai').onclick = () => { save(key(de), taoLuot(de)); ve(); scrollTo(0,0); }; return; }
  $('#nop').onclick = () => {
    const thieu = l.cau.length - dem();
    $('#hoi-text').textContent = (thieu ? `Còn ${thieu} câu chưa làm xong. ` : '') + 'Nộp rồi sẽ không sửa được.';
    openModal('hoi');
  };
  $('#nopthat').onclick = () => {
    closeModal('hoi');
    const ls = load(key(de+':ls'), []), kq = {...cham(l), t:Date.now(), lan:ls.length+1};
    l.xong = kq; save(key(de), l); save(key(de+':ls'), [...ls, kq]); ve(); scrollTo(0,0);
  };
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
    const q = cau(b.dataset.q), v = +b.dataset.v;
    if (q.t === 'mc') l.tl[q.id] = v;
    else if (q.t === 'multi') { const s = new Set(l.tl[q.id]); s.has(v) ? s.delete(v) : s.add(v); l.tl[q.id] = [...s]; }
    else (l.tl[q.id] ??= {})[v] = b.dataset.d === '1';
    save(key(de), l);
    const the = b.closest('.cau');
    the.querySelectorAll('[data-q]').forEach(n => {
      const i = +n.dataset.v, r = l.tl[q.id];
      const on = q.t === 'mc' ? r === i : q.t === 'multi' ? r.includes(i) : r?.[i] === (n.dataset.d === '1');
      n.classList.toggle('on', on); n.setAttribute('aria-pressed', on);
    });
    $('#dem').textContent = `${dem()}/${l.cau.length} câu`;
  });
}
function theCau(q, c, r, i, khoa) {
  const p = khoa ? chamCau(q, r) : 0;
  const dau = khoa ? `<span class="pill ${p === 1 ? 'ok' : 'no'}">${p === 1 ? 'Đúng' : daLam(q, r) ? 'Chưa đúng' : 'Chưa làm xong'}</span>` : '';
  let than;
  if (q.t === 'tf') {
    than = c.o.map(k => {
      const nut = (d, chu) => {
        const chon = r?.[k] === d;
        let cls = chon ? 'on' : '';
        if (khoa) cls = chon ? (d === q.a[k] ? 'good' : 'bad') : (HIEN_DAP_AN && d === q.a[k] ? 'missed' : '');
        return `<button type="button" class="opt ds ${cls} ${khoa ? 'locked' : ''}" ${khoa ? 'disabled' : `data-q="${q.id}" data-v="${k}" data-d="${+d}"`} aria-pressed="${chon}">${chu}</button>`;
      };
      return `<div class="yds"><span>${'abcd'[k]}) ${esc(q.o[k])}</span><span class="row">${nut(true,'Đúng')}${nut(false,'Sai')}</span></div>`;
    }).join('');
  } else {
    than = '<div class="opts">' + c.o.map((k,j) => {
      const chon = q.t === 'mc' ? r === k : !!r?.includes(k), dung = q.t === 'mc' ? q.a === k : q.a.includes(k);
      let cls = chon ? 'on' : '';
      if (khoa) cls = chon ? (HIEN_DAP_AN || p === 1 ? (dung ? 'good' : 'bad') : 'on') : (HIEN_DAP_AN && dung ? 'missed' : '');
      return `<button type="button" class="opt ${q.t === 'multi' ? 'multi' : ''} ${cls} ${khoa ? 'locked' : ''}" ${khoa ? 'disabled' : `data-q="${q.id}" data-v="${k}"`} aria-pressed="${chon}">
        <span class="mark"></span><span>${'ABCD'[j]}. ${q.oimg ? `<img class="anh-chon" src="${q.oimg[k]}" alt="Hình ${'ABCD'[j]}">` : esc(q.o[k])}</span></button>`;
    }).join('') + '</div>';
  }
  return `<article class="card stack cau"><div class="row"><span class="kick">Câu ${i+1}</span><span class="muted">Đề cương: ${q.label}</span>${dau}</div>
    <p class="hoi">${esc(q.q)}</p>
    ${q.img ? `<img class="anh" src="${q.img}" alt="Hình của câu hỏi">` : ''}
    ${q.table ? `<div class="table-wrap"><table class="table">${q.table.map((h,n) => `<tr>${h.map(o => n ? `<td>${esc(o)}</td>` : `<th>${esc(o)}</th>`).join('')}</tr>`).join('')}</table></div>` : ''}
    ${than}</article>`;
}
function veKienThuc() {
  $('#view').innerHTML = `<div class="stack"><span class="kick">${TEN_KHOI[me.khoi]}</span><h1>Kiến thức cần nhớ</h1></div>
  ${CHUDE[me.khoi].map(c => `<details class="card kt"><summary><h3>${esc(c.ten)}</h3></summary><ul>${c.y.map(y => `<li>${esc(y)}</li>`).join('')}</ul></details>`).join('')}
  ${me.khoi !== '9' ? `<h2>Tự luận</h2>${TULUAN.map((t,i) => `<details class="card kt"><summary><b>Câu ${i+1}.</b> ${esc(t.q)}</summary><p><b>Gợi ý trả lời:</b> ${esc(t.a)}</p></details>`).join('')}` : ''}`;
}
document.querySelectorAll('.tlink').forEach(a => a.onclick = e => {
  e.preventDefault(); view = a.dataset.v; document.body.classList.remove('menu-open'); ve(); scrollTo(0,0);
});
if (me && !CAU[me.khoi]) me = null;
ve();
