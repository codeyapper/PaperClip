// Draws a shaded planet with a ring as text. Brightness picks the character: dark = sparse, bright = dense.
const RAMP = " .:-=+*#%@";
const COLS = 56;
const ROWS = 26;
const CELL_W = 0.6; // a monospace character is about 0.6 as wide as it is tall

function renderFrame(t) {
  const R = 0.55; // planet radius
  const tilt = -0.35;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  // the light direction swings slowly, which makes the shading move
  const lx = Math.cos(t) * 0.6, ly = -0.55, lz = 0.6;
  const len = Math.hypot(lx, ly, lz);
  const rows = [];

  for (let y = 0; y < ROWS; y++) {
    let row = "";
    for (let x = 0; x < COLS; x++) {
      const px = ((x + 0.5 - COLS / 2) * CELL_W) / (ROWS / 2);
      const py = (y + 0.5 - ROWS / 2) / (ROWS / 2);
      const d2 = px * px + py * py;
      let b = 0;

      if (d2 < R * R) {
        const z = Math.sqrt(R * R - d2); // height of the sphere surface at this point
        b = Math.max(0.12, (px * lx + py * ly + z * lz) / (R * len));
      }

      // ring: a squashed, tilted circle. The near half (qy > 0) draws over the planet.
      const qx = px * cos - py * sin;
      const qy = px * sin + py * cos;
      const rho = Math.hypot(qx, qy / 0.3);
      if (rho > 0.8 && rho < 1.05 && (qy > 0 || d2 >= R * R)) {
        b = 0.45 + 0.4 * Math.abs(Math.sin(rho * 38 - t * 2));
      }

      row += RAMP[Math.min(RAMP.length - 1, Math.floor(b * RAMP.length))];
    }
    rows.push(row);
  }
  return rows.join("\n");
}

let frameId = 0;

// Call after the page (or a view) puts a <pre data-ascii-orb> on screen. Safe to call again.
export function mountOrbs(root = document) {
  cancelAnimationFrame(frameId);
  const targets = root.querySelectorAll("[data-ascii-orb]");
  if (!targets.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    targets.forEach((el) => (el.textContent = renderFrame(0.6)));
    return;
  }
  let last = 0;
  const loop = (ms) => {
    if (ms - last > 80) {
      last = ms;
      const art = renderFrame(ms / 1500);
      targets.forEach((el) => (el.textContent = art));
    }
    frameId = requestAnimationFrame(loop);
  };
  frameId = requestAnimationFrame(loop);
}

if (document.querySelector("[data-ascii-orb]")) mountOrbs();
