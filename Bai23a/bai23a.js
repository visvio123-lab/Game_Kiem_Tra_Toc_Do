const STUDENT_ID = "241A10549"; // Mã sinh viên Cao Trần Phong
const DEFAULT_DURATION = 30; // Thời gian mặc định (giây)
const TARGET_INTERVAL_MS = 1000; // Mục tiêu tự đổi vị trí mỗi 1 giây
const TARGET_SIZE = 48; // Kích thước mục tiêu (px)

const arena = document.getElementById("arena");
const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const startBtn = document.getElementById("start-btn");
const durationInput = document.getElementById("duration-input");
const bgColorBtn = document.getElementById("bg-color-btn");
const playerBtn = document.getElementById("player-btn");
const playerInfo = document.getElementById("player-info");
const studentIdEl = document.getElementById("student-id");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const finalScoreBox = document.getElementById("final-score-box");
const finalScoreEl = document.getElementById("final-score");

let score = 0;
let timeLeft = DEFAULT_DURATION;
let isPlaying = false;
let countdownTimer = null;
let targetTimer = null;
let currentTarget = null;

/**
 * Sinh màu nền ngẫu nhiên (tông tối/trung tính dễ nhìn mục tiêu)
 */
function getRandomBackgroundColor() {
  const hue = Math.floor(Math.random() * 360);
  const saturation = Math.floor(Math.random() * 35) + 40; // 40% - 74%
  const lightness = Math.floor(Math.random() * 18) + 14; // 14% - 31%
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Đổi màu nền ngẫu nhiên cho khu vực chơi #arena
 */
function changeArenaBackground() {
  arena.style.backgroundColor = getRandomBackgroundColor();
}

/**
 * Hiển thị / ẩn mã sinh viên khi bấm nút Người chơi
 */
function showPlayerInfo() {
  studentIdEl.textContent = STUDENT_ID;
  playerInfo.classList.toggle("hidden");
}

/**
 * Lấy thời gian chơi hợp lệ từ ô nhập liệu
 */
function getSelectedDuration() {
  const parsed = parseInt(durationInput.value, 10);
  if (Number.isNaN(parsed) || parsed < 5) {
    durationInput.value = 5;
    return 5;
  }
  if (parsed > 300) {
    durationInput.value = 300;
    return 300;
  }
  return parsed;
}

/**
 * Tạo tọa độ ngẫu nhiên (top, left) nằm hoàn toàn bên trong #arena
 */
function getRandomPosition() {
  const maxLeft = arena.clientWidth - TARGET_SIZE;
  const maxTop = arena.clientHeight - TARGET_SIZE;

  const left = Math.floor(Math.random() * (maxLeft + 1));
  const top = Math.floor(Math.random() * (maxTop + 1));

  return { top, left };
}

/**
 * Hiển thị hiệu ứng +1 tại vị trí vừa click trúng
 */
function showHitEffect(x, y) {
  const effect = document.createElement("span");
  effect.className = "hit-effect";
  effect.textContent = "+1";
  effect.style.left = `${x}px`;
  effect.style.top = `${y}px`;
  arena.appendChild(effect);

  setTimeout(() => {
    effect.remove();
  }, 450);
}

/**
 * Xóa mục tiêu hiện tại khỏi #arena (nếu có)
 */
function removeTarget() {
  if (currentTarget) {
    currentTarget.remove();
    currentTarget = null;
  }
}

/**
 * Sinh mục tiêu mới tại vị trí ngẫu nhiên trong #arena
 */
function spawnTarget() {
  if (!isPlaying) return;

  removeTarget();

  const target = document.createElement("div");
  target.className = "target";
  target.setAttribute("role", "button");
  target.setAttribute("aria-label", "Mục tiêu");

  const { top, left } = getRandomPosition();
  target.style.top = `${top}px`;
  target.style.left = `${left}px`;

  target.addEventListener("click", handleTargetClick);

  arena.appendChild(target);
  currentTarget = target;
}

/**
 * Đặt lại bộ đếm tự động đổi vị trí mục tiêu mỗi 1 giây
 */
function resetTargetTimer() {
  clearInterval(targetTimer);
  targetTimer = setInterval(() => {
    spawnTarget();
  }, TARGET_INTERVAL_MS);
}

/**
 * Xử lý khi người dùng click trúng mục tiêu
 */
function handleTargetClick(event) {
  if (!isPlaying) return;

  event.stopPropagation();
  score += 1;
  scoreEl.textContent = score;

  const centerX = parseFloat(currentTarget.style.left) + TARGET_SIZE / 2;
  const centerY = parseFloat(currentTarget.style.top);
  showHitEffect(centerX, centerY);

  spawnTarget();
  resetTargetTimer();
}

/**
 * Cập nhật hiển thị thời gian đếm ngược
 */
function updateTimerDisplay() {
  timerEl.textContent = `${timeLeft}s`;
  if (timeLeft <= 5 && timeLeft > 0) {
    timerEl.classList.add("warning");
  } else {
    timerEl.classList.remove("warning");
  }
}

/**
 * Kết thúc trò chơi: dừng đồng hồ, khóa thao tác và hiển thị tổng điểm
 */
function endGame() {
  isPlaying = false;
  clearInterval(countdownTimer);
  clearInterval(targetTimer);
  countdownTimer = null;
  targetTimer = null;

  // Khóa thao tác trong khu vực chơi
  removeTarget();
  arena.classList.add("locked");

  // Hiển thị tổng số điểm đạt được
  overlayTitle.textContent = "Hết giờ!";
  overlayMessage.textContent = "Trò chơi đã kết thúc. Chọn thời gian và bấm nút bên trên để chơi lại.";
  finalScoreEl.textContent = score;
  finalScoreBox.classList.remove("hidden");
  overlay.classList.remove("hidden");

  // Mở lại ô chọn thời gian và nút bắt đầu
  durationInput.disabled = false;
  startBtn.disabled = false;
  startBtn.textContent = "Chơi lại";
}

/**
 * Bắt đầu ván chơi mới với thời gian tùy chọn
 */
function startGame() {
  score = 0;
  timeLeft = getSelectedDuration();
  isPlaying = true;

  scoreEl.textContent = score;
  updateTimerDisplay();

  overlay.classList.add("hidden");
  finalScoreBox.classList.add("hidden");
  arena.classList.remove("locked");

  // Khóa ô chọn thời gian và nút bắt đầu trong khi đang chơi
  durationInput.disabled = true;
  startBtn.disabled = true;
  startBtn.textContent = "Đang chơi...";

  spawnTarget();
  resetTargetTimer();

  clearInterval(countdownTimer);
  countdownTimer = setInterval(() => {
    timeLeft -= 1;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

// Cập nhật trước đồng hồ khi người dùng thay đổi thời gian lúc chưa chơi
durationInput.addEventListener("input", () => {
  if (!isPlaying) {
    const val = parseInt(durationInput.value, 10);
    if (!Number.isNaN(val) && val > 0) {
      timerEl.textContent = `${val}s`;
    }
  }
});

bgColorBtn.addEventListener("click", changeArenaBackground);
playerBtn.addEventListener("click", showPlayerInfo);
startBtn.addEventListener("click", startGame);
