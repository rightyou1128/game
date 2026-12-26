import { CANVAS_HEIGHT, CANVAS_WIDTH, DARKNESS_BY_MODE } from "./data.js";
import { mouse, player, state } from "./state.js";

export function drawLightOverlay(ctx, lightCtx, modeKey, panicMode) {
  const darkness = DARKNESS_BY_MODE[modeKey][state.lightMode];
  const px = player.x + player.w * 0.5;
  const py = player.y - player.h * 0.65;
  const angle = Math.atan2(mouse.y - py, mouse.x - px);
  const flicker = panicMode ? (0.62 + 0.38 * Math.sin(state.time * 38) * Math.random()) : 1;
  const beamLen = panicMode ? 350 : 500;
  const spread = panicMode ? 0.25 : 0.34;

  if (darkness > 0) {
    lightCtx.globalCompositeOperation = "source-over";
    lightCtx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    lightCtx.fillStyle = panicMode
      ? `rgba(6, 2, 12, ${Math.min(0.9, darkness + 0.1)})`
      : `rgba(5, 7, 14, ${darkness})`;
    lightCtx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    lightCtx.globalCompositeOperation = "destination-out";
    const haloR = panicMode ? 72 : 118;
    const halo = lightCtx.createRadialGradient(px, py, 8, px, py, haloR);
    halo.addColorStop(0, `rgba(0,0,0,${0.95 * flicker})`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    lightCtx.fillStyle = halo;
    lightCtx.beginPath();
    lightCtx.arc(px, py, haloR, 0, Math.PI * 2);
    lightCtx.fill();

    const beam = lightCtx.createRadialGradient(px, py, 10, px, py, beamLen);
    beam.addColorStop(0, `rgba(0,0,0,${0.98 * flicker})`);
    beam.addColorStop(0.75, `rgba(0,0,0,${0.58 * flicker})`);
    beam.addColorStop(1, "rgba(0,0,0,0)");
    lightCtx.fillStyle = beam;
    lightCtx.beginPath();
    lightCtx.moveTo(px, py);
    lightCtx.arc(px, py, beamLen, angle - spread, angle + spread);
    lightCtx.closePath();
    lightCtx.fill();

    ctx.drawImage(lightCtx.canvas, 0, 0);
  }

  if (state.lightMode !== 1) {
    ctx.save();
    ctx.strokeStyle = "rgba(125, 211, 252, 0.35)";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, beamLen, angle - spread, angle + spread);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }
}