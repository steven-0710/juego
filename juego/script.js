// Referencias DOM
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const restartBtn = document.getElementById('restartBtn');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const highScoreEl = document.getElementById('highScore');

// Sonidos
const catchSound = document.getElementById('catchSound');
const missSound = document.getElementById('missSound');

// Variables de estado del juego
let animationId = null;
let running = false;
let lastTime = 0;
let spawnTimer = 0;
let spawnInterval = 1000;
let items = [];
let score = 0;
let lives = 3;
let highScore = localStorage.getItem('highScore') || 0;
let difficultyIncreaseScore = 10;


// Variables del power-up del paddle extra
let extraPaddle = null;
const extraPaddleWidth = 80;
const extraPaddleHeight = 16;
const extraPaddleDuration = 10000; // Duración del power-up en milisegundos (5 segundos)


// --- Jugador (paddle) ---
const paddle = {
    width: 120,
    height: 16,
    x: (canvas.width - 120) / 2,
    y: canvas.height - 30,
    speed: 420,
    vx: 0
};

// --- Controles ---
const keys = { left: false, right: false };

// --- Funciones auxiliares ---
function rand(min, max) {
    return Math.random() * (max - min) + min;
}

function spawnItem() {
  // 10% de probabilidad de que aparezca un power-up
  if (Math.random() < 0.1) {
    items.push({
      type: 'powerup',
      x: rand(15, canvas.width - 15),
      y: -15,
      r: 15,
      speed: rand(150, 250),
      color: '#ffc107' // Color amarillo para el power-up
    });
    return;
  }

  // El resto de la lógica para generar objetos normales
  const radius = rand(10, 18);
  const speed = rand(120, 230) + Math.min(score * 3, 300);
  const color = `hsl(${Math.floor(rand(0, 360))} 80% 50%)`;

  items.push({
    type: 'normal',
    x: rand(radius, canvas.width - radius),
    y: -radius,
    r: radius,
    speed,
    color
  });
}

function resetGame() {
    items = [];
    score = 0;
    lives = 3;
    spawnInterval = 1000;
    updateHUD();
    running = false;
    cancelAnimationFrame(animationId);
    animationId = null;
    pauseBtn.textContent = 'Pausar';
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    restartBtn.disabled = true;
}

function updateHUD() {
    scoreEl.textContent = `Puntuación: ${score}`;
    livesEl.textContent = `Vidas: ${lives}`;
    highScoreEl.textContent = `Mejor: ${highScore}`;
}

// --- Colisión círculo vs rectángulo (paddle) ---
function circleRectCollision(circle, rect) {
    const nearestX = Math.max(rect.x, Math.min(circle.x, rect.x + rect.width));
    const nearestY = Math.max(rect.y, Math.min(circle.y, rect.y + rect.height));
    const dx = circle.x - nearestX;
    const dy = circle.y - nearestY;
    return (dx * dx + dy * dy) <= (circle.r * circle.r);
}

// --- Lógica de actualización ---
function update(delta) {
    const dt = delta / 1000;

    // ... (código para mover el paddle principal)

    for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        it.y += it.speed * dt;

        // Bucle de colisiones:
        if (circleRectCollision(it, { x: paddle.x, y: paddle.y, width: paddle.width, height: paddle.height })) {
            // **AQUÍ SE INSERTA LA LÓGICA DEL POWER-UP**
            if (it.type === 'powerup') {
                extraPaddle = {
                    x: paddle.x = paddle.x - extraPaddleWidth , // Posiciona el paddle extra a la izquierda del principal
                    y: paddle.y, // Mantiene la misma altura
                    width: extraPaddleWidth,
                    height: extraPaddleHeight,
                    expiresAt: Date.now() + extraPaddleDuration
                };
                items.splice(i, 1);
                // Opcional: Sonido de power-up
                // powerUpSound.play(); 
                continue; // Salta al siguiente objeto para evitar que se procese como una bola normal.
            }
            
            // ... (el resto de tu lógica para objetos normales)
            score += 1;
            catchSound.play();
            items.splice(i, 1);
            updateHUD();

            if (score > highScore) {
                highScore = score;
                localStorage.setItem('highScore', highScore);
            }

            if (score % difficultyIncreaseScore === 0) {
                spawnInterval = Math.max(300, spawnInterval - 100);
            }
            continue;
        }

        // ... (el resto del bucle)
    }

    // **AQUÍ, FUERA DEL BUCLE, SE INSERTA LA GESTIÓN DEL PADDLE EXTRA**
    if (extraPaddle) {
        extraPaddle.x = paddle.x;

        if (Date.now() > extraPaddle.expiresAt) {
            extraPaddle = null;
        }
    }
}


// --- Lógica de dibujo ---
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(200,230,255,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#0d47a1';
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.strokeRect(paddle.x, paddle.y, paddle.width, paddle.height);

// **AQUÍ VA EL CÓDIGO PARA DIBUJAR EL PADDLE EXTRA**
if (extraPaddle) {
    ctx.fillStyle = extraPaddle.color || '#ffc107';
    ctx.fillRect(extraPaddle.x, extraPaddle.y, extraPaddle.width, extraPaddle.height);
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.strokeRect(extraPaddle.x, extraPaddle.y, extraPaddle.width, extraPaddle.height);
}




    items.forEach(it => {
        ctx.beginPath();
        ctx.fillStyle = it.color;
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.closePath();
        ctx.beginPath();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.arc(it.x - it.r * 0.35, it.y - it.r * 0.35, it.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.closePath();
    });

    if (!running && lives > 0 && score === 0) {
        ctx.fillStyle = 'rgba(13,71,161,0.9)';
        ctx.font = '20px Roboto, sans-serif';
        ctx.fillText('Pulsa INICIAR para jugar', canvas.width / 2 - 110, canvas.height / 2);
    }

    if (!running && lives <= 0) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.font = '28px Roboto, sans-serif';
        ctx.fillText('GAME OVER', canvas.width / 2 - 80, canvas.height / 2 - 10);
        ctx.font = '16px Roboto, sans-serif';
        ctx.fillText(`Puntuación final: ${score}`, canvas.width / 2 - 85, canvas.height / 2 + 20);
        ctx.fillText('Pulsa REINICIAR para jugar otra vez', canvas.width / 2 - 135, canvas.height / 2 + 50);
    }
}

// --- Fin del juego ---
function endGame() {
    running = false;
    cancelAnimationFrame(animationId);
    animationId = null;
    draw();
    startBtn.disabled = true;
    pauseBtn.disabled = true;
    restartBtn.disabled = false;
}

// --- Bucle principal ---
function loop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const delta = timestamp - lastTime;
    lastTime = timestamp;

    spawnTimer += delta;
    if (spawnTimer > spawnInterval) {
        spawnItem();
        spawnTimer = 0;
    }

    update(delta);
    draw();

    if (running) animationId = requestAnimationFrame(loop);
}

// --- Controles y eventos ---
window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
});

window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    paddle.x = mx - paddle.width / 2;
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const tx = touch.clientX - rect.left;
    paddle.x = tx - paddle.width / 2;
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
}, { passive: false });

startBtn.addEventListener('click', () => {
    if (!running) {
        running = true;
        lastTime = 0;
        spawnTimer = 0;
        animationId = requestAnimationFrame(loop);
        startBtn.disabled = true;
        pauseBtn.disabled = false;
        restartBtn.disabled = false;
    }
});

pauseBtn.addEventListener('click', () => {
    if (running) {
        running = false;
        cancelAnimationFrame(animationId);
        animationId = null;
        pauseBtn.textContent = 'Continuar';
    } else {
        if (lives > 0) {
            running = true;
            lastTime = 0;
            animationId = requestAnimationFrame(loop);
            pauseBtn.textContent = 'Pausar';
        }
    }
});

restartBtn.addEventListener('click', () => {
    resetGame();
    draw();
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    restartBtn.disabled = true;
});

// iniciar HUD y dibujar pantalla inicial
updateHUD();
draw();