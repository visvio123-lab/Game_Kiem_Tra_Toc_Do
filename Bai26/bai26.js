const STUDENT_ID = "241A10549"; // Mã sinh viên Cao Trần Phong
const DEFAULT_DURATION = 30;
const LEADERBOARD_KEY = "bai26_top5_players";

/**
 * Cấu hình 3 cấp độ:
 * - Level 1: Chậm (1.5s), kích thước 56px, điểm max = 9 (cần > 6 tức từ 7 điểm để lên Level 2)
 * - Level 2: Trung bình (1.0s), kích thước 46px, điểm max = 15 (cần > 10 tức từ 11 điểm để lên Level 3)
 * - Level 3: Nhanh (0.65s), kích thước 38px, điểm max = 24
 */
const LEVELS = [
  {
    level: 1,
    name: "Chậm",
    intervalMs: 1500,
    targetSize: 56,
    maxScore: 9,
    targetClass: ""
  },
  {
    level: 2,
    name: "Trung bình",
    intervalMs: 1000,
    targetSize: 46,
    maxScore: 15,
    targetClass: "lv2"
  },
  {
    level: 3,
    name: "Nhanh",
    intervalMs: 650,
    targetSize: 38,
    maxScore: 24,
    targetClass: "lv3"
  }
];

const arena = document.getElementById("arena");
const scoreEl = document.getElementById("score");
const levelDisplayEl = document.getElementById("level-display");
const timerEl = document.getElementById("timer");
const startBtn = document.getElementById("start-btn");
const playerNameInput = document.getElementById("player-name-input");
const durationInput = document.getElementById("duration-input");
const bgColorBtn = document.getElementById("bg-color-btn");
const playerBtn = document.getElementById("player-btn");
const playerInfo = document.getElementById("player-info");
const studentIdEl = document.getElementById("student-id");
const levelProgressText = document.getElementById("level-progress-text");
const speedText = document.getElementById("speed-text");
const levelProgressBar = document.getElementById("level-progress-bar");
const levelToast = document.getElementById("level-toast");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlay-title");
const overlayMessage = document.getElementById("overlay-message");
const finalScoreBox = document.getElementById("final-score-box");
const finalScoreEl = document.getElementById("final-score");
const finalLevelNote = document.getElementById("final-level-note");
const leaderboardBody = document.getElementById("leaderboard-body");
const clearLeaderboardBtn = document.getElementById("clear-leaderboard-btn");

let totalScore = 0;
let levelScore = 0;
let currentLevelIndex = 0;
let timeLeft = DEFAULT_DURATION;
let selectedDuration = DEFAULT_DURATION;
let isPlaying = false;
let countdownTimer = null;
let targetTimer = null;
let toastTimer = null;
let currentTarget = null;

function getCurrentLevel() {
  return LEVELS[currentLevelIndex];
}

/**
 * Đổi màu nền ngẫu nhiên cho khu vực chơi #arena
 */
function changeArenaBackground() {
  const hue = Math.floor(Math.random() * 360);
  const saturation = Math.floor(Math.random() * 35) + 40;
  const lightness = Math.floor(Math.random() * 18) + 14;
  arena.style.backgroundColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

/**
 * Hiển thị / ẩn mã sinh viên
 */
function showPlayerInfo() {
  studentIdEl.textContent = STUDENT_ID;
  playerInfo.classList.toggle("hidden");
}

/**
 * Lấy thời gian chơi hợp lệ từ ô nhập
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
 * Hiển thị thông báo ngắn khi lên Level
 */
function showLevelToast(message) {
  clearTimeout(toastTimer);
  levelToast.textContent = message;
  levelToast.classList.remove("hidden");
  toastTimer = setTimeout(() => {
    levelToast.classList.add("hidden");
  }, 1800);
}

/**
 * Cập nhật giao diện thông tin Level và thanh tiến độ
 */
function updateLevelUI() {
  const cfg = getCurrentLevel();
  const threshold = Math.floor((cfg.maxScore * 2) / 3);

  levelDisplayEl.textContent = `Lv ${cfg.level} · ${cfg.name}`;
  speedText.textContent = `Tốc độ: ${(cfg.intervalMs / 1000).toFixed(2).replace(/\.00$/, "")}s / lần`;

  if (currentLevelIndex < LEVELS.length - 1) {
    const nextLevel = LEVELS[currentLevelIndex + 1].level;
    levelProgressText.textContent = `Tiến độ Level ${cfg.level}: ${levelScore} / ${cfg.maxScore} (Cần > ${threshold} để lên Level ${nextLevel})`;
    const percent = Math.min(100, Math.round((levelScore / (threshold + 1)) * 100));
    levelProgressBar.style.width = `${percent}%`;
  } else {
    levelProgressText.textContent = `Level tối đa (${cfg.level} · ${cfg.name}): ${levelScore} điểm ở cấp này`;
    const percent = Math.min(100, Math.round((levelScore / cfg.maxScore) * 100));
    levelProgressBar.style.width = `${percent}%`;
  }
}

/**
 * Tạo tọa độ ngẫu nhiên nằm gọn trong #arena theo kích thước mục tiêu của Level hiện tại
 */
function getRandomPosition(size) {
  const maxLeft = arena.clientWidth - size;
  const maxTop = arena.clientHeight - size;

  const left = Math.floor(Math.random() * (maxLeft + 1));
  const top = Math.floor(Math.random() * (maxTop + 1));

  return { top, left };
}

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

function removeTarget() {
  if (currentTarget) {
    currentTarget.remove();
    currentTarget = null;
  }
}

/**
 * Sinh mục tiêu mới theo tốc độ & kích thước của Level hiện tại
 */
function spawnTarget() {
  if (!isPlaying) return;

  removeTarget();

  const cfg = getCurrentLevel();
  const target = document.createElement("div");
  target.className = cfg.targetClass ? `target ${cfg.targetClass}` : "target";
  target.style.width = `${cfg.targetSize}px`;
  target.style.height = `${cfg.targetSize}px`;
  target.setAttribute("role", "button");
  target.setAttribute("aria-label", "Mục tiêu");

  const { top, left } = getRandomPosition(cfg.targetSize);
  target.style.top = `${top}px`;
  target.style.left = `${left}px`;

  target.addEventListener("click", handleTargetClick);

  arena.appendChild(target);
  currentTarget = target;
}

/**
 * Đặt lại bộ đếm đổi vị trí theo tốc độ của Level hiện tại
 */
function resetTargetTimer() {
  clearInterval(targetTimer);
  const { intervalMs } = getCurrentLevel();
  targetTimer = setInterval(() => {
    spawnTarget();
  }, intervalMs);
}

/**
 * Kiểm tra điều kiện lên cấp: đạt hơn 2/3 số điểm max của Level hiện tại
 */
function checkLevelUp() {
  if (currentLevelIndex >= LEVELS.length - 1) return;

  const cfg = getCurrentLevel();
  if (levelScore > (cfg.maxScore * 2) / 3) {
    currentLevelIndex += 1;
    levelScore = 0;
    const nextCfg = getCurrentLevel();
    showLevelToast(`🎉 Lên Level ${nextCfg.level} (${nextCfg.name})!`);
  }
}

/**
 * Xử lý khi click trúng mục tiêu
 */
function handleTargetClick(event) {
  if (!isPlaying) return;

  event.stopPropagation();
  const cfg = getCurrentLevel();
  const centerX = parseFloat(currentTarget.style.left) + cfg.targetSize / 2;
  const centerY = parseFloat(currentTarget.style.top);
  showHitEffect(centerX, centerY);

  totalScore += 1;
  levelScore += 1;
  scoreEl.textContent = totalScore;

  checkLevelUp();
  updateLevelUI();

  spawnTarget();
  resetTargetTimer();
}

function updateTimerDisplay() {
  timerEl.textContent = `${timeLeft}s`;
  if (timeLeft <= 5 && timeLeft > 0) {
    timerEl.classList.add("warning");
  } else {
    timerEl.classList.remove("warning");
  }
}

/* ==================== TOP 5 NGƯỜI CHƠI ==================== */

function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LEADERBOARD_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveScoreToLeaderboard(entry) {
  const list = loadLeaderboard();
  list.push(entry);

  // Sắp xếp điểm cao nhất -> Level cao nhất -> Thời gian ngắn hơn
  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.level !== a.level) return b.level - a.level;
    return a.duration - b.duration;
  });

  const top5 = list.slice(0, 5);
  localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(top5));
  renderLeaderboard(top5);
}

function renderLeaderboard(list = loadLeaderboard()) {
  leaderboardBody.innerHTML = "";

  if (list.length === 0) {
    const row = document.createElement("tr");
    row.innerHTML = `<td colspan="4" class="empty-row">Chưa có dữ liệu. Hãy chơi ván đầu tiên!</td>`;
    leaderboardBody.appendChild(row);
    return;
  }

  list.forEach((item, index) => {
    const row = document.createElement("tr");

    const rankTd = document.createElement("td");
    rankTd.textContent = `#${index + 1}`;

    const nameTd = document.createElement("td");
    nameTd.textContent = item.name;

    const scoreTd = document.createElement("td");
    scoreTd.textContent = item.score;

    const levelTd = document.createElement("td");
    levelTd.textContent = `Lv ${item.level} (${item.duration}s)`;

    row.append(rankTd, nameTd, scoreTd, levelTd);
    leaderboardBody.appendChild(row);
  });
}

function clearLeaderboard() {
  localStorage.removeItem(LEADERBOARD_KEY);
  renderLeaderboard([]);
}

/* ==================== VÒNG ĐỜI TRÒ CHƠI ==================== */

function endGame() {
  isPlaying = false;
  clearInterval(countdownTimer);
  clearInterval(targetTimer);
  countdownTimer = null;
  targetTimer = null;

  // Khóa thao tác trong khu vực chơi
  removeTarget();
  arena.classList.add("locked");

  const finalLevel = getCurrentLevel();
  const playerName = playerNameInput.value.trim() || "Người chơi";

  // Lưu vào Top 5
  saveScoreToLeaderboard({
    name: playerName,
    score: totalScore,
    level: finalLevel.level,
    duration: selectedDuration
  });

  // Hiển thị tổng số điểm đạt được
  overlayTitle.textContent = "Hết giờ!";
  overlayMessage.textContent = `Chúc mừng ${playerName}! Kết quả đã được cập nhật vào Bảng xếp hạng Top 5.`;
  finalScoreEl.textContent = totalScore;
  finalLevelNote.textContent = `Đạt Level ${finalLevel.level} (${finalLevel.name}) · Thời gian ${selectedDuration}s`;
  finalScoreBox.classList.remove("hidden");
  overlay.classList.remove("hidden");

  // Mở khóa điều khiển để chơi lại
  playerNameInput.disabled = false;
  durationInput.disabled = false;
  startBtn.disabled = false;
  startBtn.textContent = "Chơi lại";
}

function startGame() {
  totalScore = 0;
  levelScore = 0;
  currentLevelIndex = 0;
  selectedDuration = getSelectedDuration();
  timeLeft = selectedDuration;
  isPlaying = true;

  scoreEl.textContent = totalScore;
  updateTimerDisplay();
  updateLevelUI();

  overlay.classList.add("hidden");
  finalScoreBox.classList.add("hidden");
  levelToast.classList.add("hidden");
  arena.classList.remove("locked");

  playerNameInput.disabled = true;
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
clearLeaderboardBtn.addEventListener("click", clearLeaderboard);

// Khởi tạo giao diện ban đầu
updateLevelUI();
renderLeaderboard();
