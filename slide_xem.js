/* Trình xem slide PDF, dùng chung cho giáo viên (chiếu) và học sinh (học lại). pdf.js chỉ nạp khi mở slide.
   XemSlide.ve(khung, url, ten, tenTep) · phím ← → PageUp PageDown khoảng trắng (cả bút trình chiếu), F toàn màn hình; vuốt ngang trên điện thoại. */
const XemSlide = (() => {
  let thuVien = null, hienTai = null;
  const nap = () => thuVien ||= import('./lib/pdf.min.mjs').then(m => { m.GlobalWorkerOptions.workerSrc = new URL('lib/pdf.worker.min.mjs', location.href).href; return m; })
    .catch(e => { thuVien = null; throw e; });
  const NHO = {};   // trang đang xem của từng slide (trong phiên)

  function ve(khung, url, ten, tenTep) {
    hienTai?.huy();
    khung.innerHTML = `<div class="sl" tabindex="0" role="group" aria-roledescription="trình chiếu" aria-label="Slide: ${Chung.esc(ten)}">
      <div class="sl-man"><canvas></canvas><p class="sl-bao muted">Đang tải slide…</p></div>
      <div class="sl-thanh">
        <button type="button" class="btn btn-ghost btn-sm" data-sl="lui" aria-label="Trang trước">◀</button>
        <span class="sl-so num" aria-live="polite">–</span>
        <button type="button" class="btn btn-primary btn-sm" data-sl="toi" aria-label="Trang sau">▶</button>
        <span class="sl-gian"></span>
        <button type="button" class="btn btn-ghost btn-sm" data-sl="full">⛶ Toàn màn hình</button>
        <a class="btn btn-ghost btn-sm" href="${url}" target="_blank" rel="noopener">Mở PDF</a>
        <a class="btn btn-ghost btn-sm" href="${url}" download="${Chung.esc(tenTep || '')}">Tải về</a>
      </div></div>`;
    const goc = khung.querySelector('.sl'), man = goc.querySelector('.sl-man'), cv = goc.querySelector('canvas'), bao = goc.querySelector('.sl-bao');
    let doc = null, trang = NHO[url] || 1, viec = null, lan = 0, daHuy = false, rong = 0, cao = 0;
    const toanMan = () => document.fullscreenElement === goc || goc.classList.contains('sl-full');

    async function veTrang() {
      if (!doc || daHuy) return;
      const luot = ++lan;
      goc.querySelector('.sl-so').textContent = trang + ' / ' + doc.numPages;
      goc.querySelector('[data-sl="lui"]').disabled = trang <= 1; goc.querySelector('[data-sl="toi"]').disabled = trang >= doc.numPages;
      const p = await doc.getPage(trang); if (luot !== lan || daHuy) return;
      const v1 = p.getViewport({ scale: 1 }), w = man.clientWidth || 640, h = toanMan() ? man.clientHeight : Math.max(260, window.innerHeight * 0.6);   // chừa chỗ cho thanh lật trang
      const ty = Math.min(w / v1.width, h / v1.height), dpr = Math.min(2, window.devicePixelRatio || 1), vp = p.getViewport({ scale: ty * dpr });
      // vẽ ra canvas phụ rồi chép sang, để không nháy trắng khi lật trang
      const tam = document.createElement('canvas'); tam.width = Math.round(vp.width); tam.height = Math.round(vp.height);
      viec?.cancel(); viec = p.render({ canvasContext: tam.getContext('2d'), viewport: vp });
      try { await viec.promise; } catch (e) { if (e?.name === 'RenderingCancelledException') return; throw e; }
      if (luot !== lan || daHuy) return;
      cv.width = tam.width; cv.height = tam.height; cv.style.width = Math.floor(vp.width / dpr) + 'px'; cv.style.height = Math.floor(vp.height / dpr) + 'px';
      cv.getContext('2d').drawImage(tam, 0, 0); bao.hidden = true; rong = man.clientWidth; cao = man.clientHeight;
    }
    const den = n => { if (!doc) return; const m = Math.max(1, Math.min(doc.numPages, n)); if (m === trang) return; trang = NHO[url] = m; veTrang(); };
    function full() {
      if (document.fullscreenElement) return document.exitFullscreen();
      if (goc.classList.contains('sl-full')) { goc.classList.remove('sl-full'); return veTrang(); }
      const gia = () => { goc.classList.add('sl-full'); veTrang(); };   // iPhone không cho phần tử thường toàn màn hình
      if (goc.requestFullscreen) goc.requestFullscreen().then(() => goc.focus()).catch(gia); else gia();
    }
    const phim = e => {
      if (!goc.isConnected) return huy();
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) || document.querySelector('.modal-ov.open, .mc')) return;
      if ((e.key === ' ' || e.key === 'Enter') && /^(BUTTON|A|SUMMARY)$/.test(e.target.tagName)) return;
      const k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || k === ' ' || (k === 'ArrowDown' && toanMan())) { e.preventDefault(); den(trang + 1); }
      else if (k === 'ArrowLeft' || k === 'PageUp' || (k === 'ArrowUp' && toanMan())) { e.preventDefault(); den(trang - 1); }
      else if (k === 'Home') { e.preventDefault(); den(1); }
      else if (k === 'End') { e.preventDefault(); den(doc?.numPages || 1); }
      else if (k === 'f' || k === 'F') { e.preventDefault(); full(); }
      else if (k === 'Escape' && goc.classList.contains('sl-full')) full();
    };
    let x0 = null, vuot = false;
    man.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; vuot = false; }, { passive: true });
    man.addEventListener('touchend', e => { if (x0 == null) return; const d = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 45) { vuot = true; den(trang + (d < 0 ? 1 : -1)); } }, { passive: true });
    man.addEventListener('click', e => { if (vuot || !toanMan()) return; const r = man.getBoundingClientRect(); den(trang + (e.clientX - r.left < r.width / 4 ? -1 : 1)); });
    goc.querySelector('[data-sl="lui"]').onclick = () => den(trang - 1);
    goc.querySelector('[data-sl="toi"]').onclick = () => den(trang + 1);
    goc.querySelector('[data-sl="full"]').onclick = full;
    const doiCo = () => { goc.querySelector('[data-sl="full"]').textContent = toanMan() ? '✕ Thu nhỏ' : '⛶ Toàn màn hình'; setTimeout(veTrang, 60); };
    const quanSat = new ResizeObserver(() => { if (man.clientWidth !== rong || (toanMan() && man.clientHeight !== cao)) veTrang(); });
    document.addEventListener('keydown', phim); document.addEventListener('fullscreenchange', doiCo); quanSat.observe(man);
    function huy() { if (daHuy) return; daHuy = true; document.removeEventListener('keydown', phim); document.removeEventListener('fullscreenchange', doiCo); quanSat.disconnect(); viec?.cancel(); doc?.destroy(); if (hienTai?.huy === huy) hienTai = null; }
    hienTai = { huy };

    nap().then(pdf => pdf.getDocument({ url, isEvalSupported: false }).promise).then(d => {
      if (daHuy) return d.destroy();
      doc = d; trang = Math.min(trang, d.numPages); return veTrang();
    }).catch(e => { console.warn(e); bao.hidden = false; bao.innerHTML = 'Chưa mở được slide ở đây. Bấm "Mở PDF" để xem.'; });
  }
  return { ve, huy: () => hienTai?.huy() };
})();
