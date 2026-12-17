// ============================================================
// KHỐI VR360 - CHÙA PHƯỚC TƯỜNG
// Gắn vào bất kỳ trang nào:
//   <link rel="stylesheet" href="vr360/tour.css">
//   <div id="vr360" style="height:100vh"></div>
//   <script type="module">
//     import { mountTour } from "./vr360/tour.js";
//     mountTour(document.getElementById("vr360"));
//   </script>
// Hoặc nhúng nguyên trang: <iframe src="vr360/index.html" allowfullscreen></iframe>
// Mở thẳng một điểm: thêm #p012 vào cuối địa chỉ.
// Nội dung (tên điểm, khu vực) ở data.js, sinh từ cong-cu-ghep-360/v6-phuoc-tuong.
// ============================================================
import { Viewer } from "./lib/psv-core.js";
import { MarkersPlugin } from "./lib/psv-markers-plugin.js";
import { VirtualTourPlugin } from "./lib/psv-virtual-tour-plugin.js";
import { AutorotatePlugin } from "./lib/psv-autorotate-plugin.js";
import { makeDiem } from "./diem-di-toi.js"; // điểm đi tới mẫu "Vòng Thiền" (Drake chọn 4/12/2026), dùng chung 3 web chùa
import { senCheChan } from "./che-chan-may.js"; // đóa sen che chân máy ở đáy ảnh (Drake duyệt 4/12/2026), dùng chung 3 web chùa
import { SITE, AREAS, SCENES, PLAN } from "./data.js";

const BASE = new URL(".", import.meta.url).href;
const url = (p) => new URL(p, BASE).href;
const deg = (d) => (d * Math.PI) / 180;
const toDeg = (r) => (r * 180) / Math.PI;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
// máy yếu / màn nhỏ: dùng bản nhẹ (5760 px) và không tải trước điểm kế bên
const maxTex = (() => { try { const g = document.createElement("canvas").getContext("webgl"); return g ? g.getParameter(g.MAX_TEXTURE_SIZE) : 4096; } catch { return 4096; } })();
const LITE = matchMedia("(max-width: 900px)").matches || maxTex < 8192;
const ver = (u, n) => (n && n.v ? `${u}?v=${n.v}` : u); // ảnh đổi thì số v đổi: không bao giờ dính ảnh cũ trong bộ nhớ đệm
const panoSrc = (src, n) => ver(url(LITE ? src.replace(/\.webp$/, "-m.webp") : src), n);
const byId = Object.fromEntries(SCENES.map((s) => [s.id, s]));
const areaName = Object.fromEntries(AREAS.map((a) => [a.id, a.name]));
const sceneLabel = (sc) => sc.name || `Điểm ${sc.no}`;

const ICON = {
  list: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14"/>',
  rotate: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

// Góc nhìn: bề ngang khoảng 98 độ. Rộng hơn thì hai mép bị kéo dãn, xoay thấy cong và chóng mặt.
const MIN_FOV = 30;
function fovFor(el) {
  const r = el.getBoundingClientRect();
  const a = (r.width || innerWidth) / (r.height || innerHeight);
  const vertical = (h, lo, hi) => Math.min(hi, Math.max(lo, toDeg(2 * Math.atan(Math.tan(deg(h) / 2) / a))));
  return { base: vertical(98, 40, 80), max: vertical(110, 46, 88) };
}
const zoomOf = (fov, max) => ((max - fov) / (max - MIN_FOV)) * 100;

// Điểm đi tới (mẫu "Vòng Thiền", không chữ): vòng nằm trên nền, đúng phía và độ xa của điểm kế bên.
const CAM_H = SITE.camHeight || 1.6; // chiều cao máy chụp (mét)
function linkPlace(from, l, base) {
  const b = byId[l.to].plan;
  const d = Math.max(0.8, Math.hypot(b.x - from.plan.x, b.y - from.plan.y));
  const low = Math.min(19, base / 2 - 9); // không thấp hơn mép dưới khung nhìn
  // l.at = [yaw, pitch]: chỗ đặt vòng đã chọn tay trên nền (cong-cu-ghep-360/v6-phuoc-tuong/noi_dung6.py, DAT)
  const pitch = l.at ? l.at[1] : -Math.min(low, Math.max(7, toDeg(Math.atan2(CAM_H, d))));
  const far = CAM_H / Math.tan(deg(-pitch)); // khoảng cách trên nền tại chỗ đặt vòng
  return { pitch, flat: Math.min(0.62, Math.max(0.3, Math.sin(deg(-pitch)) * 1.35)), size: Math.min(1.15, Math.max(0.68, 1.28 - far * 0.055)) };
}
function makeArrow(link) {
  const to = byId[link.nodeId], d = link.data;
  const b = makeDiem({ label: `Đi tới: ${sceneLabel(to)}`, flat: d.flat, size: d.size, wait: -d.k * 0.53 });
  b.dataset.to = to.id;
  return b;
}

export function mountTour(root, { start } = {}) {
  root.classList.add("vr");
  root.innerHTML = `
    <div class="vr-view"></div>
    <div class="vr-top"><b>${esc(SITE.name)}</b><span class="vr-where"></span></div>
    <div class="vr-bar" role="toolbar" aria-label="Điều khiển tour 360">
      <button type="button" data-act="list" aria-pressed="false" title="Các điểm">${svg("list")}<span>Các điểm</span></button>
      <button type="button" data-act="map" aria-pressed="false" title="Sơ đồ">${svg("map")}<span>Sơ đồ</span></button>
      <button type="button" data-act="rotate" aria-pressed="false" title="Tự xoay">${svg("rotate")}<span>Tự xoay</span></button>
      <button type="button" data-act="full" aria-pressed="false" title="Toàn màn hình">${svg("full")}<span>Toàn màn hình</span></button>
    </div>
    <div class="vr-map" hidden><div class="vr-map-svg"></div><button type="button" class="vr-map-zoom">Toàn cảnh</button></div>
    <div class="vr-list" hidden><div class="vr-list-head"><b>Các điểm 360°</b><button type="button" data-act="list-close" aria-label="Đóng">${svg("close")}</button></div><div class="vr-list-body"></div></div>`;
  const $ = (s) => root.querySelector(s);
  const view = $(".vr-view");
  const hashId = location.hash.slice(1);
  let currentId = byId[start] ? start : byId[hashId] ? hashId : SCENES[0].id;
  const fov = fovFor(view);

  const nodes = SCENES.map((n) => ({
    id: n.id,
    panorama: panoSrc(n.panorama, n),
    thumbnail: ver(url(n.thumb), n),
    name: sceneLabel(n),
    // xoay mọi ảnh về chung một hướng (hướng lên của sơ đồ), để qua điểm khác vẫn nhìn về đúng phía cũ
    sphereCorrection: { pan: deg(-n.head) },
    markers: [senCheChan(url("sen-che-chan.webp"))],
    links: n.links.map((l, k) => {
      const place = linkPlace(n, l, fov.base);
      return { nodeId: l.to, position: { yaw: deg(l.at ? l.at[0] : l.az), pitch: deg(place.pitch) }, data: { ...place, k } };
    }),
  }));
  const sc0 = byId[currentId];
  const viewer = new Viewer({
    container: view,
    navbar: false,
    defaultYaw: deg(sc0.start.yaw),
    defaultPitch: deg(sc0.start.pitch),
    sphereCorrection: { pan: deg(-sc0.head) },
    minFov: MIN_FOV,
    maxFov: fov.max,
    defaultZoomLvl: zoomOf(fov.base, fov.max),
    moveInertia: false, // kéo tới đâu ảnh theo tới đó, không trôi thêm
    moveSpeed: 1.25,
    mousewheelCtrlKey: false,
    touchmoveTwoFingers: false,
    loadingTxt: "Đang tải ảnh 360°…",
    lang: { loadError: "Không tải được ảnh 360°.", webglError: "Trình duyệt này không hỗ trợ WebGL." },
    plugins: [
      [MarkersPlugin, {}],
      [AutorotatePlugin, { autostartDelay: null, autostartOnIdle: false, autorotateSpeed: "0.5rpm", autorotatePitch: null }],
      [VirtualTourPlugin, {
        positionMode: "manual",
        renderMode: "2d",
        nodes,
        startNodeId: currentId,
        preload: () => !LITE,
        // qua điểm khác: mờ dần tại chỗ, giữ hướng đang nhìn và độ phóng, máy không xoay.
        // Nếu điểm tới có mũi tên quay về, căn theo cặp mũi tên đi-về (đúng cả khi hai phòng chưa định được hướng bắc).
        transitionOptions: (toNode, fromNode, fromLink) => {
          const p = viewer.getPosition();
          let yaw = p.yaw;
          const back = fromNode && fromLink ? byId[toNode.id]?.links.find((l) => l.to === fromNode.id) : null;
          const go = fromNode && fromLink ? byId[fromNode.id]?.links.find((l) => l.to === toNode.id) : null;
          if (back && go) yaw = p.yaw + deg(back.az + 180 - go.az);
          return { showLoader: true, effect: "fade", rotation: false, speed: 700, rotateTo: { yaw, pitch: Math.abs(p.pitch) > deg(25) ? 0 : p.pitch }, zoomTo: viewer.getZoomLevel() };
        },
        arrowStyle: { element: makeArrow, size: { width: 84, height: 84 } },
        showLinkTooltip: false,
      }],
    ],
  });
  const tour = viewer.getPlugin(VirtualTourPlugin);
  const autorotate = viewer.getPlugin(AutorotatePlugin);
  const press = (act, on) => root.querySelector(`[data-act="${act}"]`)?.setAttribute("aria-pressed", String(!!on));

  function paint() {
    const sc = byId[currentId];
    $(".vr-where").textContent = `${areaName[sc.area] ? areaName[sc.area] + " · " : ""}${sceneLabel(sc)} (${sc.no}/${SCENES.length})`;
    if (location.hash.slice(1) !== sc.id) history.replaceState(null, "", "#" + sc.id);
    root.querySelectorAll("[data-go]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.go === currentId)));
    if (!$(".vr-map").hidden) buildMap();
  }
  tour.addEventListener("node-changed", ({ node }) => { currentId = node.id; paint(); });
  viewer.addEventListener("position-updated", ({ position }) => paintCone(position.yaw));
  autorotate.addEventListener("autorotate", ({ autorotateEnabled }) => press("rotate", autorotateEnabled));
  let fovNow = fov;
  viewer.addEventListener("size-updated", () => {
    const f = fovFor(view);
    const asIs = Math.abs(viewer.state.vFov - fovNow.base) < 2;
    const keep = viewer.state.vFov;
    viewer.setOptions({ maxFov: f.max });
    viewer.zoom(zoomOf(asIs ? f.base : Math.min(keep, f.max), f.max));
    fovNow = f;
  });

  function go(id) {
    if (id === currentId) return;
    const p = viewer.getPosition();
    tour.setCurrentNode(id, { rotateTo: { yaw: p.yaw, pitch: Math.abs(p.pitch) > deg(25) ? 0 : p.pitch } }).catch(() => {});
  }

  /* ---- danh sách điểm ---- */
  function buildList() {
    $(".vr-list-body").innerHTML = AREAS.map((a) => {
      const own = SCENES.filter((s) => s.area === a.id);
      if (!own.length) return "";
      return `<section><h4>${esc(a.name)} <small>${own.length}</small></h4><div class="vr-grid">${own.map((s) => `<button type="button" data-go="${s.id}" aria-current="${s.id === currentId}">
        <img src="${ver(url(s.thumb), s)}" alt="" loading="lazy" width="480" height="300"><span>${s.no}. ${esc(sceneLabel(s))}</span></button>`).join("")}</div></section>`;
    }).join("");
    $(`.vr-list [data-go="${currentId}"]`)?.scrollIntoView({ block: "center" });
  }
  function showList(on) { $(".vr-list").hidden = !on; press("list", on); if (on) buildList(); }

  /* ---- sơ đồ ---- */
  let mapWide = false;
  function buildMap() {
    const cur = byId[currentId].plan;
    const v = mapWide ? PLAN.view : { x: cur.x - 15, y: -cur.y - 12, w: 30, h: 24 };
    const k = mapWide ? Math.max(1, v.w / 46) : 1;
    let s = `<svg viewBox="${v.x} ${v.y} ${v.w} ${v.h}" role="img" aria-label="Sơ đồ vị trí các điểm 360">`;
    for (const sh of PLAN.shapes || []) if (sh.type === "poly") s += `<polygon class="${sh.cls}" points="${sh.pts.map(([x, y]) => `${x},${-y}`).join(" ")}"/>`;
    for (const sc of SCENES) for (const l of sc.links) if (sc.id < l.to) { const b = byId[l.to].plan; s += `<line x1="${sc.plan.x}" y1="${-sc.plan.y}" x2="${b.x}" y2="${-b.y}" stroke-width="${0.08 * k}"/>`; }
    s += `<g class="cone"><path d="M0 0 L${-2.6 * k} ${-5.6 * k} A${6.2 * k} ${6.2 * k} 0 0 1 ${2.6 * k} ${-5.6 * k} Z"/></g>`;
    for (const sh of PLAN.shapes || []) if (sh.type === "label") s += `<text class="lm" x="${sh.x}" y="${-sh.y}" text-anchor="middle" font-size="${(mapWide ? 1.8 : 1) * k}">${esc(sh.label)}</text>`;
    for (const sc of SCENES) {
      const on = sc.id === currentId;
      s += `<g class="node${on ? " on" : ""}" data-node="${sc.id}" transform="translate(${sc.plan.x} ${-sc.plan.y})"><circle r="${(mapWide ? (on ? 0.9 : 0.45) : 0.62) * k}" stroke-width="${0.1 * k}"/>${mapWide ? "" : `<text y="0.2" text-anchor="middle" font-size="0.55">${sc.no}</text>`}<title>${sc.no}. ${esc(sceneLabel(sc))}</title></g>`;
    }
    $(".vr-map-svg").innerHTML = s + "</svg>";
    paintCone(viewer.getPosition().yaw);
  }
  function paintCone(yaw) {
    const c = root.querySelector(".vr-map .cone");
    if (!c) return;
    const p = byId[currentId].plan;
    c.setAttribute("transform", `translate(${p.x} ${-p.y}) rotate(${toDeg(yaw)})`);
  }
  function showMap(on) { $(".vr-map").hidden = !on; press("map", on); if (on) buildMap(); }
  $(".vr-map-zoom").addEventListener("click", () => { mapWide = !mapWide; $(".vr-map-zoom").textContent = mapWide ? "Quanh đây" : "Toàn cảnh"; buildMap(); });

  /* ---- nút ---- */
  root.addEventListener("click", (e) => {
    const t = e.target;
    const g = t.closest("[data-go]");
    if (g) { if (innerWidth < 700) showList(false); return go(g.dataset.go); }
    const n = t.closest("[data-node]");
    if (n) return go(n.dataset.node);
    const b = t.closest("[data-act]");
    if (!b) return;
    const on = b.getAttribute("aria-pressed") === "true";
    switch (b.dataset.act) {
      case "list": return showList(!on);
      case "list-close": return showList(false);
      case "map": return showMap(!on);
      case "rotate": return autorotate.toggle();
      case "full":
        if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
        return root.requestFullscreen?.().catch(() => {});
    }
  });
  if (!(document.fullscreenEnabled && root.requestFullscreen)) root.querySelector('[data-act="full"]').hidden = true;
  document.addEventListener("fullscreenchange", () => press("full", document.fullscreenElement === root));
  root.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.classList?.contains("go")) { e.preventDefault(); go(e.target.dataset.to); }
    if (e.key === "Escape") { showList(false); }
  });
  addEventListener("hashchange", () => { const id = location.hash.slice(1); if (byId[id]) go(id); });
  if (innerWidth > 900) showMap(true);
  paint();
  return { viewer, go };
}
