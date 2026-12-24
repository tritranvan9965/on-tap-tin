/* Sân khấu Thầy & Trò (chép từ web Luyện thi GENAI, gọn lại thành một khối độc lập).
   Thầy: đầu là sticker ảnh của thầy (img/thay_<tư thế>.webp), thân hoạt hình áo vest xanh, cầm gậy bóng chày.
   Trò: nhân vật học sinh đã chọn (heroSVG) + thú cưng (petSVG). Đúng: Thầy ăn mừng. Sai: Thầy chạy sang vụt BONK rồi chạy về.
   Cần: nhanvat.js (heroSVG, petSVG, petPoseOf, PETS) và san_khau.css. Không phụ thuộc game.js.

   Cách dùng trong màn làm bài:
     SanKhau.set(khoá, câu, 'q')            // đầu mỗi câu (khoá khác lần trước thì mới đặt lại cảnh)
     wrap.appendChild(SanKhau.el(hero, pet, ten))   // dựng sân khấu vào trang (ten = tên gọi trong lời thoại; nhãn dưới Trò lấy ME.ten)
     SanKhau.tick(true)                      // gọi mỗi ~100ms khi đang chờ trả lời (Thầy nói lung tung, nhắc bài)
     SanKhau.hurry()                         // còn <= 5 giây
     SanKhau.react({ ok, streak, fast, timeout, late, lost })   // sau khi chốt câu
     SanKhau.end(khoá, phầnTrăm)             // màn kết quả
   Bật / tắt: SanKhau.bat(true|false), SanKhau.dangBat(). */
const SanKhau = (() => {
  const $ = s => document.querySelector(s);
  const KHOA = 'sankhau:bat';
  const dangBat = () => { try { return localStorage.getItem(KHOA) !== '0'; } catch (e) { return true; } };
  const bat = v => { try { localStorage.setItem(KHOA, v ? '1' : '0'); } catch (e) {} document.body.classList.toggle('has-stage', !!v && !!$('#gstage')); };
  const pick = a => a[Math.random() * a.length | 0];
  const sline = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w || 2.8}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const THAY_IMG = Object.fromEntries(['idle', 'raise', 'swing', 'cheer', 'comfort'].map(p => [p, `img/thay_${p}.webp`]));
  const HAMMER = `<path d="M-3 2 L-3.6 -22 Q-7.5 -44 -8.5 -62 Q-8.5 -71 0 -71 Q8.5 -71 8.5 -62 Q7.5 -44 3.6 -22 L3 2Z" fill="#E8B07A" stroke="#A86B3C" stroke-width="1.6" stroke-linejoin="round"/>`
    + `<path d="M-4.5 -58 Q0 -60 4.5 -58" fill="none" stroke="#C98C55" stroke-width="1.4"/><rect x="-3.8" y="-14" width="7.6" height="15" rx="2" fill="#2F2F38"/><ellipse cx="0" cy="3" rx="5.5" ry="2.6" fill="#A86B3C"/>`;
  function thaySVG(pose) {
    const T = { idle: { a: ['M40 92 Q30 106 34 118', 'M80 92 Q92 104 92 114'], h: 'translate(92 114) rotate(16)', d: '' },
      raise: { a: ['M40 92 Q30 106 34 118', 'M80 92 Q100 70 96 42'], h: 'translate(96 42) rotate(-12)', d: 'rotate(-5 60 82)' },
      swing: { a: ['M40 92 Q30 106 34 118', 'M80 92 Q56 86 30 78'], h: 'translate(30 78) rotate(-68)', d: 'rotate(-9 60 82)' },
      cheer: { a: ['M40 92 Q24 70 22 46', 'M80 92 Q96 70 98 46'], d: 'translate(0 -3)' },
      comfort: { a: ['M40 92 Q22 98 8 88', 'M80 92 Q90 106 86 118'], d: 'rotate(5 60 82)' } }[pose] || { a: ['M40 92 Q30 106 34 118', 'M80 92 Q90 106 86 118'], d: '' };
    const img = THAY_IMG[pose] || THAY_IMG.idle;
    return `<svg viewBox="0 0 120 124" aria-hidden="true" style="overflow:visible"><g transform="translate(120 0) scale(-1 1)">`
      + `<g transform="${T.d}"><image href="${img}" x="28" y="4" width="64" height="94" preserveAspectRatio="xMidYMax meet"/></g>`
      + `<path d="M33 94 Q33 82 46 80 L74 80 Q87 82 87 94 L87 124 L33 124Z" fill="#1F2A44"/>`
      + `<path d="M48 80 L60 98 L72 80 L66 78 L60 86 L54 78Z" fill="#F7F5F0"/>`
      + `<path d="M48 80 L58 100 L44 94Z M72 80 L62 100 L76 94Z" fill="#2B3A5C"/>`
      + sline(T.a[0], '#1F2A44', 10) + sline(T.a[1], '#1F2A44', 10)
      + (T.h ? `<g transform="${T.h}">${HAMMER}</g>` : '') + `</g></svg>`;
  }

  /* Câu thoại: lời Thầy nhắc bài theo dạng câu, vài câu đùa, lời Trò. {ten} = tên gọi của học sinh. */
  const LINES = {
    hint: q => q.t === 'multi' ? ['Nhớ chọn đủ các đáp án đúng nhé!', 'Câu này có nhiều đáp án đúng đấy.']
      : q.t === 'tf' ? ['Xét từng ý một nhé!', 'Mỗi ý đọc thật kỹ!'] : ['Chỉ có 1 đáp án đúng thôi!', 'Loại trừ dần nhé!'],
    idle: ['Đọc kỹ từ khóa!', 'Bình tĩnh, còn thời gian mà.', 'Thầy đang nhìn đấy 👀', 'Loại trừ đáp án sai trước nhé.', 'Nghĩ kỹ rồi hẵng chốt!', '{ten} làm được mà!'],
    troThink: ['Hừm…', 'Để em nghĩ…', 'Câu này quen quen…', 'Chắc là cái này…', 'Ơ…'],
    troStart: ['Bài này dễ quá!', 'Khó quá thầy ơi 😭', 'Để em nghĩ đã…', 'Hừm…', 'Câu này em thấy rồi!', 'Ôi, đọc dài ghê…'],
    meme: ['Tập trung đi, đừng nhìn thầy!', 'Thầy đi pha cà phê đây ☕', 'Ê, đáp án C trông đẹp ghê', 'Thầy vừa thấy ai đó bấm bừa đó nha 👀', 'Làm đúng thì thầy mời trà sữa… trong mơ 🧋',
      'Nhớ uống nước nha, não cần nước 💧', 'Thầy đang nhịn cười, đừng làm thầy cười!', 'Thầy đoán em đang nghĩ về bữa trưa 🍜', 'Bí quá thì hít thở sâu ba cái nào',
      'Không được hỏi bạn bên cạnh nha! 🤫', 'Thầy cá em làm được, cược một ly trà đá!', 'Gậy hôm nay ăn chay, chưa đánh ai 🏏', 'Đừng nhìn đồng hồ, nhìn đề đi!',
      'Tin thầy đi, câu này không có bẫy… chắc vậy', 'Em mà đúng là thầy nhảy tưng bừng luôn', 'Thầy kể chuyện cười nhé? Thôi, làm bài đi!'],
    troReply: ['Thầy đừng làm em phân tâm!', 'Hahaha 🤣', 'Em không nghe đâu!', 'Thầy lầy quá…', 'Em tập trung rồi thầy ơi!', 'Dạ… 😅'],
    troSpont: [['Thầy ơi cho em xin gợi ý!', 'Không có đâu, tự nghĩ đi 😏'], ['Khó quá thầy ơi 😭', 'Cố lên, thầy tin em!'], ['Đáp án C hả thầy?', 'Thầy không nói đâu nha!'],
      ['Em thấy câu này lạ lạ…', 'Đọc kỹ lại từ đầu xem.'], ['Em đói rồi thầy…', 'Làm xong rồi ăn!']],
    troGenius: ['Em là thiên tài 😎', 'Dễ như ăn kẹo!', 'Thầy cất gậy đi là vừa 😏', 'Em bất bại luôn!'],
    troSad: ['Lại sai rồi huhu', 'Hôm nay em xui quá…', 'Em sẽ gỡ lại!', 'Thầy nhẹ tay thôi…'],
    hurry: ['Năm… bốn… ba…', 'Gậy sẵn sàng rồi nhé 😏', 'Nhanh lên {ten}!'],
    troHurry: ['Á á á…', 'Khoan đã thầy ơi!', 'Sắp xong rồi!'],
    ok: ['Chuẩn luôn!', 'Giỏi quá {ten}!', 'Đúng rồi!', 'Tuyệt vời!'],
    troOk: ['Yeah!', 'Dễ ợt!', 'Em biết mà!', 'Hehe!'],
    bad: ['Xem lại giải thích nhé!', 'Sai rồi, đọc lại nào!', 'Câu này phải ôn thêm!'],
    troBad: ['Ui da…', 'Đau quá thầy ơi…', 'Lần sau em không sai nữa!']
  };

  /* Tiếng BONK bằng WebAudio (không cần file âm thanh); lỗi thì thôi. */
  let AC = null;
  function bonkSound() {
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      const tone = (f0, t0, d, type, v, f1) => { const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + t0;
        o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d);
        g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + .02); };
      tone(1400, 0, .05, 'square', .06, 500); tone(320, .05, .3, 'sine', .14, 120);
    } catch (e) {}
  }

  let ST = { key: null, tro: 'idle', thay: 'idle', bub: {}, nextIdle: 0, hurry: null, q: null, t0: 0, lastLine: '', okRun: 0, badRun: 0, hero: 'kai', pet: '', ten: '' };
  const noi = t => String(t).replace(/\{ten\}/g, ST.ten || 'em');

  function set(key, q, mode) {            // đặt trạng thái khi bắt đầu một cảnh mới (gọi TRƯỚC khi dựng sân khấu)
    if (ST.key === key) return;
    const now = Date.now(); ST.key = key; ST.q = q; ST.hurry = null; ST.bub = {}; ST.t0 = now; ST.nextIdle = now + 9000 + Math.random() * 5000;
    const say = (w, t, ms) => { ST.bub[w] = { text: noi(t), until: now + (ms || 3000) }; };
    if (mode === 'ready') { ST.tro = 'happy'; ST.thay = 'idle'; say('thay', 'Sẵn sàng chưa {ten}?'); say('tro', 'Sẵn sàng!'); }
    else if (mode === 'q') { ST.tro = 'think'; ST.thay = 'idle'; say('thay', pick(LINES.hint(q || {})), 3200); say('tro', pick(LINES.troStart), 2400); }
    else { ST.tro = 'idle'; ST.thay = 'idle'; }
  }
  function nodeEl(who, svg, label, extra) {
    const d = document.createElement('div'); d.className = `g-ch ch-${who} p-${ST[who]}`; d.id = 'ch-' + who;
    d.innerHTML = `<span class="g-svg">${svg}</span><small class="g-chn"></small>`; d.querySelector('.g-chn').textContent = label;
    if (extra) d.appendChild(extra); return d;
  }
  function el(hero, pet, ten, nhan) {   // nhan: nhãn dưới Trò (trang GV: ME là giáo viên nên phải truyền tên học sinh)
    if (!dangBat()) { document.body.classList.remove('has-stage'); return null; }
    ST.hero = hero || ST.hero; ST.pet = pet || ''; ST.ten = ten || ST.ten;
    const now = Date.now(), root = document.createElement('div'); root.className = 'g-stage'; root.id = 'gstage';
    const dust = document.createElement('span'); dust.className = 'g-dust'; dust.setAttribute('aria-hidden', 'true'); dust.textContent = '💨';
    root.appendChild(nodeEl('thay', thaySVG(ST.thay), 'Thầy', dust));
    const tenHS = nhan || (typeof ME !== 'undefined' && ME && (ME.ten || '').trim()) || ST.ten;     // nhãn dưới nhân vật = tên học sinh (không phải tên nhân vật)
    const tro = nodeEl('tro', heroSVG(ST.hero, ST.tro), tenHS || (typeof HEROES !== 'undefined' && HEROES[ST.hero]) || 'Trò');
    if (tenHS) tro.querySelector('.g-chn').title = tenHS; root.appendChild(tro);
    if (ST.pet && typeof PETS !== 'undefined' && PETS[ST.pet]) {
      const p = document.createElement('div'); const pp = petPoseOf(ST.tro);
      p.className = 'g-ch ch-pet p-' + pp; p.id = 'ch-pet';
      p.innerHTML = `<span class="g-svg">${petSVG(ST.pet, pp)}</span><small class="g-chn"></small>`; p.querySelector('.g-chn').textContent = PETS[ST.pet]; root.appendChild(p);
    }
    for (const w of ['thay', 'tro']) {
      const b = ST.bub[w], on = b && b.until > now, d = document.createElement('div');
      d.className = 'g-bub b-' + w; d.id = 'bub-' + w; if (!on) d.hidden = true; d.textContent = on ? b.text : ''; root.appendChild(d);
    }
    root.insertAdjacentHTML('beforeend', '<span class="g-bonk" aria-hidden="true">BONK!</span><span class="g-stars-dizzy" aria-hidden="true">★ ★ ★</span>');
    document.body.classList.add('has-stage');
    return root;
  }
  function pose(who, p) {
    ST[who] = p; const n = $('#ch-' + who); if (!n) return;
    n.className = `g-ch ch-${who} p-${p}`;
    n.querySelector('.g-svg').innerHTML = who === 'tro' ? heroSVG(ST.hero, p) : thaySVG(p);
    if (who === 'tro') { const pn = $('#ch-pet'); if (pn && ST.pet) { const pp = petPoseOf(p); pn.className = 'g-ch ch-pet p-' + pp; pn.querySelector('.g-svg').innerHTML = petSVG(ST.pet, pp); } }
  }
  function say(who, text, ms) {
    ST.bub[who] = { text: noi(text), until: Date.now() + (ms || 2800) };
    const b = $('#bub-' + who); if (!b) return;
    b.textContent = ST.bub[who].text; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  }
  function tick(active) {
    if (!dangBat()) return;
    const now = Date.now();
    ['tro', 'thay'].forEach(w => { const b = ST.bub[w], n = $('#bub-' + w); if (n && !n.hidden && (!b || b.until <= now)) n.hidden = true; });
    if (!active || !ST.q || ST.hurry === ST.key) return;
    const busy = ['tro', 'thay'].some(w => { const b = ST.bub[w]; return b && b.until > now; });
    if (ST.tro === 'think' && now - ST.t0 > 14000) { const n = $('#ch-tro'); if (n && !n.classList.contains('sway')) n.classList.add('sway'); }
    if (now > ST.nextIdle) {
      if (busy || ST.thay !== 'idle') { ST.nextIdle = now + 1500; return; }
      ST.nextIdle = now + 8000 + Math.random() * 7000;
      const k = ST.key, live = () => dangBat() && ST.key === k && ST.hurry !== k && ST.thay === 'idle', r = Math.random();
      if (r < .7) {
        let t, n = 0; do { t = Math.random() < .65 ? pick(LINES.meme) : pick(LINES.idle); } while (t === ST.lastLine && ++n < 6);
        ST.lastLine = t; say('thay', t, 3600);
        const tn = $('#ch-thay'); if (tn) { tn.classList.add('fx-tilt'); setTimeout(() => tn.classList.remove('fx-tilt'), 1900); }
        if (Math.random() < .4) setTimeout(() => { if (live() && !(ST.bub.tro && ST.bub.tro.until > Date.now())) say('tro', pick(LINES.troReply), 2400); }, 1700);
      } else if (r < .9) { say('tro', pick(LINES.troThink), 2200); }
      else { const [a, b] = pick(LINES.troSpont); say('tro', a, 2600); setTimeout(() => { if (live()) say('thay', b, 2800); }, 1900); }
    }
  }
  function hurry() {
    if (!dangBat() || ST.hurry === ST.key) return;
    ST.hurry = ST.key; pose('thay', 'raise'); pose('tro', 'worry');
    say('thay', pick(LINES.hurry), 4500); setTimeout(() => say('tro', pick(LINES.troHurry), 2500), 700);
  }
  function react(f) {                      // sau khi chốt câu: f = { ok, streak, fast, timeout, late, lost }
    if (!dangBat()) return;
    const st = $('#gstage'), k0 = ST.key, sau = (fn, ms) => setTimeout(() => { if (ST.key === k0) fn(); }, ms);   // qua câu khác thì bỏ diễn biến cũ
    if (f.ok) {
      ST.okRun++; ST.badRun = 0;
      pose('tro', 'happy'); pose('thay', 'cheer');
      const t = f.streak >= 10 ? 'Thầy chịu em rồi! 🙇' : f.streak >= 5 ? 'Thầy cất gậy đây… 😅' : f.streak >= 3 ? 'Đang bùng cháy! 🔥' : f.fast ? 'Nhanh như chớp! ⚡' : pick(LINES.ok);
      say('thay', t, 3500); sau(() => say('tro', pick(ST.okRun >= 3 ? LINES.troGenius : LINES.troOk), 2500), 500);
      return;
    }
    ST.badRun++; ST.okRun = 0;
    ['tro', 'thay'].forEach(w => { ST.bub[w] = null; const n = $('#bub-' + w); if (n) n.hidden = true; });
    pose('thay', 'raise'); pose('tro', 'worry');
    const t = $('#ch-thay'), r = $('#ch-tro');
    let run = 0, hold = 450, back = 0;
    if (t && r) {       // chạy cả khi máy bật "giảm chuyển động" (Windows tắt Animation effects): GV muốn Thầy luôn chạy sang       // Thầy chạy tới đầu Trò -> vụt -> chạy về (Web Animations, thời gian theo quãng đường)
      const ts = t.querySelector('.g-svg').getBoundingClientRect(), rs = r.querySelector('.g-svg').getBoundingClientRect();
      const dx = Math.round((rs.left + 0.42 * rs.width) - (ts.left + ts.width * 156 / 120));
      run = Math.min(1100, Math.max(500, Math.abs(dx) * 0.9)); back = Math.round(run * 0.8);
      const tot = run + hold + back;
      t.animate([{ transform: 'translateX(0)', easing: 'ease-in' }, { transform: `translateX(${dx}px)`, offset: run / tot, easing: 'linear' },
        { transform: `translateX(${dx}px)`, offset: (run + hold) / tot, easing: 'ease-in-out' }, { transform: 'translateX(0)' }], { duration: tot });
      const sv = t.querySelector('.g-svg'), step = [{ transform: 'translateY(0) rotate(0deg)' }, { transform: 'translateY(-8px) rotate(4deg)' }];
      sv.animate(step, { duration: 110, iterations: Math.max(2, Math.round(run / 110)), direction: 'alternate' });
      setTimeout(() => sv.animate(step, { duration: 110, iterations: Math.max(2, Math.round(back / 110)), direction: 'alternate' }), run + hold);
      const du = t.querySelector('.g-dust');
      if (du) du.animate([{ opacity: 0, transform: 'translateX(0)' }, { opacity: .9, offset: .3 }, { opacity: 0, transform: 'translateX(-70px)' }], { duration: run });
    }
    if (st) { st.classList.remove('fx-bonk', 'hit'); void st.offsetWidth; st.classList.add('fx-bonk'); }
    sau(() => { pose('thay', 'swing'); pose('tro', 'bonk'); bonkSound(); if (st) st.classList.add('hit'); }, run);
    const noiSai = f.timeout ? 'Hết giờ rồi!' : f.late ? 'Đúng mà chậm quá!' : f.lost >= 3 ? `Tiếc chuỗi ${f.lost} câu quá!` : pick(LINES.bad);
    sau(() => { if (ST.thay === 'swing') pose('thay', 'raise'); }, run + hold);
    sau(() => { if (ST.thay === 'raise' || ST.thay === 'swing') pose('thay', 'idle'); say('thay', noiSai, 3200); }, run + hold + back);
    sau(() => { if (ST.tro !== 'bonk') return; pose('tro', 'worry'); say('tro', pick(ST.badRun >= 2 ? LINES.troSad : LINES.troBad), 2600); }, run + hold + back + 250);
  }
  function end(key, pct) {                 // màn kết quả: pct = % câu đúng (0–100)
    if (ST.key === key) return;
    ST.key = key; ST.q = null; const far = Date.now() + 86400000;
    if (pct >= 90) { ST.tro = 'happy'; ST.thay = 'cheer'; ST.bub = { thay: { text: 'Xuất sắc! Cúp của em đây 🏆', until: far }, tro: { text: 'Yeah!!!', until: far } }; }
    else if (pct >= 50) { ST.tro = 'happy'; ST.thay = 'idle'; ST.bub = { thay: { text: noi('Khá lắm {ten}, cố thêm chút nữa!'), until: far } }; }
    else { ST.tro = 'worry'; ST.thay = 'comfort'; ST.bub = { thay: { text: 'Không sao, lần sau sẽ tốt hơn!', until: far }, tro: { text: 'Em sẽ ôn lại!', until: far } }; }
  }
  function nutBatTat(sau) {                 // nút 🎭 / 🙈 để học sinh ẩn nhân vật
    const b = document.createElement('button'); b.type = 'button'; b.className = 'g-mute';
    const ve = () => { const on = dangBat(); b.textContent = on ? '🎭' : '🙈'; b.title = b.ariaLabel = on ? 'Ẩn nhân vật' : 'Hiện nhân vật'; b.setAttribute('aria-pressed', on); };
    b.onclick = () => { bat(!dangBat()); ve(); const s = $('#gstage'); if (s) s.hidden = !dangBat(); if (sau) sau(dangBat()); };
    ve(); return b;
  }
  return { set, el, pose, say, tick, hurry, react, end, bat, dangBat, nutBatTat, thaySVG };
})();
