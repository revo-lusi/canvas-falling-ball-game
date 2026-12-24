// Setup
const canvas = document.getElementById("canvas");
const c = canvas.getContext("2d");
let score = 0;
let isGameOver = false;
let lastTime = 0;

const wallGap = 140;
const wallSpeed = 90; // Piksel per detik (setara ~1.5px di 60fps)

function resizeCanvas() {
  canvas.width = Math.min(500, window.innerWidth - 24);
  canvas.height = Math.min(700, window.innerHeight - 24);
}

resizeCanvas();
addEventListener("resize", resizeCanvas);

const keys = {
  ArrowLeft: false,
  ArrowRight: false,
};

// Event Handlers
function resetGame() {
  score = 0;
  isGameOver = false;
  lastTime = performance.now();
  keys.ArrowLeft = false;
  keys.ArrowRight = false;

  wallArray.length = 0;
  const totalWalls = Math.ceil(canvas.height / wallGap) + 1;
  for (let i = 0; i < totalWalls; i++) {
    wallArray.push(new Wall((i + 1) * wallGap));
  }

  ball.x = canvas.width / 2;
  ball.y = wallArray[1].y - 30;
}

canvas.addEventListener(
  "touchstart",
  (e) => {
    if (isGameOver) return;
    e.preventDefault();
    const touchX = e.touches[0].clientX;
    const screenMiddle = window.innerWidth / 2;

    if (touchX < screenMiddle) {
      keys.ArrowLeft = true;
      keys.ArrowRight = false;
    } else {
      keys.ArrowRight = true;
      keys.ArrowLeft = false;
    }
  },
  { passive: false }
);

canvas.addEventListener("touchend", () => {
  keys.ArrowLeft = false;
  keys.ArrowRight = false;
});

addEventListener("keydown", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") keys[e.key] = true;
});

addEventListener("keyup", (e) => {
  if (e.key === "ArrowLeft" || e.key === "ArrowRight") keys[e.key] = false;
});

// Classes
class Wall {
  constructor(y) {
    this.y = y;
    this.height = 20;
    this.holeWidth = 70;
    this.passed = false;

    const margin = 10;
    const maxHoleX = canvas.width - this.holeWidth - margin;
    this.holeX = Math.floor(Math.random() * (maxHoleX - margin + 1)) + margin;
  }

  draw() {
    // Bulatkan posisi Y agar rendering tajam & bebas garis sisa
    const renderY = Math.round(this.y);

    c.save();
    c.fillStyle = "black";
    // Dinding bagian kiri lubang
    c.fillRect(0, renderY, this.holeX, this.height);
    // Dinding bagian kanan lubang
    const rightStart = this.holeX + this.holeWidth;
    c.fillRect(rightStart, renderY, canvas.width - rightStart, this.height);
    c.restore();
  }

  update(dt) {
    this.y -= wallSpeed * dt;
    this.draw();
  }
}

class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 18;
    this.dy = 240; // Piksel per detik (setara ~4px di 60fps)
    this.dx = 300; // Piksel per detik (setara ~5px di 60fps)
  }

  draw() {
    c.save();
    c.beginPath();
    c.fillStyle = "red";
    c.arc(Math.round(this.x), Math.round(this.y), this.radius, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  update(walls, dt) {
    if (keys.ArrowLeft) this.x -= this.dx * dt;
    if (keys.ArrowRight) this.x += this.dx * dt;

    if (this.x - this.radius < 0) this.x = this.radius;
    if (this.x + this.radius > canvas.width)
      this.x = canvas.width - this.radius;

    if (this.y - this.radius <= 0) {
      isGameOver = true;
    }

    let isOnWall = false;
    const stepAllowance = (this.dy + wallSpeed) * dt + 2;

    for (const wall of walls) {
      const ballBottom = this.y + this.radius;

      const hitTopSurface =
        ballBottom >= wall.y && ballBottom <= wall.y + stepAllowance;

      const inHole =
        this.x - this.radius >= wall.holeX &&
        this.x + this.radius <= wall.holeX + wall.holeWidth;

      if (hitTopSurface && !inHole) {
        isOnWall = true;
        this.y = wall.y - this.radius;
        break;
      }
    }

    if (!isOnWall) {
      this.y += this.dy * dt;
    }

    if (this.y + this.radius > canvas.height) {
      this.y = canvas.height - this.radius;
    }

    this.draw();
  }
}

// Looping
const wallArray = [];
const totalWalls = Math.ceil(canvas.height / wallGap) + 1;
for (let i = 0; i < totalWalls; i++) {
  wallArray.push(new Wall((i + 1) * wallGap));
}

const ball = new Ball(canvas.width / 2, wallArray[1].y - 30);

canvas.addEventListener("click", (e) => {
  if (!isGameOver) return;

  const btnW = 140;
  const btnH = 60;
  const btnX = canvas.width / 2 - btnW / 2;
  const btnY = canvas.height / 2 - btnH / 2;

  const rect = canvas.getBoundingClientRect();
  const mouseX = e.clientX - rect.left;
  const mouseY = e.clientY - rect.top;

  if (
    mouseX > btnX &&
    mouseX < btnX + btnW &&
    mouseY > btnY &&
    mouseY < btnY + btnH
  ) {
    resetGame();
  }
});

// Animate
function animate(currentTime) {
  requestAnimationFrame(animate);

  if (!lastTime) lastTime = currentTime;
  // Batasi deltaTime maksimal 0.05 detik agar bola tidak tembus dinding saat tab berpindah
  const dt = Math.min((currentTime - lastTime) / 1000, 0.05);
  lastTime = currentTime;

  c.clearRect(0, 0, canvas.width, canvas.height);

  if (!isGameOver) {
    for (let i = wallArray.length - 1; i >= 0; i--) {
      const wall = wallArray[i];
      wall.update(dt);

      if (!wall.passed && wall.y + wall.height < ball.y - ball.radius) {
        wall.passed = true;
        score += 1;
      }

      if (wall.y + wall.height < 0) {
        wallArray.splice(i, 1);
        const lowestY = Math.max(...wallArray.map((w) => w.y));
        wallArray.push(new Wall(lowestY + wallGap));
      }
    }

    ball.update(wallArray, dt);
  } else {
    c.save();
    c.fillStyle = "rgba(0, 0, 0, 0.5)";
    c.fillRect(0, 0, canvas.width, canvas.height);

    c.fillStyle = "white";
    c.font = "bold 28px sans-serif";
    c.textAlign = "center";
    c.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 55);

    const btnW = 140;
    const btnH = 60;
    const btnX = canvas.width / 2 - btnW / 2;
    const btnY = canvas.height / 2 - btnH / 2;

    c.fillStyle = "white";
    c.fillRect(btnX, btnY, btnW, btnH);

    c.strokeStyle = "black";
    c.lineWidth = 2;
    c.strokeRect(btnX, btnY, btnW, btnH);

    c.fillStyle = "black";
    c.font = "bold 20px sans-serif";
    c.textBaseline = "middle";
    c.fillText("Restart", canvas.width / 2, canvas.height / 2);
    c.restore();
  }

  c.save();
  c.fillStyle = isGameOver ? "white" : "#0f172a";
  c.font = "bold 20px sans-serif";
  c.fillText(`Score: ${score}`, 15, 32);
  c.restore();
}

requestAnimationFrame(animate);
