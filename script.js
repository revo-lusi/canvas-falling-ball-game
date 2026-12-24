// Setup
const canvas = document.getElementById("canvas");
const c = canvas.getContext("2d");
let score = 0;
let isGameOver = false;

canvas.width = Math.max(300, innerWidth - 1000);
canvas.height = innerHeight - 100;

const wallGap = 140;
const wallSpeed = 1.5; // Kecepatan dinding naik

function resizeCanvas() {
  // Maksimal lebar 420px di PC, dan penuh (dikurangi margin 24px) di HP
  canvas.width = Math.min(500, window.innerWidth - 24);
  // Maksimal tinggi 700px di PC, dan penuh (dikurangi margin 24px) di HP
  canvas.height = Math.min(700, window.innerHeight - 24);
}

resizeCanvas();
addEventListener("resize", resizeCanvas);

const keys = {
  ArrowLeft: false,
  ArrowRight: false,
};

// Event Handlers
// 1. Buat fungsi resetGame() untuk mengembalikan posisi awal
function resetGame() {
  score = 0;
  isGameOver = false;
  keys.ArrowLeft = false;
  keys.ArrowRight = false;

  // Reset ulang seluruh dinding
  wallArray.length = 0;
  const totalWalls = Math.ceil(canvas.height / wallGap) + 1;
  for (let i = 0; i < totalWalls; i++) {
    wallArray.push(new Wall((i + 1) * wallGap));
  }

  // Kembalikan bola ke posisi aman di atas dinding ke-2
  ball.x = canvas.width / 2;
  ball.y = wallArray[1].y - 30;
}

canvas.addEventListener(
  "touchstart",
  (e) => {
    if (isGameOver) return; // Biarkan event click bekerja saat Game Over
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
    // 1. Dinding utama
    c.save();
    c.fillStyle = "black";
    c.fillRect(0, this.y, canvas.width, this.height);
    c.restore();

    // 2. Lubang (cukup hapus area dindingnya saja)
    c.clearRect(this.holeX, this.y - 5, this.holeWidth, this.height + 10);
  }

  update() {
    this.y -= wallSpeed;
    this.draw();
  }
}

class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.radius = 18; // Sedikit lebih kecil dari lubang (70px) agar mudah masuk
    this.dy = 4; // Kecepatan jatuh
    this.dx = 5; // Kecepatan gerak kiri-kanan
  }

  draw() {
    c.save();
    c.beginPath();
    c.fillStyle = "red";
    c.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  update(walls) {
    // Gerak kiri-kanan
    if (keys.ArrowLeft) this.x -= this.dx;
    if (keys.ArrowRight) this.x += this.dx;

    // Tahan bola agar tidak keluar batas kiri & kanan canvas
    if (this.x - this.radius < 0) this.x = this.radius;
    if (this.x + this.radius > canvas.width)
      this.x = canvas.width - this.radius;

    if (this.y - this.radius <= 0) {
      isGameOver = true;
    }

    // 2. Collision Detection dengan dinding
    let isOnWall = false;

    for (const wall of walls) {
      const ballBottom = this.y + this.radius;

      // Cek apakah bagian bawah bola menyentuh permukaan atas dinding
      const hitTopSurface =
        ballBottom >= wall.y && ballBottom <= wall.y + this.dy + wallSpeed;

      // Cek apakah seluruh badan bola muat di dalam lubang
      const inHole =
        this.x - this.radius >= wall.holeX &&
        this.x + this.radius <= wall.holeX + wall.holeWidth;

      if (hitTopSurface && !inHole) {
        isOnWall = true;
        // Tempelkan bola tepat di atas dinding agar ikut terdorong naik
        this.y = wall.y - this.radius;
        break;
      }
    }

    // 3. Jika tidak menginjak dinding, bola jatuh ke bawah
    if (!isOnWall) {
      this.y += this.dy;
    }

    // Tahan di dasar layar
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
  if (!isGameOver) return; // Hanya aktif saat Game Over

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
(function animate() {
  requestAnimationFrame(animate); // <-- Pindah ke luar blok if/else!
  c.clearRect(0, 0, canvas.width, canvas.height);

  if (!isGameOver) {
    for (let i = wallArray.length - 1; i >= 0; i--) {
      const wall = wallArray[i];
      wall.update();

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

    ball.update(wallArray);
  } else {
    // Gambar layar Game Over & tombol Restart
    c.save();
    c.fillStyle = "rgba(0, 0, 0, 0.5)"; // Overlay gelap transparan
    c.fillRect(0, 0, canvas.width, canvas.height);

    // Teks Game Over
    c.fillStyle = "white";
    c.font = "bold 28px sans-serif";
    c.textAlign = "center";
    c.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 55);

    // Kotak Tombol Restart
    const btnW = 140;
    const btnH = 60;
    const btnX = canvas.width / 2 - btnW / 2;
    const btnY = canvas.height / 2 - btnH / 2;

    c.fillStyle = "white";
    c.fillRect(btnX, btnY, btnW, btnH);

    c.strokeStyle = "black";
    c.lineWidth = 2;
    c.strokeRect(btnX, btnY, btnW, btnH);

    // Teks Restart tepat di tengah tombol
    c.fillStyle = "black";
    c.font = "bold 20px sans-serif";
    c.textBaseline = "middle";
    c.fillText("Restart", canvas.width / 2, canvas.height / 2);
    c.restore();
  }

  // Skor selalu tampil di pojok kiri atas
  c.save();
  c.fillStyle = isGameOver ? "white" : "#0f172a";
  c.font = "bold 20px sans-serif";
  c.fillText(`Score: ${score}`, 15, 32);
  c.restore();
})();
