import { BOSS_PATTERNS, CANVAS_HEIGHT, CANVAS_WIDTH, FLOOR_Y, GRAVITY, SEAL_ZONE } from "./data.js";
import { keys, loadout, player, rectsOverlap, spawnParticles, state, playTone } from "./state.js";
import { drawLightOverlay } from "./render.js";

export function startBossFight(contract) {
  state.screen = "combat";
  state.combatPhase = "fighting";
  state.sealProgress = 0;
  state.wave = null;
  state.particles = [];

  player.x = 220;
  player.y = FLOOR_Y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.stamina = player.maxStamina;
  player.fear = player.maxFear;
  player.soul = player.maxSoul;
  player.panic = false;
  player.iFrameTimer = 0.5;
  player.dodgeTimer = 0;
  player.attackTimer = 0;

  state.boss = {
    contract,
    x: 800,
    y: FLOOR_Y,
    w: 74,
    h: 114,
    vx: 0,
    facing: -1,
    hp: contract.hp,
    maxHp: contract.hp,
    state: "idle",
    stateTimer: 0.85,
    patternIndex: 0,
    attackId: 0,
    hitPlayerThisSwing: false,
    hurtFlash: 0,
    dropY: 0,
    dropTargetX: 800,
    patterns: BOSS_PATTERNS
  };

  playTone(180, 0.25, "triangle", 0.06);
}

export function useSedative() {
  if (loadout.sedative <= 0 || player.itemCd > 0 || state.combatPhase === "dead") return;
  loadout.sedative -= 1;
  player.itemCd = 0.8;
  player.fear = Math.min(player.maxFear, player.fear + 55);
  if (player.fear >= 20) player.panic = false;
  playTone(620, 0.22, "sine", 0.05);
  spawnParticles(player.x + player.w * 0.5, player.y - 36, "#c4b5fd", 16, 130);
}

export function useCenser() {
  if (loadout.censer <= 0 || player.itemCd > 0 || state.combatPhase === "dead") return;
  loadout.censer -= 1;
  player.itemCd = 0.8;
  player.soul = Math.min(player.maxSoul, player.soul + 38);
  player.stamina = Math.min(player.maxStamina, player.stamina + 40);
  player.fear = Math.min(player.maxFear, player.fear + 18);
  if (player.fear >= 30) player.panic = false;
  playTone(490, 0.26, "sine", 0.05);
  spawnParticles(player.x + player.w * 0.5, player.y - 36, "#fde68a", 16, 130);
}

export function triggerDodge() {
  const cost = player.panic ? 28 : 22;
  if (player.dodgeCooldown > 0 || player.dodgeTimer > 0 || player.stamina < cost) return;
  player.stamina -= cost;
  player.dodgeTimer = 0.28;
  player.dodgeCooldown = 0.42;
  player.iFrameTimer = 0.34;
  player.attackTimer = 0;

  const dir = (keys.has("KeyA") ? -1 : 0) + (keys.has("KeyD") ? 1 : 0);
  player.facing = dir !== 0 ? dir : player.facing;
  player.vx = player.facing * 560;
  if (state.boss && state.boss.state === "active") {
    player.fear = Math.min(player.maxFear, player.fear + 4);
  }
  playTone(340, 0.09, "sine", 0.04);
  spawnParticles(player.x + player.w * 0.5, player.y - 16, "#9bb8ff", 7, 140);
}

export function triggerAttack() {
  if (player.attackCooldown > 0 || player.attackTimer > 0 || player.dodgeTimer > 0 || player.stamina < 14) return;
  player.stamina -= 14;
  player.attackTimer = 0.18;
  player.attackCooldown = 0.32;
  player.attackHitIds.clear();
  playTone(540, 0.08, "triangle", 0.05);
}

function damagePlayer(soulBase, fearBase, sourceX) {
  if (player.iFrameTimer > 0 || state.combatPhase !== "fighting") return;
  const scale = state.boss ? state.boss.contract.dmgScale : 1;
  const panicMult = player.panic ? 1.35 : 1.0;
  const soulDmg = Math.round(soulBase * scale * panicMult);
  const fearDmg = Math.round(fearBase * scale);

  player.soul = Math.max(0, player.soul - soulDmg);
  player.fear = Math.max(0, player.fear - fearDmg);
  player.fearGrace = 1.2;
  player.hurtFlash = 0.22;
  player.iFrameTimer = 0.55;
  player.vx = (player.x < sourceX ? -1 : 1) * 320;

  state.hitstop = 0.055;
  state.shake = Math.max(state.shake, 11);
  playTone(125, 0.22, "sawtooth", 0.07);
  spawnParticles(player.x + player.w * 0.5, player.y - player.h * 0.5, "#ff4d6d", 14, 250);

  if (player.fear <= 0 && !player.panic) {
    player.panic = true;
    playTone(80, 0.42, "triangle", 0.09);
  }
  if (player.soul <= 0) state.combatPhase = "dead";
}

export function updateCombat(dt) {
  const b = state.boss;
  if (!b) return;

  player.dodgeCooldown = Math.max(0, player.dodgeCooldown - dt);
  player.iFrameTimer = Math.max(0, player.iFrameTimer - dt);
  player.attackCooldown = Math.max(0, player.attackCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
  player.itemCd = Math.max(0, player.itemCd - dt);
  player.fearGrace = Math.max(0, player.fearGrace - dt);
  player.inputBufferAttack = Math.max(0, player.inputBufferAttack - dt);
  player.inputBufferDodge = Math.max(0, player.inputBufferDodge - dt);

  if (state.combatPhase !== "dead") {
    if (player.dodgeTimer > 0) {
      player.dodgeTimer -= dt;
    } else {
      const move = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
      const speed = player.panic ? 290 : 320;
      if (move !== 0) {
        player.vx += (move * speed - player.vx) * Math.min(1, dt * 16);
        if (player.attackTimer <= 0) player.facing = move;
      } else {
        player.vx *= Math.pow(0.001, dt);
      }
      player.stamina = Math.min(player.maxStamina, player.stamina + (player.panic ? 22 : 30) * dt);
    }

    if (player.inputBufferDodge > 0 && player.dodgeCooldown <= 0 && player.dodgeTimer <= 0) {
      player.inputBufferDodge = 0;
      triggerDodge();
    }
    if (player.inputBufferAttack > 0 && player.attackCooldown <= 0 && player.dodgeTimer <= 0) {
      player.inputBufferAttack = 0;
      triggerAttack();
    }
  }

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  if (player.y >= FLOOR_Y) {
    player.y = FLOOR_Y;
    player.vy = 0;
    player.onGround = true;
  } else {
    player.onGround = false;
  }
  player.x = Math.max(40, Math.min(CANVAS_WIDTH - 40 - player.w, player.x));

  // 銀蝕短劍判定
  if (player.attackTimer > 0) {
    player.attackTimer -= dt;
    const hitbox = {
      x: player.facing === 1 ? player.x + player.w : player.x - 68,
      y: player.y - player.h + 6,
      w: 68,
      h: player.h - 10
    };
    const bossBox = { x: b.x, y: b.y - b.h, w: b.w, h: b.h };
    if (state.combatPhase === "fighting" && !player.attackHitIds.has(b.attackId) && rectsOverlap(hitbox, bossBox)) {
      player.attackHitIds.add(b.attackId);
      b.hp = Math.max(0, b.hp - 24);
      b.hurtFlash = 0.14;
      player.fear = Math.min(player.maxFear, player.fear + 3.5);
      state.hitstop = 0.038;
      state.shake = Math.max(state.shake, 6);
      playTone(215, 0.1, "square", 0.04);
      spawnParticles(b.x + b.w * 0.5, b.y - b.h * 0.5, "#e2e8f0", 10, 220);

      if (b.hp <= 0) {
        state.combatPhase = "sealing";
        b.state = "downed";
        state.sealProgress = 0;
        playTone(440, 0.3, "sine", 0.06);
      }
    }
  }

  if (state.combatPhase === "fighting" && player.fearGrace <= 0) {
    const dist = Math.abs((player.x + player.w * 0.5) - (b.x + b.w * 0.5));
    player.fear = dist < 155
      ? Math.max(0, player.fear - 6.0 * dt)
      : Math.min(player.maxFear, player.fear + 2.2 * dt);
    if (player.fear <= 0) player.panic = true;
    else if (player.panic && player.fear >= 35) player.panic = false;
  }

  b.hurtFlash = Math.max(0, b.hurtFlash - dt);
  if (state.combatPhase === "sealing") {
    const inZone = Math.abs((player.x + player.w * 0.5) - SEAL_ZONE.x) <= SEAL_ZONE.radius;
    if (inZone && keys.has("KeyE")) {
      state.sealProgress += dt;
      if (Math.random() < 0.35) {
        spawnParticles(SEAL_ZONE.x + (Math.random() - 0.5) * 140, FLOOR_Y - 12, "#5eead4", 2, 95);
      }
      if (state.sealProgress >= SEAL_ZONE.target) {
        state.combatPhase = "victory";
        b.state = "sealed";
        state.sealedIds.add(b.contract.id);
        playTone(587, 0.45, "triangle", 0.07);
      }
    }
    return;
  }
  if (state.combatPhase !== "fighting") return;

  const pat = b.patterns[b.patternIndex];
  b.stateTimer -= dt;
  if (b.state === "idle") {
    const pc = player.x + player.w * 0.5;
    const bc = b.x + b.w * 0.5;
    b.facing = pc < bc ? -1 : 1;
    b.x += b.facing * b.contract.speed * dt;
    if (b.stateTimer <= 0) {
      b.state = "windup";
      b.stateTimer = pat.windup;
      b.attackId += 1;
      b.hitPlayerThisSwing = false;
      if (pat.name === "下砸") {
        b.dropTargetX = Math.max(90, Math.min(CANVAS_WIDTH - 160, player.x - 18));
        b.dropY = -280;
      }
      playTone(270, 0.14, "sawtooth", 0.035);
    }
  } else if (b.state === "windup") {
    if (pat.name === "下砸") {
      b.x += (b.dropTargetX - b.x) * Math.min(1, dt * 8);
      b.dropY = Math.min(-150, b.dropY + 260 * dt);
    }
    if (b.stateTimer <= 0) {
      b.state = "active";
      b.stateTimer = pat.active;
      if (pat.name === "橫劈") b.vx = b.facing * 420;
      else if (pat.name === "貼地波") {
        state.wave = {
          x: b.facing === -1 ? b.x - 12 : b.x + b.w + 12,
          vx: b.facing * 480,
          active: true,
          hit: false
        };
      } else if (pat.name === "下砸") {
        b.dropY = 0;
        state.shake = Math.max(state.shake, 14);
        playTone(95, 0.28, "square", 0.08);
      }
    }
  } else if (b.state === "active") {
    const pBox = { x: player.x + 6, y: player.y - player.h + 6, w: player.w - 12, h: player.h - 10 };
    if (pat.name === "橫劈") {
      b.x += b.vx * dt;
      b.vx *= Math.pow(0.05, dt);
      const swingBox = { x: b.facing === -1 ? b.x - 72 : b.x + b.w, y: b.y - b.h + 12, w: 72, h: b.h - 16 };
      if (!b.hitPlayerThisSwing && rectsOverlap(pBox, swingBox)) {
        b.hitPlayerThisSwing = true;
        damagePlayer(pat.soulDmg, pat.fearDmg, b.x + b.w * 0.5);
      }
    } else if (pat.name === "下砸") {
      const slamBox = { x: b.x - 75, y: FLOOR_Y - 38, w: b.w + 150, h: 38 };
      if (!b.hitPlayerThisSwing && rectsOverlap(pBox, slamBox)) {
        b.hitPlayerThisSwing = true;
        damagePlayer(pat.soulDmg, pat.fearDmg, b.x + b.w * 0.5);
      }
    }
    if (b.stateTimer <= 0) {
      b.state = "recovery";
      b.stateTimer = pat.recovery;
      b.vx = 0;
    }
  } else if (b.state === "recovery" && b.stateTimer <= 0) {
    b.state = "idle";
    b.stateTimer = 0.65;
    b.patternIndex = (b.patternIndex + 1) % b.patterns.length;
  }
  b.x = Math.max(70, Math.min(CANVAS_WIDTH - 70 - b.w, b.x));

  if (state.wave && state.wave.active) {
    state.wave.x += state.wave.vx * dt;
    const wBox = { x: state.wave.x - 18, y: FLOOR_Y - 34, w: 36, h: 34 };
    const pBox = { x: player.x + 6, y: player.y - player.h + 6, w: player.w - 12, h: player.h - 10 };
    if (!state.wave.hit && rectsOverlap(pBox, wBox)) {
      state.wave.hit = true;
      damagePlayer(pat.soulDmg, pat.fearDmg, state.wave.x);
    }
    if (state.wave.x < -60 || state.wave.x > CANVAS_WIDTH + 60) {
      state.wave = null;
    }
  }
}

export function drawCombat(ctx, lightCtx) {
  const b = state.boss;
  if (!b) return;

  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    state.shake = Math.max(0, state.shake - 42 * (1 / 60));
  }

  ctx.fillStyle = "#101420";
  ctx.fillRect(0, 0, CANVAS_WIDTH, FLOOR_Y);
  [130, 380, 630, 880, 1020].forEach((px) => {
    ctx.fillStyle = "#192133";
    ctx.fillRect(px - 22, 65, 44, FLOOR_Y - 65);
    ctx.strokeStyle = "#2d3a54";
    ctx.strokeRect(px - 22, 65, 44, FLOOR_Y - 65);
  });

  ctx.fillStyle = "#1b2030";
  ctx.fillRect(0, FLOOR_Y, CANVAS_WIDTH, CANVAS_HEIGHT - FLOOR_Y);
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(CANVAS_WIDTH, FLOOR_Y);
  ctx.stroke();

  if (state.combatPhase === "sealing" || state.combatPhase === "victory") {
    ctx.strokeStyle = state.combatPhase === "victory" ? "#5eead4" : "#38bdf8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(SEAL_ZONE.x, SEAL_ZONE.y, SEAL_ZONE.radius, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    const r = Math.min(1, state.sealProgress / SEAL_ZONE.target);
    ctx.fillStyle = "rgba(94, 234, 212, 0.25)";
    ctx.beginPath();
    ctx.ellipse(SEAL_ZONE.x, SEAL_ZONE.y, SEAL_ZONE.radius * r, 18 * r, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const pat = b.patterns[b.patternIndex];
  if (b.state === "windup" && state.combatPhase === "fighting") {
    const p = 1 - b.stateTimer / pat.windup;
    ctx.fillStyle = `rgba(255, 68, 92, ${0.16 + p * 0.28})`;
    if (pat.name === "橫劈") {
      ctx.fillRect(b.facing === -1 ? b.x - 72 : b.x + b.w, b.y - b.h + 12, 72, b.h - 16);
    } else if (pat.name === "貼地波") {
      ctx.fillRect(0, FLOOR_Y - 34, CANVAS_WIDTH, 34);
    } else if (pat.name === "下砸") {
      ctx.fillRect(b.dropTargetX - 75, FLOOR_Y - 38, b.w + 150, 38);
    }
  }

  if (b.state !== "sealed") {
    const by = b.y - b.h + (b.state === "windup" && pat.name === "下砸" ? b.dropY : 0);
    ctx.fillStyle = b.hurtFlash > 0 ? "#ffffff" : (b.state === "downed" ? "#475569" : b.contract.color);
    ctx.fillRect(b.x, by, b.w, b.h);
    ctx.fillStyle = b.state === "windup" ? "#ff2a4b" : b.contract.eye;
    ctx.fillRect(b.facing === -1 ? b.x + 14 : b.x + b.w - 24, by + 24, 10, 8);
  }

  if (state.wave && state.wave.active) {
    ctx.fillStyle = "#e11d48";
    ctx.fillRect(state.wave.x - 18, FLOOR_Y - 34, 36, 34);
  }

  ctx.save();
  if (player.dodgeTimer > 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = player.hurtFlash > 0 ? "#ffffff" : (player.panic ? "#a78bfa" : "#e2e8f0");
  ctx.fillRect(player.x, player.y - player.h, player.w, player.h);
  if (player.attackTimer > 0) {
    const ax = player.facing === 1 ? player.x + player.w : player.x - 68;
    ctx.fillStyle = "rgba(186, 230, 253, 0.8)";
    ctx.fillRect(ax, player.y - player.h + 10, 68, player.h - 18);
  }
  ctx.restore();

  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  drawLightOverlay(ctx, lightCtx, "combat", player.panic);

  if (player.panic) {
    const pulse = 0.22 + 0.14 * Math.sin(state.time * 9);
    const vig = ctx.createRadialGradient(
      CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5, CANVAS_HEIGHT * 0.25,
      CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.5, CANVAS_WIDTH * 0.65
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, `rgba(190, 18, 60, ${pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  // 雙血條與道具欄
  ctx.fillStyle = "#171a26"; ctx.fillRect(28, 22, 300, 18);
  ctx.fillStyle = player.panic ? "#c026d3" : "#5eead4";
  ctx.fillRect(28, 22, 300 * (player.fear / player.maxFear), 18);
  ctx.fillStyle = "#f8fafc"; ctx.font = "12px sans-serif"; ctx.textAlign = "left";
  ctx.fillText(player.panic ? "恐懼度 [恐慌狀態 — 承傷 1.35x]" : "恐懼度", 34, 35);

  ctx.fillStyle = "#171a26"; ctx.fillRect(28, 46, 300, 22);
  ctx.fillStyle = "#e11d48";
  ctx.fillRect(28, 46, 300 * (player.soul / player.maxSoul), 22);
  ctx.fillStyle = "#fff";
  ctx.fillText(`魂氣 ${Math.ceil(player.soul)} / ${player.maxSoul}`, 34, 61);

  ctx.fillStyle = "#171a26"; ctx.fillRect(28, 74, 210, 10);
  ctx.fillStyle = "#f59e0b";
  ctx.fillRect(28, 74, 210 * (player.stamina / player.maxStamina), 10);

  ctx.fillStyle = "#e2e8f0"; ctx.font = "13px sans-serif";
  ctx.fillText(`[Q] 薰衣草鎮靜劑 x${loadout.sedative}   [C] 聖灰香囊 x${loadout.censer}`, 28, 104);

  // Boss 血條
  ctx.fillStyle = "#171a26"; ctx.fillRect(CANVAS_WIDTH - 388, 22, 360, 20);
  ctx.fillStyle = "#be123c";
  ctx.fillRect(CANVAS_WIDTH - 388, 22, 360 * Math.max(0, b.hp / b.maxHp), 20);
  ctx.fillStyle = "#f8fafc"; ctx.textAlign = "right";
  ctx.fillText(`${b.contract.target} · ${b.state === "windup" ? "蓄力: " + pat.name : b.state}`, CANVAS_WIDTH - 36, 37);

  ctx.textAlign = "center";
  if (state.combatPhase === "sealing") {
    ctx.fillStyle = "#5eead4"; ctx.font = "bold 22px sans-serif";
    ctx.fillText(`站在中央法陣內按住 [E] 施展「蝕魂印記」(${Math.round((state.sealProgress / SEAL_ZONE.target) * 100)}%)`, CANVAS_WIDTH * 0.5, 128);
  } else if (state.combatPhase === "dead") {
    ctx.fillStyle = "#fb7185"; ctx.font = "bold 34px sans-serif";
    ctx.fillText("魂氣散逸 — 按 [Enter] 或 [R] 返回住家事務所", CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.46);
  } else if (state.combatPhase === "victory") {
    ctx.fillStyle = "#5eead4"; ctx.font = "bold 34px sans-serif";
    ctx.fillText(`「${b.contract.target}」已收容封印 — 按 [Enter] 返回住家事務所`, CANVAS_WIDTH * 0.5, CANVAS_HEIGHT * 0.46);
  }

  ctx.restore();
}