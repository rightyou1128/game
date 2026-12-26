import { CANVAS_HEIGHT, CANVAS_WIDTH, FLOOR_Y } from "./data.js";
import { keys, mouse, player, state, updateParticles, playTone } from "./state.js";
import { enterHub, handleHubKeydown, updateHub, drawHub } from "./hub.js";
import { drawCombat, startBossFight, triggerAttack, triggerDodge, updateCombat, useCenser, useSedative } from "./combat.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const hintBar = document.getElementById("hintBar");

const lightCanvas = document.createElement("canvas");
lightCanvas.width = CANVAS_WIDTH;
lightCanvas.height = CANVAS_HEIGHT;
const lightCtx = lightCanvas.getContext("2d");

function updateHint() {
  if (state.screen === "hub") {
    hintBar.innerHTML = `<kbd>A</kbd><kbd>D</kbd> 走動 · <kbd>E</kbd> 互動/開獵魔委任簿 · <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 簽署委任 · <kbd>Enter</kbd> 推開鐵閂門 · <kbd>L</kbd> 光影 · <kbd>G</kbd> 尺規`;
  } else {
    hintBar.innerHTML = `<kbd>A</kbd><kbd>D</kbd> 移動 · <kbd>Space</kbd> 跳躍 · <kbd>Shift</kbd> 翻滾 · <kbd>左鍵</kbd> 銀蝕短劍 · <kbd>Q</kbd> 薰衣草鎮靜劑 · <kbd>C</kbd> 聖灰香囊 · <kbd>E</kbd> 蝕魂印記 · <kbd>L</kbd> 光影 · <kbd>R</kbd> 回事務所`;
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const prevScreen = state.screen;
  if (state.hitstop > 0) {
    state.hitstop -= dt;
  } else {
    state.time += dt;
    if (state.screen === "hub") updateHub(dt, startBossFight);
    else updateCombat(dt);
    updateParticles(dt);
  }
  if (state.screen !== prevScreen) updateHint();

  if (state.screen === "hub") drawHub(ctx, lightCtx);
  else drawCombat(ctx, lightCtx);

  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (e) => {
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);
  if (e.code === "KeyL") state.lightMode = (state.lightMode + 1) % 3;
  if (e.code === "KeyG") state.showGrid = !state.showGrid;

  if (state.screen === "hub") {
    handleHubKeydown(e, startBossFight);
  } else {
    if (e.code === "Space" && player.onGround && state.combatPhase !== "dead") {
      player.vy = -760;
      player.onGround = false;
      playTone(260, 0.08, "sine", 0.03);
    }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      player.inputBufferDodge = 0.14;
      triggerDodge();
    }
    if (e.code === "KeyQ") useSedative();
    if (e.code === "KeyC") useCenser();
    if (e.code === "KeyR") {
      enterHub(startBossFight);
      updateHint();
    }
    if (e.code === "Enter" && (state.combatPhase === "dead" || state.combatPhase === "victory")) {
      enterHub(startBossFight);
      updateHint();
    }
  }
});

window.addEventListener("keyup", (e) => keys.delete(e.code));

canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH;
  mouse.y = ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT;
});

canvas.addEventListener("mousedown", (e) => {
  if (state.screen === "combat" && e.button === 0 && state.combatPhase === "fighting") {
    player.inputBufferAttack = 0.14;
    triggerAttack();
  }
});

updateHint();
requestAnimationFrame(loop);