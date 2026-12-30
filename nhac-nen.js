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

  const nuts = new Set(); let bat = false, ctx, vol, hen, tep, dai = 0, lech = 0, moc = 0;
  const en = () => document.documentElement.lang === "en";
  const dangKeu = () => bat && ctx?.state === "running"; // bị trình duyệt chặn thì chưa tính là đang bật
  function ve() {
    const bat = dangKeu();
    for (const b of nuts) {
      if (!b.isConnected) { nuts.delete(b); continue; }
      const s = en() ? (bat ? "Turn background music off" : "Turn background music on") : (bat ? "Tắt nhạc nền" : "Bật nhạc nền");
      b.setAttribute("aria-pressed", bat); b.setAttribute("aria-label", s); b.title = s;
    }
  }
  function nut(khung, tour) {
    const b = document.createElement("button"); b.type = "button"; b.className = "nhac-nut" + (tour ? " trong-tour" : "");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V6l9-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="15.500" cy="15" r="2.500"/><path class="song" d="M21 8c.8 1.200.8 2.800 0 4"/><path class="gach" d="M3 3l18 18"/></svg>';
    b.addEventListener("click", () => (dangKeu() ? tat() : mo())); b.addEventListener("pointerenter", ve); b.addEventListener("focus", ve);
    khung.append(b); nuts.add(b); ve();
  }
  /* Phát bằng Web Audio: tải trọn tệp rồi mới phát, vì Cloudflare Pages không trả từng đoạn (206) nên thẻ audio có thể câm trên iPhone.
     Tắt = nhỏ dần rồi ngưng đồng hồ của ctx, bật lại là chạy tiếp đúng chỗ. */
  const C = window.AudioContext || window.webkitAudioContext;
  function dungAm() {
    if (ctx) return;
    ctx = new C(); vol = ctx.createGain(); vol.gain.value = 0; vol.connect(ctx.destination); ctx.onstatechange = ve;
  }
  function taiNhac(gap) {
    return (tep ||= fetch(d.nhac, { priority: gap ? "high" : "auto" }).then((r) => { if (!r.ok) throw new Error("nhac " + r.status); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, loi) => ctx.decodeAudioData(b, ok, loi)))
      .then((am) => {
        const n = ctx.createBufferSource(); n.buffer = am; n.loop = true; n.connect(vol);
        dai = am.duration; lech = (kho.doc().giay || 0) % dai; moc = ctx.currentTime; n.start(0, lech);
      }).catch((e) => { tep = null; throw e; }));
  }
  const luu = () => { if (dai) kho.ghi({ bat, giay: (lech + ctx.currentTime - moc) % dai }); else kho.ghi({ ...kho.doc(), bat }); };
  function len(dich, giay) {
    const g = vol.gain, n = ctx.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(dich, n + giay);
  }
  async function mo(tuDong) {
    dungAm(); clearTimeout(hen); bat = true; ve(); luu();
    try { ctx.resume(); await taiNhac(!tuDong); if (bat) len(1, 2.5); }
    catch (e) { console.warn(e); bat = false; ve(); luu(); }
  }
  function tat() {
    bat = false; ve(); luu(); len(0, 1.5); clearTimeout(hen); hen = setTimeout(() => ctx.suspend(), 1700);
  }
  addEventListener("pagehide", () => { if (ctx) { luu(); ctx.suspend(); } });
  addEventListener("pageshow", (e) => { if (e.persisted && ctx) { if (kho.doc().bat) mo(); else { bat = false; ve(); } } });
  document.addEventListener("visibilitychange", () => { if (!ctx) return; if (document.hidden) { luu(); ctx.suspend(); } else if (bat) ctx.resume(); });

  if (!C) return;
  if (!("chiTour" in d)) nut(document.body, false);
  const T = d.tour && document.querySelector(d.tour);
  if (T) { // khung tour bị dựng lại mỗi lần mở nên phải gắn lại nút
    const gan = () => { if (T.childElementCount && !T.querySelector(":scope > .nhac-nut")) nut(T, true); };
    new MutationObserver(gan).observe(T, { childList: true }); gan();
  }
  // Mặc định vào là bật nhạc; ai đã bấm tắt thì giữ tắt trong suốt lượt xem đó.
  // Trình duyệt chặn âm thanh khi chưa ai chạm thì nhạc lên ở lần chạm, bấm phím đầu tiên.
  if (kho.doc().bat !== false) {
    mo(true);
    const loai = ["pointerup", "click", "keydown"], cham = (e) => {
      if (e.target.closest?.(".nhac-nut")) return; // bấm đúng nút nhạc thì để nút tự lo
      if (bat && ctx.state !== "running") ctx.resume(); else thoi();
    };
    const thoi = () => loai.forEach((l) => removeEventListener(l, cham, true));
    loai.forEach((l) => addEventListener(l, cham, true));
  }
})();
