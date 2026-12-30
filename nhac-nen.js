/* Nhạc nền: nút bật/tắt ở trang giới thiệu và trong tour 360. Tệp nhạc đã có sẵn đoạn to dần, nhỏ dần nên chỉ cần lặp lại.
   Dùng: <script src="nhac-nen.js" defer data-nhac="..." data-tour="#id khung tour" data-tren="70px" data-nen data-chu data-nhan></script> */
(() => {
  const me = document.currentScript, d = me.dataset, KHOA = "nhac-nen";
  const kho = { doc() { try { return JSON.parse(sessionStorage.getItem(KHOA)) || {}; } catch { return {}; } }, ghi(v) { try { sessionStorage.setItem(KHOA, JSON.stringify(v)); } catch {} } };
  const css = document.createElement("style");
  css.textContent = `.nhac-nut{position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:max(14px,env(safe-area-inset-bottom,0px));z-index:45;width:46px;height:46px;padding:0;display:grid;place-items:center;border-radius:50%;border:1px solid ${d.nhan};background:${d.nen};color:${d.chu};cursor:pointer;box-shadow:0 2px 12px rgba(0,0,0,.25)}
.nhac-nut:focus-visible{outline:3px solid ${d.nhan};outline-offset:3px}.nhac-nut svg{width:23px;height:23px;display:block}
.nhac-nut.trong-tour{position:absolute;left:auto;bottom:auto;right:max(14px,env(safe-area-inset-right,0px));top:calc(${d.tren} + env(safe-area-inset-top,0px));z-index:${d.lop || 29}}
.nhac-nut .gach{display:none}.nhac-nut[aria-pressed=false] .gach{display:block}.nhac-nut[aria-pressed=false] .song{display:none}
.nhac-nut[aria-pressed=true] .song{animation:nhac-song 2.4s ease-in-out infinite}@keyframes nhac-song{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.nhac-nut .song{animation:none!important}}@media print{.nhac-nut{display:none}}`;
  document.head.append(css);

  const nuts = new Set(); let bat = false, am, ctx, vol, hen;
  const en = () => document.documentElement.lang === "en";
  function ve() {
    for (const b of nuts) {
      if (!b.isConnected) { nuts.delete(b); continue; }
      const s = en() ? (bat ? "Turn background music off" : "Turn background music on") : (bat ? "Tắt nhạc nền" : "Bật nhạc nền");
      b.setAttribute("aria-pressed", bat); b.setAttribute("aria-label", s); b.title = s;
    }
  }
  function nut(khung, tour) {
    const b = document.createElement("button"); b.type = "button"; b.className = "nhac-nut" + (tour ? " trong-tour" : "");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l9-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="15.500" cy="15" r="2.500"/><path class="song" d="M21 8c.8 1.200.8 2.800 0 4"/><path class="gach" d="M3 3l18 18"/></svg>';
    b.addEventListener("click", () => (bat ? tat() : mo())); b.addEventListener("pointerenter", ve); b.addEventListener("focus", ve);
    khung.append(b); nuts.add(b); ve();
  }
  function dungAm() {
    if (am) return;
    am = new Audio(d.nhac); am.loop = true; am.preload = "auto";
    const luu = kho.doc(); if (luu.giay) am.addEventListener("loadedmetadata", () => { am.currentTime = Math.min(luu.giay, am.duration - 1); }, { once: true });
    // chỉnh to nhỏ qua Web Audio vì iPhone không cho đổi volume của thẻ audio
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) { ctx = new C(); vol = ctx.createGain(); vol.gain.value = 0; ctx.createMediaElementSource(am).connect(vol).connect(ctx.destination); }
  }
  function len(dich, giay) {
    if (!vol) { am.volume = dich; return; }
    const g = vol.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(dich, n + giay);
  }
  async function mo() {
    dungAm(); clearTimeout(hen); bat = true; ve();
    try { await Promise.all([ctx?.resume(), am.play()]); if (bat) len(1, 2.5); kho.ghi({ bat: true, giay: am.currentTime }); return true; }
    catch (e) { if (e.name !== "AbortError") { bat = false; ve(); } return false; }
  }
  function tat() {
    bat = false; ve(); kho.ghi({ bat: false, giay: am.currentTime });
    len(0, 1.5); hen = setTimeout(() => am.pause(), vol ? 1600 : 0);
  }
  addEventListener("pagehide", () => { if (am) kho.ghi({ bat, giay: am.currentTime }); if (am) am.pause(); });
  addEventListener("pageshow", (e) => { if (e.persisted && am) { const l = kho.doc(); if (l.bat) mo(); else { bat = false; ve(); } } });
  document.addEventListener("visibilitychange", () => { if (!am) return; if (document.hidden) am.pause(); else if (bat) am.play().catch(() => {}); });

  if (!("chiTour" in d)) nut(document.body, false);
  const T = d.tour && document.querySelector(d.tour);
  if (T) { // khung tour bị dựng lại mỗi lần mở nên phải gắn lại nút
    const gan = () => { if (T.childElementCount && !T.querySelector(":scope > .nhac-nut")) nut(T, true); };
    new MutationObserver(gan).observe(T, { childList: true }); gan();
  }
  // sang trang tour mà nhạc đang bật thì phát tiếp; trình duyệt chặn thì chờ lần chạm đầu
  if (kho.doc().bat) {
    dungAm();
    const cham = (e) => { if (!e.target.closest?.(".nhac-nut") && !bat) mo(); };
    if (navigator.userActivation?.hasBeenActive || !navigator.userActivation) mo();
    else { am.play().then(() => mo()).catch(() => addEventListener("pointerup", cham, { once: true })); }
  }
})();
