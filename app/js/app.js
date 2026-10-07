import { SMOKE } from "./smoke.js";

const out = document.getElementById("app");
out.textContent = `Modules : ${SMOKE}`;
const host = globalThis.claude;
if (!host || typeof host.use !== "function") {
  out.textContent += " ; Claude : absent (hors de claude.ai)";
} else {
  host.use("sample").then((sample) => {
    out.textContent += sample ? " ; Claude : disponible" : " ; Claude : indisponible";
  });
}
