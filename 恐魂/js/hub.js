import { CANVAS_HEIGHT, CANVAS_WIDTH, CONTRACTS, FLOOR_Y, HOTSPOTS } from "./data.js";
import { keys, loadout, player, spawnParticles, state, playTone } from "./state.js";
import { drawLightOverlay } from "./render.js";

export function getNearestHotspot() {
  const pc = player.x + player.w * 0.5;
  return HOTSPOTS.find((h) => Math.abs(pc - h.x) < 78) || null;
}

export function enterHub(startBossFight) {
  state.screen = "hub";
  state.transitioning = false;
  state.doorOpenProgress = 0;
  state.ledgerOpen = false;
  state.activeNote = "";
  player.x = 220;
  player.y = FLOOR_Y;
  player.vx = 0;
  player.vy = 0;
  player.panic = false;
  player.fear = player.maxFear;
  player.soul = player.maxSoul;
  player.stamina = player.maxStamina;
  state.particles = [];
  state.wave = null;
  if (typeof startBossFight === "function") {
    state._startBossFight = startBossFight;
  }
}

export function updateHub(dt, startBossFight) {
  if (!state.transitioning && !state.ledgerOpen) {
    const dir = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    player.vx = dir * 270;
    player.x = Math.max(60, Math.min(975 - player.w, player.x + player.vx * dt));
  } else if (state.transitioning) {
    state.doorOpenProgress += dt * 1.1;
    if (state.doorOpenProgress >= 1.15) {
      startBossFight(state.selectedContract);
    }
  }
}

export function handleHubKeydown(e, startBossFight) {
  if (e.code === "Escape") {
    state.ledgerOpen = false;
    state.activeNote = "";
    return;
  }

  if (state.ledgerOpen) {
    if (e.code === "Digit1") { state.selectedContract = CONTRACTS[0]; state.ledgerOpen = false; }
    if (e.code === "Digit2") { state.selectedContract = CONTRACTS[1]; state.ledgerOpen = false; }
    if (e.code === "Digit3") { state.selectedContract = CONTRACTS[2]; state.ledgerOpen = false; }
    return;
  }

  if (e.code === "KeyE") {
    const near = getNearestHotspot();
    if (!near) { state.activeNote = ""; return; }
    if (near.id === "desk") {
      state.ledgerOpen = true;
      state.activeNote = "";
    } else if (near.id === "cot") {
      loadout.sedative = 2;
      loadout.censer = 2;
      state.activeNote = "已於休眠榻整頓完畢：薰衣草鎮靜劑與聖灰香囊皆已補滿。";
      spawnParticles(player.x + player.w * 0.5, player.y - 34, "#fde68a", 12, 110);
      playTone(540, 0.2, "sine", 0.04);
    } else if (near.id === "door") {
      state.activeNote = `已備妥${loadout.seal}，按 Enter 推開鐵閂門挑戰「${state.selectedContract.target}」。`;
    }
  }

  if (e.code === "Enter") {
    const near = getNearestHotspot();
    if (near && near.id === "door") {
      state.transitioning = true;
    }
  }
}

export function drawHub(ctx, lightCtx) {
  const wall = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  wall.addColorStop(0, "#192234");
  wall.addColorStop(1, "#253149");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, CANVAS_WIDTH, FLOOR_Y);

  // 窗戶
  ctx.fillStyle = "#2b3a55";
  ctx.fillRect(700, 145, 118, 128);
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 3;
  ctx.strokeRect(700, 145, 118, 128);
  ctx.beginPath();
  ctx.moveTo(759, 145); ctx.lineTo(759, 273);
  ctx.moveTo(700, 209); ctx.lineTo(818, 209);
  ctx.stroke();

  // 地板
  ctx.fillStyle = "#2d2520";
  ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, CANVAS_HEIGHT - FLOOR_Y);
  ctx.strokeStyle = "#64748b";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(CANVAS_WIDTH, FLOOR_Y);
  ctx.stroke();

  // 左側：休眠榻與苦艾茶几
  ctx.fillStyle = "#3b4c6b"; ctx.fillRect(72, FLOOR_Y - 42, 148, 42);
  ctx.fillStyle = "#94a3b8"; ctx.fillRect(78, FLOOR_Y - 56, 134, 16);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(82, FLOOR_Y - 68, 36, 14);
  ctx.fillStyle = "#6b4c35"; ctx.fillRect(272, FLOOR_Y - 34, 58, 34);
  ctx.fillStyle = "#c4b5fd"; ctx.fillRect(286, FLOOR_Y - 46, 9, 12);
  ctx.fillStyle = "#fde68a"; ctx.fillRect(304, FLOOR_Y - 44, 11, 10);

  // 中央：書架、委任卷軸架與工作桌
  ctx.fillStyle = "#334155"; ctx.fillRect(388, 225, 64, FLOOR_Y - 225);
  ctx.fillStyle = "#cbd5e1"; ctx.fillRect(470, 195, 175, 132);
  ctx.strokeStyle = "#475569"; ctx.lineWidth = 4; ctx.strokeRect(470, 195, 175, 132);
  ctx.fillStyle = "#fef3c7";
  ctx.fillRect(486, 212, 42, 54);
  ctx.fillRect(540, 220, 42, 50);
  ctx.fillRect(592, 215, 40, 52);
  ctx.fillStyle = "#5c4033"; ctx.fillRect(478, FLOOR_Y - 66, 152, 66);

  // 右側：鞋櫃與鐵閂門
  ctx.fillStyle = "#475569"; ctx.fillRect(838, FLOOR_Y - 52, 54, 52);
  const doorX = 905, doorY = FLOOR_Y - 195;
  ctx.fillStyle = "#0f172a"; ctx.fillRect(doorX, doorY, 106, 195);
  ctx.fillStyle = "#5c4335"; ctx.fillRect(doorX, doorY, Math.max(18, 106 - state.doorOpenProgress * 78), 195);
  ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 3; ctx.strokeRect(doorX, doorY, 106, 195);

  if (state.showGrid) {
    ctx.fillStyle = "#94a3b8";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    HOTSPOTS.forEach((h) => ctx.fillText(`${h.label} (x=${h.x})`, h.x, 46));
  }

  // 玩家
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(player.x, player.y - player.h, player.w, player.h);

  // 粒子
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  drawLightOverlay(ctx, lightCtx, "hub", false);

  // Hub HUD
  ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
  ctx.fillRect(20, 18, 590, 56);
  ctx.strokeStyle = "#5eead4";
  ctx.strokeRect(20, 18, 590, 56);
  ctx.textAlign = "left";
  ctx.fillStyle = "#99f6e4";
  ctx.font = "13px sans-serif";
  const doneTag = state.sealedIds.has(state.selectedContract.id) ? " [已封印]" : "";
  ctx.fillText(`目前委任：${state.selectedContract.title}（${state.selectedContract.target}）${doneTag}`, 32, 40);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px sans-serif";
  ctx.fillText(
    `武裝：${loadout.weapon} · ${loadout.lantern} · ${loadout.seal} | 薰衣草鎮靜劑 x${loadout.sedative} · 聖灰香囊 x${loadout.censer}`,
    32, 62
  );

  const near = getNearestHotspot();
  if (near && !state.transitioning && !state.ledgerOpen) {
    ctx.textAlign = "center";
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 15px sans-serif";
    let prompt = `[E] 整頓「${near.label}」`;
    if (near.id === "desk") prompt = "[E] 開啟獵魔委任簿";
    if (near.id === "door") prompt = `[Enter] 推開鐵閂門挑戰：${state.selectedContract.target}`;
    ctx.fillText(prompt, near.x, FLOOR_Y - 125);
  }

  if (state.ledgerOpen) {
    const bx = 250, by = 120, bw = 620, bh = 330;
    ctx.fillStyle = "rgba(15, 23, 42, 0.96)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("獵魔委任簿（按 1 / 2 / 3 簽署，Esc 或 E 關閉）", bx + 28, by + 44);

    CONTRACTS.forEach((c, idx) => {
      const y = by + 84 + idx * 74;
      const active = state.selectedContract.id === c.id;
      ctx.fillStyle = active ? "rgba(45, 212, 191, 0.16)" : "rgba(30, 41, 59, 0.72)";
      ctx.fillRect(bx + 28, y, bw - 56, 60);
      ctx.strokeStyle = active ? "#5eead4" : "#475569";
      ctx.strokeRect(bx + 28, y, bw - 56, 60);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "bold 15px sans-serif";
      const sealedText = state.sealedIds.has(c.id) ? " ✓已封印" : "";
      ctx.fillText(`[${c.id}] ${c.title} · ${c.target} (${c.rank})${sealedText}`, bx + 44, y + 25);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "13px sans-serif";
      ctx.fillText(c.brief, bx + 44, y + 46);
    });
  }

  if (state.activeNote && !state.ledgerOpen) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(140, CANVAS_HEIGHT - 86, CANVAS_WIDTH - 280, 56);
    ctx.strokeStyle = "#94a3b8";
    ctx.strokeRect(140, CANVAS_HEIGHT - 86, CANVAS_WIDTH - 280, 56);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "15px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(state.activeNote, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT - 52);
  }

  if (state.transitioning) {
    ctx.fillStyle = `rgba(6, 8, 14, ${Math.min(1, state.doorOpenProgress)})`;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = "#99f6e4";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`攜帶${loadout.seal}前往：${state.selectedContract.title}（${state.selectedContract.target}）`, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5);
  }
}