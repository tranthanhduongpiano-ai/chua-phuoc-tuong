// Điểm đi tới "Vòng Thiền" - dùng chung cho 3 web chùa (Sùng Đức, Phước Tường, Hội Sơn).
// Đi kèm css/diem-di-toi.css. Dùng: makeDiem({ label, flat, size, wait }) trả về phần tử đưa vào arrowStyle.
const FLECKS = [[-41, -13, 2.4], [39, 17, 1.8], [-27, 33, 1.5], [31, -33, 2], [8, 43, 1.3]];
const RING = "M33 0A33 33 0 1 1 22-24.6";
const HTML = `<div class="go-in">
  <div class="go-floor"><svg viewBox="-48 -48 96 96" aria-hidden="true"><circle class="paper" r="35"/>
    <g transform="rotate(115)"><path class="ink u" pathLength="100" d="${RING}"/><path class="ink a" pathLength="100" d="${RING}"/><path class="ink b" pathLength="100" d="M36.5 3A36 36 0 1 1 15-31.5"/><path class="ink c" pathLength="100" d="M29.5 2A30 30 0 1 1 25-17"/></g>
    <rect class="seal" x="-8" y="-8" width="16" height="16" rx="3"/><rect class="seal-in" x="-4.5" y="-4.5" width="9" height="9" rx="1"/>
    ${FLECKS.map(([x, y, r]) => `<circle class="fleck" cx="${x}" cy="${y}" r="${r}"/>`).join("")}<circle class="burst" r="30"/></svg></div>
  <div class="go-top"><svg viewBox="-30 -80 60 80" aria-hidden="true"><g class="stamp"><path class="brush" d="M-4-52C0-54 5-53 6-51C4-40 4-28 5-18C9-21 14-25 19-26C12-18 6-8 1 1C-5-8-11-17-19-23C-13-23-8-21-4-17C-3-29-3-41-4-52Z"/></g></svg></div>
</div>`;

export function makeDiem({ label, flat = 0.45, size = 1, wait = 0 }) {
  const b = document.createElement("div");
  b.className = "go";
  b.setAttribute("role", "button");
  b.setAttribute("tabindex", "0");
  b.setAttribute("aria-label", label);
  b.style.setProperty("--flat", flat.toFixed(3));
  b.style.setProperty("--size", size.toFixed(3));
  b.style.setProperty("--wait", `${wait.toFixed(2)}s`);
  b.innerHTML = HTML;
  b.addEventListener("pointerdown", () => b.classList.add("hit"));
  b.addEventListener("animationend", (e) => { if (e.animationName === "go-hit") b.classList.remove("hit"); });
  return b;
}
