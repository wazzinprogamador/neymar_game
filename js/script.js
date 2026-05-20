/* ============================================================
   NEYMAR RUN — Copa do Mundo 2026
   js/script.js
   ============================================================ */
 
'use strict';
 
/* ── Utilitários ─────────────────────────────────────────── */
const $ = id => document.getElementById(id);
const rand = (min, max) => Math.random() * (max - min) + min;
const randInt = (min, max) => Math.floor(rand(min, max + 1));
 
/* ── Referências DOM ─────────────────────────────────────── */
const canvas          = $('gameCanvas');
const ctx             = canvas.getContext('2d');
const introScreen     = $('intro-screen');
const startBtn        = $('start-btn');
const gameoverOverlay = $('gameover-overlay');
const restartBtn      = $('restart-btn');
const scoreDisplay    = $('score-display');
const highscoreDisp   = $('highscore-display');
const goScoreVal      = $('go-score-val');
const goBestVal       = $('go-best-val');
const sceneMsg        = $('scene-msg');
 
/* ============================================================
   ESTADO GLOBAL
   ============================================================ */
const G = {
  /* dimensões lógicas (o canvas interno tem resolução fixa) */
  W: 900, H: 380,
 
  /* física */
  gravity:   0.55,
  jumpForce: -13.5,
 
  /* velocidade */
  speed:       5.0,
  speedMax:    14.0,
  speedInc:    0.0006,
 
  /* pontuação */
  score:      0,
  highscore:  parseInt(localStorage.getItem('neymar_hs') || '0', 10),
  scoreTick:  0,        // acumula frames para pontuar
 
  /* estado */
  running:    false,
  gameOver:   false,
  nightMode:  false,
  nightAlpha: 0,        // 0=dia, 1=noite completa
 
  /* frame counter para partículas e animações */
  frame: 0,
};
 
/* ============================================================
   PERSONAGEM — NEYMAR (desenhado via Canvas API)
   ============================================================ */
const player = {
  x: 100,
  y: 0,           // definido em resize
  w: 54,
  h: 72,
  vy: 0,
  grounded: true,
  jumpCount: 0,   // duplo pulo
  maxJumps: 2,
  legFrame: 0,    // frame de animação das pernas
  legTimer: 0,
};
 
function playerGroundY() {
  return G.H - groundHeight() - player.h;
}
 
function groundHeight() { return Math.round(G.H * 0.22); }
 
/* ─── DESENHO DO PERSONAGEM ─────────────────────────────── */
function drawPlayer() {
  const { x, y, w, h } = player;
  const cx = x + w / 2;
  const isJumping = !player.grounded;
 
  ctx.save();
 
  /* ── sombra no chão ── */
  const shadowY = playerGroundY() + player.h + 4;
  const shadowScale = player.grounded ? 1 : Math.max(0.3, 1 - (playerGroundY() - y) / 180);
  ctx.save();
  ctx.globalAlpha = 0.3 * shadowScale;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(cx, shadowY, (w / 2) * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
 
  /* ── brilho de energia ao redor ── */
  const glowGrad = ctx.createRadialGradient(cx, y + h / 2, 10, cx, y + h / 2, 55);
  glowGrad.addColorStop(0, 'rgba(0,156,59,0.20)');
  glowGrad.addColorStop(1, 'rgba(0,156,59,0)');
  ctx.fillStyle = glowGrad;
  ctx.fillRect(x - 20, y - 10, w + 40, h + 20);
 
  /* ── PERNAS / ANIMAÇÃO DE CORRIDA ── */
  if (!isJumping) {
    player.legTimer++;
    if (player.legTimer > 5) { player.legFrame = (player.legFrame + 1) % 4; player.legTimer = 0; }
  }
  drawLegs(x, y, w, h, isJumping);
 
  /* ── CORPO — uniforme Brasil ── */
  const bodyGrad = ctx.createLinearGradient(x, y + 16, x + w, y + h - 20);
  bodyGrad.addColorStop(0, '#00c040');
  bodyGrad.addColorStop(0.5, '#009C3B');
  bodyGrad.addColorStop(1, '#007a2f');
  ctx.fillStyle = bodyGrad;
  roundRect(ctx, x + 5, y + 22, w - 10, h - 42, 10);
  ctx.fill();
 
  /* listras laterais amarelas */
  ctx.fillStyle = 'rgba(255,215,0,0.85)';
  roundRect(ctx, x + 5, y + 22, 6, h - 42, [10, 0, 0, 10]);
  ctx.fill();
  roundRect(ctx, x + w - 11, y + 22, 6, h - 42, [0, 10, 10, 0]);
  ctx.fill();
 
  /* número 10 */
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `bold ${Math.round(w * 0.28)}px 'Bebas Neue', sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('10', cx, y + h - 28);
 
  /* ── CABEÇA ── */
  /* pescoço */
  ctx.fillStyle = '#c68642';
  ctx.fillRect(cx - 6, y + 14, 12, 14);
 
  /* cabeça */
  const headGrad = ctx.createRadialGradient(cx - 4, y + 5, 4, cx, y + 8, 18);
  headGrad.addColorStop(0, '#e0a060');
  headGrad.addColorStop(1, '#b87030');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(cx, y + 10, 18, 0, Math.PI * 2);
  ctx.fill();
 
  /* cabelo estilizado */
  ctx.fillStyle = '#1a0a00';
  ctx.beginPath();
  ctx.arc(cx, y + 4, 18, Math.PI, 0);
  ctx.fill();
  /* mechas / estilo Neymar */
  ctx.fillStyle = '#ffe066';
  ctx.beginPath();
  ctx.ellipse(cx - 8, y - 2, 5, 8, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0a00';
  ctx.beginPath();
  ctx.arc(cx, y - 6, 14, Math.PI + 0.2, 0 - 0.2);
  ctx.fill();
 
  /* olhos */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(cx - 6, y + 9, 4, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 6, y + 9, 4, 3.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1a0a00';
  ctx.beginPath(); ctx.arc(cx - 5, y + 9, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 7, y + 9, 2.2, 0, Math.PI * 2); ctx.fill();
  /* brilho dos olhos */
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx - 4, y + 8, 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 8, y + 8, 0.8, 0, Math.PI * 2); ctx.fill();
 
  /* sobrancelha */
  ctx.strokeStyle = '#1a0a00';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 10, y + 5); ctx.lineTo(cx - 2, y + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 3,  y + 6); ctx.lineTo(cx + 11, y + 5); ctx.stroke();
 
  /* sorriso / boca */
  ctx.strokeStyle = '#5a2800';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx + 1, y + 14, 5, 0.2, Math.PI - 0.2);
  ctx.stroke();
 
  /* ── BRAÇOS ── */
  drawArms(x, y, w, h, isJumping);
 
  /* ── CHUTEIRA / PÉ ── */
  /* já desenhado nas pernas */
 
  ctx.restore();
}
 
function drawLegs(x, y, w, h, jumping) {
  const hipY = y + h - 20;
  const legW = 14;
  const legH = 26;
  const cx = x + w / 2;
 
  /* poses das pernas por frame */
  const poses = [
    [14, 0, -10, 14],   // frame 0
    [8, 8, -6, 8],      // frame 1
    [0, 14, 10, 0],     // frame 2
    [-6, 8, 8, -4],     // frame 3 (corrida)
  ];
  const [lAngle, lKnee, rAngle, rKnee] = jumping
    ? [-20, 14, 20, -10]
    : poses[player.legFrame];
 
  /* calção */
  ctx.fillStyle = '#002776';
  roundRect(ctx, x + 6, hipY - 12, w - 12, 18, 6);
  ctx.fill();
 
  /* perna esquerda */
  ctx.save();
  ctx.translate(cx - 10, hipY);
  ctx.rotate((lAngle * Math.PI) / 180);
  ctx.fillStyle = '#c68642';
  roundRect(ctx, -legW / 2, 0, legW, legH, 5);
  ctx.fill();
  /* meião */
  ctx.fillStyle = '#fff';
  roundRect(ctx, -legW / 2, legH - 10, legW, 10, [0, 0, 4, 4]);
  ctx.fill();
  /* chuteira */
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.ellipse(0, legH + 5, legW / 2 + 2, 7, (lKnee * Math.PI) / 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
 
  /* perna direita */
  ctx.save();
  ctx.translate(cx + 10, hipY);
  ctx.rotate((rAngle * Math.PI) / 180);
  ctx.fillStyle = '#b05e30';
  roundRect(ctx, -legW / 2, 0, legW, legH, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  roundRect(ctx, -legW / 2, legH - 10, legW, 10, [0, 0, 4, 4]);
  ctx.fill();
  ctx.fillStyle = '#ffd700';
  ctx.beginPath();
  ctx.ellipse(0, legH + 5, legW / 2 + 2, 7, (rKnee * Math.PI) / 180, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
 
function drawArms(x, y, w, h, jumping) {
  const shoulderY = y + 26;
  const cx = x + w / 2;
  const armAngle = jumping ? -40 : Math.sin(G.frame * 0.25) * 28;
 
  ctx.strokeStyle = '#c68642';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
 
  /* braço esquerdo */
  ctx.save();
  ctx.translate(cx - 16, shoulderY);
  ctx.rotate(((armAngle + 20) * Math.PI) / 180);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.restore();
 
  /* braço direito */
  ctx.save();
  ctx.translate(cx + 16, shoulderY);
  ctx.rotate(((-armAngle + 20) * Math.PI) / 180);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.restore();
}
 
/* ─── Utilitário roundRect ───────────────────────────────── */
function roundRect(ctx, x, y, w, h, r) {
  if (typeof r === 'number') r = [r, r, r, r];
  ctx.beginPath();
  ctx.moveTo(x + r[0], y);
  ctx.lineTo(x + w - r[1], y);
  ctx.arcTo(x + w, y,     x + w, y + h, r[1]);
  ctx.arcTo(x + w, y + h, x,     y + h, r[2]);
  ctx.arcTo(x,     y + h, x,     y,     r[3]);
  ctx.arcTo(x,     y,     x + w, y,     r[0]);
  ctx.closePath();
}
 
/* ============================================================
   OBSTÁCULOS
   ============================================================ */
const obstacles = [];
let obstacleCooldown = 0;
 
/* Tipos de obstáculos temáticos */
const OBS_TYPES = [
  'cone',   // cone de treinamento
  'wall',   // barreira de campo
  'ball',   // bola de futebol quicando
  'banner', // placa da torcida
];
 
function spawnObstacle() {
  const gH = groundHeight();
  const type = OBS_TYPES[randInt(0, OBS_TYPES.length - 1)];
  let w, h, extra = {};
 
  switch (type) {
    case 'cone':   w = 28;  h = randInt(38, 58); break;
    case 'wall':   w = randInt(18, 30); h = randInt(55, 90); break;
    case 'ball':   w = 36;  h = 36; extra.bounceOffset = 0; extra.bounceDir = 1; break;
    case 'banner': w = randInt(24, 38); h = randInt(60, 100); break;
    default:       w = 28;  h = 50;
  }
 
  obstacles.push({
    type,
    x: G.W + 30,
    y: G.H - gH - h,
    w, h,
    ...extra,
  });
}
 
function updateObstacles() {
  obstacleCooldown--;
 
  /* intervalo aleatório entre obstáculos, diminui com a velocidade */
  if (obstacleCooldown <= 0) {
    spawnObstacle();
    const minGap = Math.max(45, 90 - G.speed * 5);
    obstacleCooldown = randInt(minGap, minGap + 55);
  }
 
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const o = obstacles[i];
    o.x -= G.speed;
 
    /* bola quica */
    if (o.type === 'ball') {
      o.bounceOffset += o.bounceDir * 2.5;
      if (o.bounceOffset > 22 || o.bounceOffset <= 0) o.bounceDir *= -1;
      o.y = G.H - groundHeight() - o.h - o.bounceOffset;
    }
 
    if (o.x + o.w < -10) obstacles.splice(i, 1);
  }
}
 
function drawObstacle(o) {
  ctx.save();
 
  /* sombra */
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, G.H - groundHeight() + 5, o.w / 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
 
  switch (o.type) {
    case 'cone':   drawCone(o);   break;
    case 'wall':   drawWall(o);   break;
    case 'ball':   drawBall(o);   break;
    case 'banner': drawBanner(o); break;
  }
  ctx.restore();
}
 
function drawCone(o) {
  /* cone laranja listrado */
  const tip = { x: o.x + o.w / 2, y: o.y };
  const bot = { x: o.x, bx: o.x + o.w, y: o.y + o.h };
 
  const g = ctx.createLinearGradient(tip.x, tip.y, tip.x, bot.y);
  g.addColorStop(0, '#ff9000');
  g.addColorStop(0.45, '#ff6000');
  g.addColorStop(0.5, '#fff');
  g.addColorStop(0.55, '#ff6000');
  g.addColorStop(1, '#cc3000');
 
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(bot.bx, bot.y);
  ctx.lineTo(bot.x, bot.y);
  ctx.closePath();
  ctx.fill();
 
  /* base */
  ctx.fillStyle = '#cc3000';
  roundRect(ctx, o.x - 4, o.y + o.h - 8, o.w + 8, 8, 3);
  ctx.fill();
 
  /* brilho */
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y + 4);
  ctx.lineTo(tip.x + o.w * 0.3, bot.y - 8);
  ctx.lineTo(tip.x, bot.y - 8);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
}
 
function drawWall(o) {
  /* barreira de campo verde/amarela */
  const g = ctx.createLinearGradient(o.x, o.y, o.x + o.w, o.y);
  g.addColorStop(0, '#007a2f');
  g.addColorStop(0.5, '#009C3B');
  g.addColorStop(1, '#007a2f');
 
  ctx.fillStyle = g;
  roundRect(ctx, o.x, o.y, o.w, o.h, 5);
  ctx.fill();
 
  /* listras amarelas */
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = 'rgba(255,215,0,0.7)';
    ctx.fillRect(o.x, o.y + (o.h / 4) * (i + 0.5), o.w, 4);
  }
 
  /* borda */
  ctx.strokeStyle = 'rgba(255,215,0,0.5)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, o.x, o.y, o.w, o.h, 5);
  ctx.stroke();
}
 
function drawBall(o) {
  const cx = o.x + o.w / 2;
  const cy = o.y + o.h / 2;
  const r = o.w / 2;
 
  /* bola base */
  const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.6, '#e8e8e8');
  g.addColorStop(1, '#aaa');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
 
  /* hexágonos pretos */
  ctx.fillStyle = '#222';
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1;
  const hexes = [
    [0, 0], [r * 0.55, -r * 0.45], [-r * 0.55, -r * 0.45],
    [r * 0.55, r * 0.45], [-r * 0.55, r * 0.45],
  ];
  hexes.forEach(([dx, dy]) => {
    ctx.beginPath();
    for (let a = 0; a < 6; a++) {
      const angle = (a * Math.PI) / 3 + G.frame * 0.04;
      const hx = cx + dx + Math.cos(angle) * r * 0.25;
      const hy = cy + dy + Math.sin(angle) * r * 0.25;
      a === 0 ? ctx.moveTo(hx, hy) : ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
  });
 
  /* sombra sob a bola */
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(cx, G.H - groundHeight() + 4, r * 0.8, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}
 
function drawBanner(o) {
  /* poste */
  const postW = 6;
  const postG = ctx.createLinearGradient(o.x, 0, o.x + postW, 0);
  postG.addColorStop(0, '#888'); postG.addColorStop(1, '#bbb');
  ctx.fillStyle = postG;
  ctx.fillRect(o.x + o.w / 2 - 3, o.y, postW, o.h);
 
  /* bandeira/banner brasil */
  const bx = o.x - 8;
  const bh = Math.min(o.h * 0.5, 50);
  const bw = o.w + 20;
 
  /* verde */
  ctx.fillStyle = '#009C3B';
  roundRect(ctx, bx, o.y + 6, bw, bh, 4);
  ctx.fill();
 
  /* losango amarelo */
  ctx.fillStyle = '#FFD700';
  ctx.beginPath();
  ctx.moveTo(bx + bw / 2, o.y + 12);
  ctx.lineTo(bx + bw - 6, o.y + 6 + bh / 2);
  ctx.lineTo(bx + bw / 2, o.y + bh);
  ctx.lineTo(bx + 6, o.y + 6 + bh / 2);
  ctx.closePath();
  ctx.fill();
 
  /* círculo azul */
  ctx.fillStyle = '#002776';
  ctx.beginPath();
  ctx.arc(bx + bw / 2, o.y + 6 + bh / 2, bh * 0.22, 0, Math.PI * 2);
  ctx.fill();
 
  /* estrela */
  ctx.fillStyle = '#FFD700';
  ctx.font = `${Math.round(bh * 0.2)}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', bx + bw / 2, o.y + 6 + bh / 2);
  ctx.textBaseline = 'alphabetic';
}
 
/* ============================================================
   CENÁRIO — FUNDO / PARALLAX
   ============================================================ */
 
/* ─── Stars (noite) ─────────────────────────────────────── */
const stars = Array.from({ length: 90 }, () => ({
  x: rand(0, 900), y: rand(0, 200),
  r: rand(0.5, 2.2),
  twinkle: rand(0, Math.PI * 2),
}));
 
/* ─── Partículas de luz ─────────────────────────────────── */
const particles = Array.from({ length: 30 }, () => resetParticle({}));
function resetParticle(p) {
  p.x = rand(0, 900);
  p.y = rand(0, G.H - groundHeight() - 20);
  p.vy = rand(-0.3, -0.8);
  p.vx = rand(-0.2, 0.2);
  p.r = rand(1, 3);
  p.alpha = rand(0.3, 0.9);
  p.life = 1;
  return p;
}
 
/* ─── Nuvens ────────────────────────────────────────────── */
const clouds = Array.from({ length: 6 }, (_, i) => ({
  x: rand(0, 900), y: rand(20, 120), w: rand(80, 180), h: rand(35, 60),
  speed: rand(0.3, 0.7),
}));
 
function drawBackground() {
  const night = G.nightAlpha;
 
  /* ── Gradiente do céu ── */
  const skyTop = lerpColor('#0d2040', '#05080f', night);
  const skyBot = lerpColor('#1e4a7a', '#0a1020', night);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, G.H * 0.65);
  skyGrad.addColorStop(0, skyTop);
  skyGrad.addColorStop(1, skyBot);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, G.W, G.H);
 
  /* ── Sol / Lua ── */
  if (night < 0.5) drawSun();
  if (night > 0.1) drawMoon(night);
 
  /* ── Estrelas (noite) ── */
  if (night > 0.15) drawStars(night);
 
  /* ── Holofotes do estádio (dia) ── */
  if (night < 0.7) drawFloodlights(1 - night);
 
  /* ── Estádio ao fundo (silhueta) ── */
  drawStadiumSilhouette(night);
 
  /* ── Nuvens ── */
  drawClouds(night);
 
  /* ── Partículas de luz / confetes ── */
  drawParticles(night);
}
 
function drawSun() {
  const sx = G.W * 0.82, sy = 55, sr = 36;
  /* halo externo */
  const halo = ctx.createRadialGradient(sx, sy, sr, sx, sy, sr + 55);
  halo.addColorStop(0, 'rgba(255,220,80,0.25)');
  halo.addColorStop(1, 'rgba(255,150,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(sx, sy, sr + 55, 0, Math.PI * 2); ctx.fill();
 
  /* sol */
  const sunG = ctx.createRadialGradient(sx - 8, sy - 8, 4, sx, sy, sr);
  sunG.addColorStop(0, '#fffde0'); sunG.addColorStop(0.6, '#ffd700'); sunG.addColorStop(1, '#ff9900');
  ctx.fillStyle = sunG;
  ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
}
 
function drawMoon(alpha) {
  ctx.save();
  ctx.globalAlpha = Math.min(alpha * 1.5, 1);
  const mx = G.W * 0.82, my = 55, mr = 30;
 
  /* halo */
  const moonHalo = ctx.createRadialGradient(mx, my, mr, mx, my, mr + 40);
  moonHalo.addColorStop(0, 'rgba(180,160,255,0.3)');
  moonHalo.addColorStop(1, 'rgba(100,80,200,0)');
  ctx.fillStyle = moonHalo;
  ctx.beginPath(); ctx.arc(mx, my, mr + 40, 0, Math.PI * 2); ctx.fill();
 
  /* lua */
  const moonG = ctx.createRadialGradient(mx - 8, my - 6, 4, mx, my, mr);
  moonG.addColorStop(0, '#fffde8'); moonG.addColorStop(0.7, '#e8e0c0'); moonG.addColorStop(1, '#c8b880');
  ctx.fillStyle = moonG;
  ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
 
  /* cratera */
  ctx.globalAlpha *= 0.2;
  ctx.fillStyle = '#888';
  ctx.beginPath(); ctx.arc(mx + 8, my + 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(mx - 6, my + 9, 4, 0, Math.PI * 2); ctx.fill();
 
  ctx.restore();
}
 
function drawStars(alpha) {
  ctx.save();
  stars.forEach(s => {
    s.twinkle += 0.03;
    const twinkleFactor = 0.5 + 0.5 * Math.sin(s.twinkle);
    ctx.globalAlpha = Math.min(alpha * twinkleFactor * 0.9, 0.9);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}
 
function drawFloodlights(intensity) {
  if (intensity < 0.05) return;
  ctx.save();
  ctx.globalAlpha = 0.07 * intensity;
  /* feixes de luz do estádio */
  [[130, 0], [450, 0], [770, 0]].forEach(([lx, ly]) => {
    const beam = ctx.createLinearGradient(lx, ly, lx + 80, G.H * 0.55);
    beam.addColorStop(0, 'rgba(255,255,220,0.9)');
    beam.addColorStop(1, 'rgba(255,255,220,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx - 60, G.H * 0.55);
    ctx.lineTo(lx + 60, G.H * 0.55);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}
 
function drawStadiumSilhouette(night) {
  /* arquibancada simplificada */
  const baseY = G.H - groundHeight() + 2;
  const c = lerpColor('rgba(10,30,60,0.5)', 'rgba(5,5,20,0.7)', night);
  ctx.fillStyle = c;
 
  /* tribuna esquerda */
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(0, baseY - 90);
  for (let i = 0; i < 12; i++) {
    const tx = (i / 11) * 260;
    ctx.lineTo(tx, baseY - 90 + Math.sin(i * 0.6) * 14 + i * 2);
  }
  ctx.lineTo(260, baseY);
  ctx.closePath();
  ctx.fill();
 
  /* tribuna direita */
  ctx.beginPath();
  ctx.moveTo(G.W, baseY);
  ctx.lineTo(G.W, baseY - 95);
  for (let i = 0; i < 12; i++) {
    const tx = G.W - (i / 11) * 260;
    ctx.lineTo(tx, baseY - 95 + Math.sin(i * 0.6) * 14 + i * 2);
  }
  ctx.lineTo(G.W - 260, baseY);
  ctx.closePath();
  ctx.fill();
 
  /* janelas / torcida pontilhada */
  const torcidaCol = night > 0.5
    ? 'rgba(255,200,80,0.25)'
    : 'rgba(255,255,255,0.2)';
  ctx.fillStyle = torcidaCol;
  for (let i = 0; i < 60; i++) {
    const dotX = rand(4, 255);
    const dotY = baseY - rand(10, 85);
    ctx.beginPath();
    ctx.arc(dotX, dotY, rand(1, 2.5), 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 60; i++) {
    const dotX = G.W - rand(4, 255);
    const dotY = baseY - rand(10, 90);
    ctx.beginPath();
    ctx.arc(dotX, dotY, rand(1, 2.5), 0, Math.PI * 2);
    ctx.fill();
  }
}
 
function drawClouds(night) {
  ctx.save();
  clouds.forEach(c => {
    c.x -= c.speed * (G.speed / G.speedMax) * 0.6 + 0.15;
    if (c.x + c.w < 0) { c.x = G.W + 20; c.y = rand(20, 110); }
 
    ctx.globalAlpha = night > 0.5 ? 0.05 : 0.18 - night * 0.15;
    ctx.fillStyle = '#fff';
    /* nuvem com 3 elipses sobrepostas */
    ctx.beginPath();
    ctx.ellipse(c.x + c.w * 0.3, c.y + c.h * 0.6, c.w * 0.3, c.h * 0.4, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.w * 0.6, c.y + c.h * 0.55, c.w * 0.32, c.h * 0.45, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.w * 0.5, c.y + c.h * 0.4, c.w * 0.28, c.h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}
 
function drawParticles(night) {
  ctx.save();
  particles.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.life -= 0.005;
    if (p.life <= 0 || p.y < -10) resetParticle(p);
 
    const color = night > 0.5
      ? `rgba(180,160,255,${p.alpha * p.life})`
      : `rgba(255,215,0,${p.alpha * p.life * 0.7})`;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}
 
/* ─── Chão detalhado ─────────────────────────────────────── */
let groundOffset = 0;
 
function drawGround() {
  const gH = groundHeight();
  const gy = G.H - gH;
  const night = G.nightAlpha;
 
  /* camada de grama base */
  const grassGrad = ctx.createLinearGradient(0, gy, 0, G.H);
  const grassTop = lerpColor('#1a7a30', '#0d3018', night);
  const grassBot = lerpColor('#145a22', '#081808', night);
  grassGrad.addColorStop(0, grassTop);
  grassGrad.addColorStop(1, grassBot);
  ctx.fillStyle = grassGrad;
  ctx.fillRect(0, gy, G.W, gH);
 
  /* linha de cal — marcações de campo */
  groundOffset = (groundOffset + G.speed * 0.5) % 80;
  const lineCol = night > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.14)';
  ctx.strokeStyle = lineCol;
  ctx.lineWidth = 1.5;
  for (let lx = -groundOffset; lx < G.W + 80; lx += 80) {
    ctx.beginPath();
    ctx.moveTo(lx, gy);
    ctx.lineTo(lx, gy + gH * 0.35);
    ctx.stroke();
  }
 
  /* faixa horizontal clara no topo da grama */
  const stripCol = night > 0.5 ? 'rgba(30,80,30,0.5)' : 'rgba(40,120,50,0.5)';
  ctx.fillStyle = stripCol;
  ctx.fillRect(0, gy, G.W, 8);
 
  /* bordinha escura acima da grama */
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, gy - 2, G.W, 4);
 
  /* grama em tufos no topo */
  drawGrassTufts(gy, night);
}
 
function drawGrassTufts(gy, night) {
  const color = night > 0.5 ? '#1a5025' : '#22a040';
  ctx.fillStyle = color;
 
  const spacing = 18;
  const offsetTufts = (groundOffset * 1.2) % spacing;
  for (let gx = -offsetTufts; gx < G.W + spacing; gx += spacing) {
    /* tufo esquerdo */
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx - 4, gy - 8);
    ctx.lineTo(gx + 2, gy - 5);
    ctx.lineTo(gx + 4, gy - 10);
    ctx.lineTo(gx + 8, gy - 4);
    ctx.lineTo(gx + 10, gy);
    ctx.closePath();
    ctx.fill();
  }
}
 
/* ─── interpolação de cores ─────────────────────────────── */
function lerpColor(c1, c2, t) {
  /* suporte a rgba() e hex */
  const p1 = parseColor(c1), p2 = parseColor(c2);
  const r = Math.round(p1[0] + (p2[0] - p1[0]) * t);
  const g = Math.round(p1[1] + (p2[1] - p1[1]) * t);
  const b = Math.round(p1[2] + (p2[2] - p1[2]) * t);
  const a = p1[3] + (p2[3] - p1[3]) * t;
  return `rgba(${r},${g},${b},${a})`;
}
 
function parseColor(c) {
  /* rgba(r,g,b,a) */
  const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
  if (m) return [+m[1], +m[2], +m[3], m[4] !== undefined ? +m[4] : 1];
  /* hex */
  const h = c.replace('#', '');
  const hex = h.length === 3
    ? h.split('').map(x => parseInt(x + x, 16))
    : [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  return [...hex, 1];
}
 
/* ============================================================
   SISTEMA DE COLISÃO
   ============================================================ */
function checkCollisions() {
  const margin = 8; /* margem de tolerância (torna jogo mais justo) */
  const px = player.x + margin;
  const py = player.y + margin;
  const pw = player.w - margin * 2;
  const ph = player.h - margin * 2;
 
  for (const o of obstacles) {
    const ox = o.x + margin;
    const oy = o.type === 'ball' ? o.y + 4 : o.y + margin;
    const ow = o.w - margin * 2;
    const oh = o.h - margin * 2;
 
    if (px < ox + ow && px + pw > ox && py < oy + oh && py + ph > oy) {
      triggerGameOver();
      return;
    }
  }
}
 
/* ============================================================
   PONTUAÇÃO
   ============================================================ */
function updateScore() {
  G.scoreTick++;
  if (G.scoreTick >= 6) {
    G.score++;
    G.scoreTick = 0;
 
    /* atualiza HUD */
    scoreDisplay.textContent = G.score;
 
    /* animação de bump no score */
    scoreDisplay.classList.remove('bump');
    void scoreDisplay.offsetWidth; /* reflow */
    if (G.score % 10 === 0) scoreDisplay.classList.add('bump');
 
    /* highscore */
    if (G.score > G.highscore) {
      G.highscore = G.score;
      localStorage.setItem('neymar_hs', G.highscore);
      highscoreDisp.textContent = G.highscore;
    }
 
    /* transição dia→noite aos 20 pontos */
    if (G.score === 20 && !G.nightMode) {
      G.nightMode = true;
      sceneMsg.classList.remove('hidden');
      setTimeout(() => sceneMsg.classList.add('hidden'), 3600);
    }
  }
}
 
/* ── Transição dia/noite suave ───────────────────────────── */
function updateNight() {
  if (G.nightMode && G.nightAlpha < 1) {
    G.nightAlpha = Math.min(G.nightAlpha + 0.003, 1);
  }
}
 
/* ============================================================
   CONTROLES
   ============================================================ */
function handleJump() {
  if (!G.running || G.gameOver) return;
  if (player.jumpCount < player.maxJumps) {
    player.vy = G.jumpForce;
    player.grounded = false;
    player.jumpCount++;
  }
}
 
document.addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (G.gameOver) { restartGame(); return; }
    handleJump();
  }
});
 
/* toque / clique na tela */
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  if (G.gameOver) { restartGame(); return; }
  handleJump();
});
 
/* ============================================================
   GAME OVER / RESTART
   ============================================================ */
function triggerGameOver() {
  G.gameOver = true;
  G.running = false;
 
  goScoreVal.textContent = G.score;
  goBestVal.textContent  = G.highscore;
 
  gameoverOverlay.classList.remove('hidden');
}
 
function restartGame() {
  /* reset estado */
  G.score     = 0;
  G.scoreTick = 0;
  G.speed     = 5.0;
  G.frame     = 0;
  G.gameOver  = false;
  G.nightMode = false;
  G.nightAlpha = 0;
  G.running   = true;
 
  /* reset player */
  player.y         = playerGroundY();
  player.vy        = 0;
  player.grounded  = true;
  player.jumpCount = 0;
  player.legFrame  = 0;
 
  /* reset obstáculos */
  obstacles.length  = 0;
  obstacleCooldown  = 60;
 
  /* atualiza HUD */
  scoreDisplay.textContent = '0';
 
  gameoverOverlay.classList.add('hidden');
  sceneMsg.classList.add('hidden');
}
 
/* ============================================================
   LOOP PRINCIPAL
   ============================================================ */
function update() {
  if (!G.running) return;
 
  G.frame++;
 
  /* física do jogador */
  if (!player.grounded) {
    player.vy += G.gravity;
    player.y  += player.vy;
 
    const groundY = playerGroundY();
    if (player.y >= groundY) {
      player.y        = groundY;
      player.vy       = 0;
      player.grounded = true;
      player.jumpCount = 0;
    }
  }
 
  /* velocidade progressiva */
  G.speed = Math.min(G.speed + G.speedInc, G.speedMax);
 
  updateObstacles();
  updateScore();
  updateNight();
  checkCollisions();
}
 
function render() {
  ctx.clearRect(0, 0, G.W, G.H);
  drawBackground();
  drawGround();
 
  /* obstáculos */
  obstacles.forEach(drawObstacle);
 
  /* jogador */
  drawPlayer();
 
  /* velocímetro visual (barra fina no topo) */
  const speedPct = (G.speed - 5) / (G.speedMax - 5);
  ctx.fillStyle = `rgba(255,215,0,${0.15 + speedPct * 0.5})`;
  ctx.fillRect(0, 0, G.W * speedPct, 3);
}
 
function gameLoop() {
  update();
  render();
  requestAnimationFrame(gameLoop);
}
 
/* ============================================================
   RESIZE / INICIALIZAÇÃO
   ============================================================ */
function resize() {
  const container = document.getElementById('game-container');
  const W = container.clientWidth;
  const H = container.clientHeight;
 
  /* mantemos resolução lógica fixa e escalamos via CSS */
  canvas.width  = G.W;
  canvas.height = G.H;
  canvas.style.width  = W + 'px';
  canvas.style.height = H + 'px';
 
  /* reposiciona jogador */
  player.y = playerGroundY();
}
 
function init() {
  highscoreDisp.textContent = G.highscore;
  resize();
  player.y = playerGroundY();
  obstacleCooldown = 70;
  window.addEventListener('resize', resize);
  gameLoop(); /* loop começa (ficará parado até G.running = true) */
}
 
/* ── Botões de início e restart ──────────────────────────── */
startBtn.addEventListener('click', () => {
  introScreen.classList.add('fade-out');
  setTimeout(() => {
    introScreen.style.display = 'none';
    G.running = true;
  }, 650);
});
 
restartBtn.addEventListener('click', restartGame);
 
/* ── Aguarda fontes e inicia ─────────────────────────────── */
document.fonts.ready.then(init);