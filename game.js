// ─── Constants ───────────────────────────────────────────────────────────────
const CELL = 24;          // pixels per grid cell
const COLS = 21;
const ROWS = 23;
const PLAYER_SPEED = 12;  // frames between moves
const GHOST_SPEED  = 12;  // frames between moves (slower)

// 1 = wall, 0 = dot, 2 = empty (no dot), 3 = power pellet
const originalMaze = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
  [1,3,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,3,1],
  [1,0,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,0,1],
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  [1,1,1,1,0,1,1,1,2,1,1,1,2,1,1,1,0,1,1,1,1],
  [1,1,1,1,0,1,2,2,2,2,2,2,2,2,2,1,0,1,1,1,1],
  [1,1,1,1,0,1,2,1,1,2,2,2,1,1,2,1,0,1,1,1,1],
  [2,2,2,2,0,2,2,1,2,2,2,2,2,1,2,2,0,2,2,2,2],
  [1,1,1,1,0,1,2,1,1,1,1,1,1,1,2,1,0,1,1,1,1],
  [1,1,1,1,0,1,2,2,2,2,2,2,2,2,2,1,0,1,1,1,1],
  [1,1,1,1,0,1,2,1,1,1,1,1,1,1,2,1,0,1,1,1,1],
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,0,1],
  [1,3,0,1,0,0,0,0,0,0,2,0,0,0,0,0,0,1,0,3,1],
  [1,1,0,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,0,1,1],
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],
  [1,0,1,1,1,1,1,1,0,1,1,1,0,1,1,1,1,1,1,0,1],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
  [1,0,1,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,0,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

// ─── Canvas setup ────────────────────────────────────────────────────────────
const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');
canvas.width  = COLS * CELL;
canvas.height = ROWS * CELL;

const scoreEl     = document.getElementById('scoreDisplay');
const livesEl     = document.getElementById('livesDisplay');
const highScoreEl = document.getElementById('highScoreDisplay');
const msgEl       = document.getElementById('message');

// ─── ScoreStore ──────────────────────────────────────────────────────────────
const ScoreStore = {
  getHighScore() { try { return parseInt(localStorage.getItem('pakiro_high_score') || '0', 10); } catch { return 0; } },
  saveScores(score) {
    try {
      localStorage.setItem('pakiro_last_score', score);
      if (score > this.getHighScore()) localStorage.setItem('pakiro_high_score', score);
    } catch {}
  }
};

// ─── Game state ──────────────────────────────────────────────────────────────
let maze, score, lives, state, totalDots, highScore;
let playerMoveTimer = 0, ghostMoveTimer = 0;
let particles = [];

const player = { col: 10, row: 16, dir: null, nextDir: null };

const ghostColors = ['#ff4444', '#ffb8ff', '#00ffff', '#ffb852'];
let ghosts = [];

function initGhosts() {
  ghosts = [
    { col: 9,  row: 9,  dir: { dc: 1, dr: 0 }, color: ghostColors[0] },
    { col: 11, row: 9,  dir: { dc:-1, dr: 0 }, color: ghostColors[1] },
    { col: 9,  row: 11, dir: { dc: 0, dr: 1 }, color: ghostColors[2] },
    { col: 11, row: 11, dir: { dc: 0, dr:-1 }, color: ghostColors[3] },
  ];
}

// ─── Kiro logo image ─────────────────────────────────────────────────────────
const kiroImg = new Image();
kiroImg.src = 'kiro-logo.png';

// ─── Maze helpers ────────────────────────────────────────────────────────────
function copyMaze() {
  return originalMaze.map(row => [...row]);
}

function countDots(m) {
  let n = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (m[r][c] === 0 || m[r][c] === 3) n++;
  return n;
}

function isWall(col, row) {
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return true;
  return maze[row][col] === 1;
}

// ─── Init / Restart ──────────────────────────────────────────────────────────
function initGame() {
  maze  = copyMaze();
  score = 0;
  lives = 3;
  totalDots = countDots(maze);
  highScore = ScoreStore.getHighScore();
  state = 'start';
  playerMoveTimer = 0;
  ghostMoveTimer  = 0;
  particles = [];
  player.col = 10; player.row = 16;
  player.dir = null; player.nextDir = null;
  initGhosts();
  updateHUD();
}

function restartAfterDeath() {
  playerMoveTimer = 0;
  ghostMoveTimer  = 0;
  player.col = 10; player.row = 16;
  player.dir = null; player.nextDir = null;
  initGhosts();
}

// ─── Input ───────────────────────────────────────────────────────────────────
const DIRS = {
  ArrowUp:    { dc:  0, dr: -1 },
  ArrowDown:  { dc:  0, dr:  1 },
  ArrowLeft:  { dc: -1, dr:  0 },
  ArrowRight: { dc:  1, dr:  0 },
};

document.addEventListener('keydown', e => {
  const d = DIRS[e.key];
  if (!d) return;
  e.preventDefault();

  if (state === 'start') {
    player.nextDir = d;
    player.dir = d;
    state = 'playing';
    msgEl.textContent = '';
    return;
  }
  if (state === 'gameOver' || state === 'levelComplete') {
    initGame();
    state = 'start';
    msgEl.textContent = 'Use arrow keys to move! Press any arrow key to start';
    return;
  }
  if (state === 'playing') {
    player.nextDir = d;
  }
});

// ─── Movement ────────────────────────────────────────────────────────────────
function movePlayer() {
  // Try queued direction first
  if (player.nextDir) {
    const nc = player.col + player.nextDir.dc;
    const nr = player.row + player.nextDir.dr;
    if (!isWall(nc, nr)) {
      player.dir = player.nextDir;
      player.nextDir = null;
    }
  }
  if (!player.dir) return;

  const nc = player.col + player.dir.dc;
  const nr = player.row + player.dir.dr;

  // Tunnel wrap (row 10 is the open tunnel row)
  if (nr === 10 && nc < 0)  { player.col = COLS - 1; return; }
  if (nr === 10 && nc >= COLS) { player.col = 0; return; }

  if (!isWall(nc, nr)) {
    const px = player.col * CELL + CELL / 2, py = player.row * CELL + CELL / 2;
    player.col = nc;
    player.row = nr;
    spawnTrail(px, py);
  }
}

function collectDot() {
  const cell = maze[player.row][player.col];
  if (cell === 0) { maze[player.row][player.col] = 2; score += 10; totalDots--; AudioEngine.dot(); }
  if (cell === 3) { maze[player.row][player.col] = 2; score += 50; totalDots--; spawnSparkle(player.col * CELL + CELL / 2, player.row * CELL + CELL / 2); AudioEngine.pellet(); }
  updateHUD();
  if (totalDots <= 0) {
    const isNewHigh = score > ScoreStore.getHighScore();
    ScoreStore.saveScores(score);
    highScore = ScoreStore.getHighScore();
    updateHUD();
    if (isNewHigh) spawnConfetti();
    state = 'levelComplete';
    AudioEngine.win();
  }
}

const GHOST_DIRS = [
  { dc: 1, dr: 0 }, { dc: -1, dr: 0 },
  { dc: 0, dr: 1 }, { dc: 0, dr: -1 },
];

function moveGhost(g) {
  // Try to keep going; if blocked pick a random valid direction
  const nc = g.col + g.dir.dc;
  const nr = g.row + g.dir.dr;
  if (!isWall(nc, nr)) {
    g.col = nc; g.row = nr;
  } else {
    const options = GHOST_DIRS.filter(d => !isWall(g.col + d.dc, g.row + d.dr));
    if (options.length) g.dir = options[Math.floor(Math.random() * options.length)];
  }
}

function checkGhostCollision() {
  for (const g of ghosts) {
    if (g.col === player.col && g.row === player.row) {
      spawnExplosion(player.col * CELL + CELL / 2, player.row * CELL + CELL / 2, g.color);
      AudioEngine.death();
      lives--;
      updateHUD();
      if (lives <= 0) {
        const isNewHigh = score > ScoreStore.getHighScore();
        ScoreStore.saveScores(score);
        highScore = ScoreStore.getHighScore();
        updateHUD();
        if (isNewHigh) spawnConfetti();
        state = 'gameOver';
        AudioEngine.gameOver();
      } else {
        restartAfterDeath();
      }
      return;
    }
  }
}

// ─── HUD ─────────────────────────────────────────────────────────────────────
function updateHUD() {
  scoreEl.textContent = score;
  livesEl.textContent = lives;
  highScoreEl.textContent = highScore;
}

// ─── Drawing ─────────────────────────────────────────────────────────────────
function drawMaze() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const x = c * CELL, y = r * CELL;
      const cell = maze[r][c];
      if (cell === 1) {
        ctx.fillStyle = '#1a0533';
        ctx.fillRect(x, y, CELL, CELL);
        ctx.strokeStyle = '#790ECB';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x + 0.75, y + 0.75, CELL - 1.5, CELL - 1.5);
      } else {
        ctx.fillStyle = '#0a0a0a';
        ctx.fillRect(x, y, CELL, CELL);
        if (cell === 0) {
          // small dot
          ctx.beginPath();
          ctx.arc(x + CELL / 2, y + CELL / 2, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = '#c084fc';
          ctx.fill();
        } else if (cell === 3) {
          // power pellet
          ctx.beginPath();
          ctx.arc(x + CELL / 2, y + CELL / 2, 6, 0, Math.PI * 2);
          ctx.fillStyle = '#790ECB';
          ctx.shadowColor = '#790ECB';
          ctx.shadowBlur = 10;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
  }
}

function drawPlayer() {
  const x = player.col * CELL + 1;
  const y = player.row * CELL + 1;
  const size = CELL - 2;
  if (kiroImg.complete && kiroImg.naturalWidth > 0) {
    ctx.drawImage(kiroImg, x, y, size, size);
  } else {
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#790ECB';
    ctx.fill();
  }
}

function drawGhosts() {
  for (const g of ghosts) {
    const x = g.col * CELL + 2;
    const y = g.row * CELL + 2;
    const s = CELL - 4;
    const cx = x + s / 2, cy = y + s / 2, r = s / 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 1, r, Math.PI, 0, false);
    ctx.lineTo(x + s, y + s);
    // wavy bottom
    const waves = 3;
    const ww = s / waves;
    for (let i = waves - 1; i >= 0; i--) {
      ctx.quadraticCurveTo(x + ww * i + ww * 0.75, y + s - 6, x + ww * i + ww * 0.5, y + s);
      ctx.quadraticCurveTo(x + ww * i + ww * 0.25, y + s + 6, x + ww * i, y + s);
    }
    ctx.closePath();
    ctx.fillStyle = g.color;
    ctx.fill();
    // eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(cx - 4, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 4, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, cy - 2, 1.5, 0, Math.PI * 2); ctx.fill();
  }
}

// ─── AudioEngine ─────────────────────────────────────────────────────────────
const AudioEngine = (() => {
  let ctx;
  function getCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  }
  function play(freq, type, duration, gainVal = 0.3, freqEnd = null) {
    try {
      const ac = getCtx();
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (freqEnd) osc.frequency.linearRampToValueAtTime(freqEnd, ac.currentTime + duration);
      gain.gain.setValueAtTime(gainVal, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
      osc.start(ac.currentTime);
      osc.stop(ac.currentTime + duration);
    } catch {}
  }
  return {
    dot()        { play(440, 'square', 0.05, 0.15); },
    pellet()     { play(220, 'square', 0.12, 0.25, 440); },
    death()      { play(300, 'sawtooth', 0.5, 0.3, 80); },
    win()        {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => play(f, 'sine', 0.2, 0.3), i * 120);
      });
    },
    gameOver()   {
      [400, 300, 200, 120].forEach((f, i) => {
        setTimeout(() => play(f, 'sawtooth', 0.25, 0.3), i * 150);
      });
    },
  };
})();

// ─── EffectsEngine ───────────────────────────────────────────────────────────
function spawnTrail(x, y) {
  particles.push({
    x, y,
    vx: (Math.random() - 0.5) * 1.2,
    vy: (Math.random() - 0.5) * 1.2,
    life: 20, maxLife: 20,
    r: 4,
    color: '#790ECB',
    type: 'trail',
  });
}

function spawnExplosion(x, y, color) {
  for (let i = 0; i < 14; i++) {
    const angle = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
    const speed = 1.5 + Math.random() * 2.5;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 30, maxLife: 30,
      r: 3 + Math.random() * 2,
      color,
      type: 'explosion',
    });
  }
}

function spawnSparkle(x, y) {
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1 + Math.random() * 2;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 25, maxLife: 25,
      r: 2 + Math.random() * 2,
      color: '#c084fc',
      type: 'sparkle',
    });
  }
}

function spawnConfetti() {
  const palette = ['#790ECB', '#c084fc', '#ffffff', '#ffb852', '#00ffff'];
  for (let i = 0; i < 50; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: -10 - Math.random() * 40,
      vx: (Math.random() - 0.5) * 1.5,
      vy: 1.5 + Math.random() * 2,
      life: 120, maxLife: 120,
      r: 4,
      color: palette[Math.floor(Math.random() * palette.length)],
      type: 'confetti',
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.2,
    });
  }
}

function updateParticles() {
  for (const p of particles) {
    p.life--;
    p.x += p.vx;
    p.y += p.vy;
    if (p.type === 'confetti') p.rotation += p.spin;
  }
  particles = particles.filter(p => p.life > 0);
}

function drawParticles(type) {
  for (const p of particles) {
    if (type !== undefined && p.type !== type) continue;
    const alpha = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = p.type === 'trail' ? alpha * 0.6 : alpha;
    if (p.type === 'confetti') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawOverlay(title, sub) {
  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#790ECB';
  ctx.font = 'bold 36px Courier New';
  ctx.shadowColor = '#790ECB';
  ctx.shadowBlur = 20;
  ctx.fillText(title, canvas.width / 2, canvas.height / 2 - 20);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c084fc';
  ctx.font = '16px Courier New';
  ctx.fillText(sub, canvas.width / 2, canvas.height / 2 + 20);
  ctx.textAlign = 'left';
}

// ─── Game loop ───────────────────────────────────────────────────────────────
function loop() {
  requestAnimationFrame(loop);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMaze();

  if (state === 'playing') {
    playerMoveTimer++;
    if (playerMoveTimer >= PLAYER_SPEED) {
      playerMoveTimer = 0;
      movePlayer();
      collectDot();
      checkGhostCollision();
    }

    ghostMoveTimer++;
    if (ghostMoveTimer >= GHOST_SPEED) {
      ghostMoveTimer = 0;
      ghosts.forEach(moveGhost);
      checkGhostCollision();
    }
  }

  updateParticles();
  drawParticles('trail');
  drawParticles('explosion');
  drawParticles('sparkle');
  drawPlayer();
  drawGhosts();
  drawParticles('confetti');

  if (state === 'start') {
    drawOverlay('PAC-KIRO', 'Press any arrow key to start');
  } else if (state === 'gameOver') {
    drawOverlay('GAME OVER', `Score: ${score}  —  Press arrow key to restart`);
  } else if (state === 'levelComplete') {
    drawOverlay('YOU WIN!', `Score: ${score}  —  Press arrow key to play again`);
  }
}

// ─── Boot ────────────────────────────────────────────────────────────────────
initGame();
loop();
