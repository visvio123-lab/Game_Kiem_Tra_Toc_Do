const GAME_DURATION = 30; // Thời gian chơi (giây)
const TARGET_INTERVAL_MS = 1000; // Mục tiêu tự đổi vị trí mỗi 1 giây
const TARGET_SIZE = 48; // Kích thước mục tiêu (px)

const arena = document.getElementById("arena");
const scoreEl = document.getElementById("score");
const timerEl = document.getElementById("timer");
const startBtn = document.getElementById("start-btn");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const finalScoreBox = document.getElementById("final-score-box");
const finalScoreEl = document.getElementById("final-score");

let score = 0;
let timeLeft = GAME_DURATION;
let isPlaying = false;
let countdownTimer = null;
let targetTimer = null;
let currentTarget = null;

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

  // Ngăn sự kiện nổi bọt và cập nhật điểm
  event.stopPropagation();
  score += 1;
  scoreEl.textContent = score;

  // Hiệu ứng phản hồi tại tâm mục tiêu
  const centerX = parseFloat(currentTarget.style.left) + TARGET_SIZE / 2;
  const centerY = parseFloat(currentTarget.style.top);
  showHitEffect(centerX, centerY);

  // Đổi vị trí mục tiêu ngay lập tức và reset lại chu kỳ 1 giây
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
  overlayMessage.textContent = "Trò chơi đã kết thúc. Bấm nút bên trên để chơi lại.";
  finalScoreEl.textContent = score;
  finalScoreBox.classList.remove("hidden");
  overlay.classList.remove("hidden");

  // Mở lại nút bắt đầu để người chơi có thể chơi lại
  startBtn.disabled = false;
  startBtn.textContent = "Chơi lại";
}

/**
 * Bắt đầu ván chơi mới
 */
function startGame() {
  // Khởi tạo lại trạng thái
  score = 0;
  timeLeft = GAME_DURATION;
  isPlaying = true;

  scoreEl.textContent = score;
  updateTimerDisplay();

  // Ẩn màn hình chờ và mở khóa khu vực chơi
  overlay.classList.add("hidden");
  finalScoreBox.classList.add("hidden");
  arena.classList.remove("locked");

  // Khóa nút bắt đầu trong khi đang chơi
  startBtn.disabled = true;
  startBtn.textContent = "Đang chơi...";

  // Sinh mục tiêu đầu tiên và bật chu kỳ đổi vị trí mỗi 1 giây
  spawnTarget();
  resetTargetTimer();

  // Bắt đầu đếm ngược 30 giây
  clearInterval(countdownTimer);
  countdownTimer = setInterval(() => {
    timeLeft -= 1;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

startBtn.addEventListener("click", startGame);
