// --- Game Settings ---
const canvas = document.getElementById('pongCanvas');
const ctx = canvas.getContext('2d');

const paddleWidth = 15;
const paddleHeight = 100;
const ballRadius = 10;
const canvasWidth = canvas.width;
const canvasHeight = canvas.height;
const WIN_SCORE = 5;

const MULTI_PADDLE_SPEED = 8;

const difficultySettings = {
    easy:    { ballSpeed: 2.6, aiSpeed: 1.8 },
    medium:  { ballSpeed: 6, aiSpeed: 6 },
    hard:    { ballSpeed: 8, aiSpeed: 10 }
};
let currentDifficulty = 'medium';

let leftPaddle = {
    x: 10,
    y: canvasHeight / 2 - paddleHeight / 2,
    width: paddleWidth,
    height: paddleHeight,
    speed: MULTI_PADDLE_SPEED,
    moveUp: false,
    moveDown: false
};

let rightPaddle = {
    x: canvasWidth - paddleWidth - 10,
    y: canvasHeight / 2 - paddleHeight / 2,
    width: paddleWidth,
    height: paddleHeight,
    speed: MULTI_PADDLE_SPEED,
    moveUp: false,
    moveDown: false
};

let ball = {
    x: canvasWidth / 2,
    y: canvasHeight / 2,
    vx: difficultySettings[currentDifficulty].ballSpeed * (Math.random() > 0.5 ? 1 : -1),
    vy: (Math.random() * 4 - 2),
    radius: ballRadius
};

let leftScore = 0, rightScore = 0;
let gamePaused = true;
let gameMode = null;
let winnerSide = null;

// --- DOM Elements ---
const modeSelectOverlay = document.getElementById("modeSelectOverlay");
const singlePlayerBtn = document.getElementById("singlePlayerBtn");
const multiPlayerBtn = document.getElementById("multiPlayerBtn");
const difficultyButtons = document.getElementById("difficultyButtons");
const instructions = document.getElementById("instructions");
const winOverlay = document.getElementById("winOverlay");
const winBox = document.getElementById("winBox");
const saveWinBtn = document.getElementById("saveWinBtn");

// --- Mode Select Overlay ---
function showModeSelectOverlay() {
    modeSelectOverlay.style.display = "flex";
    difficultyButtons.style.display = "none";
    instructions.textContent = "Select a game mode to begin.";
    gameMode = null;
    gamePaused = true;
    hideWinOverlay();
}

function hideModeSelectOverlay() {
    modeSelectOverlay.style.display = "none";
    gamePaused = false;
}

singlePlayerBtn.onclick = () => {
    gameMode = "single";
    hideModeSelectOverlay();
    difficultyButtons.style.display = "block";
    instructions.textContent = "Single Player: Use mouse or arrow keys to control your paddle.\n Get 5 points to win!";
    resetGame();
    setWinOverlaySinglePlayer();
};

multiPlayerBtn.onclick = () => {
    gameMode = "multi";
    hideModeSelectOverlay();
    difficultyButtons.style.display = "none";
    instructions.textContent = "Multiplayer: Left - W/S, Right - Up/Down Arrows.\n Get 5 points to win!";
    resetGame();
    setWinOverlayMultiplayer();
};

function setWinOverlaySinglePlayer() {
    saveWinBtn.textContent = "Play Again";
    leftPaddle.speed = MULTI_PADDLE_SPEED;
    rightPaddle.speed = difficultySettings[currentDifficulty].aiSpeed;
}
function setWinOverlayMultiplayer() {
    saveWinBtn.textContent = "Play Again";
    leftPaddle.speed = MULTI_PADDLE_SPEED;
    rightPaddle.speed = MULTI_PADDLE_SPEED;
}

// --- Mouse Control for Single Player ---
canvas.addEventListener('mousemove', function(evt) {
    if (gamePaused || gameMode !== "single") return;
    const rect = canvas.getBoundingClientRect();
    const mouseY = evt.clientY - rect.top;
    leftPaddle.y = mouseY - leftPaddle.height / 2;
    clampLeftPaddle();
});

// --- Keyboard Control ---
document.addEventListener('keydown', function(e) {
    if (gamePaused) return;
    if (["ArrowUp", "ArrowDown", "w", "W", "s", "S"].includes(e.key)) e.preventDefault();

    if (gameMode === "single") {
        if (e.key === "ArrowUp") leftPaddle.moveUp = true;
        if (e.key === "ArrowDown") leftPaddle.moveDown = true;
    } else if (gameMode === "multi") {
        if (e.key === "w" || e.key === "W") leftPaddle.moveUp = true;
        if (e.key === "s" || e.key === "S") leftPaddle.moveDown = true;
        if (e.key === "ArrowUp") rightPaddle.moveUp = true;
        if (e.key === "ArrowDown") rightPaddle.moveDown = true;
    }
});
document.addEventListener('keyup', function(e) {
    if (gamePaused) return;
    if (gameMode === "single") {
        if (e.key === "ArrowUp") leftPaddle.moveUp = false;
        if (e.key === "ArrowDown") leftPaddle.moveDown = false;
    } else if (gameMode === "multi") {
        if (e.key === "w" || e.key === "W") leftPaddle.moveUp = false;
        if (e.key === "s" || e.key === "S") leftPaddle.moveDown = false;
        if (e.key === "ArrowUp") rightPaddle.moveUp = false;
        if (e.key === "ArrowDown") rightPaddle.moveDown = false;
    }
});

// --- Paddle Movement ---
function moveLeftPaddleKeyboard() {
    if (leftPaddle.moveUp) leftPaddle.y -= leftPaddle.speed;
    if (leftPaddle.moveDown) leftPaddle.y += leftPaddle.speed;
    clampLeftPaddle();
}
function moveRightPaddleKeyboard() {
    if (rightPaddle.moveUp) rightPaddle.y -= rightPaddle.speed;
    if (rightPaddle.moveDown) rightPaddle.y += rightPaddle.speed;
    clampRightPaddle();
}
function clampLeftPaddle() {
    if (leftPaddle.y < 0) leftPaddle.y = 0;
    if (leftPaddle.y + leftPaddle.height > canvasHeight)
        leftPaddle.y = canvasHeight - leftPaddle.height;
}
function clampRightPaddle() {
    if (rightPaddle.y < 0) rightPaddle.y = 0;
    if (rightPaddle.y + rightPaddle.height > canvasHeight)
        rightPaddle.y = canvasHeight - rightPaddle.height;
}

// --- AI Movement for Single Player ---
function moveRightPaddleAI() {
    rightPaddle.speed = difficultySettings[currentDifficulty].aiSpeed;
    const targetY = ball.y - rightPaddle.height / 2;
    if (rightPaddle.y < targetY) {
        rightPaddle.y += rightPaddle.speed;
        if (rightPaddle.y > targetY) rightPaddle.y = targetY;
    } else if (rightPaddle.y > targetY) {
        rightPaddle.y -= rightPaddle.speed;
        if (rightPaddle.y < targetY) rightPaddle.y = targetY;
    }
    clampRightPaddle();
}

// --- Drawing ---
function draw() {
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = "#fff";
    ctx.fillRect(leftPaddle.x, leftPaddle.y, leftPaddle.width, leftPaddle.height);
    ctx.fillRect(rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height);

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = "32px Arial";
    ctx.fillText(leftScore.toString(), canvasWidth * 0.25, 50);
    ctx.fillText(rightScore.toString(), canvasWidth * 0.75, 50);

    ctx.font = "18px Arial";
    ctx.fillText("Mode: " + (gameMode === "single"
        ? currentDifficulty.charAt(0).toUpperCase() + currentDifficulty.slice(1)
        : "Multiplayer"), canvasWidth/2 - 70, 30);
}

// --- Ball Physics & Collisions ---
function updateBall() {
    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.vy *= -1;
    }
    if (ball.y + ball.radius > canvasHeight) {
        ball.y = canvasHeight - ball.radius;
        ball.vy *= -1;
    }

    if (
        ball.x - ball.radius < leftPaddle.x + leftPaddle.width &&
        ball.y > leftPaddle.y &&
        ball.y < leftPaddle.y + leftPaddle.height
    ) {
        ball.x = leftPaddle.x + leftPaddle.width + ball.radius;
        ball.vx *= -1;
        const hitPoint = (ball.y - (leftPaddle.y + leftPaddle.height/2)) / (leftPaddle.height/2);
        ball.vy = hitPoint * (gameMode === "single" ? difficultySettings[currentDifficulty].ballSpeed : MULTI_PADDLE_SPEED);
    }

    if (
        ball.x + ball.radius > rightPaddle.x &&
        ball.y > rightPaddle.y &&
        ball.y < rightPaddle.y + rightPaddle.height
    ) {
        ball.x = rightPaddle.x - ball.radius;
        ball.vx *= -1;
        const hitPoint = (ball.y - (rightPaddle.y + rightPaddle.height/2)) / (rightPaddle.height/2);
        ball.vy = hitPoint * (gameMode === "single" ? difficultySettings[currentDifficulty].ballSpeed : MULTI_PADDLE_SPEED);
    }

    if (ball.x - ball.radius < 0) {
        rightScore++;
        resetBall(-1);
    }
    if (ball.x + ball.radius > canvasWidth) {
        leftScore++;
        resetBall(1);
    }
}

// --- Difficulty Buttons ---
window.setDifficulty = function(mode) {
    currentDifficulty = mode;
    resetBall(ball.vx > 0 ? 1 : -1);
    leftScore = 0; rightScore = 0;
    rightPaddle.speed = difficultySettings[currentDifficulty].aiSpeed;
}

// --- Win Handling ---
function showWinOverlay(winner = null) {
    gamePaused = true;
    winOverlay.style.display = "flex";
    winnerSide = winner;
    if (gameMode === "single") {
        if (leftScore >= WIN_SCORE) {
            winBox.querySelector("h2").textContent = "You Win!";
        } else if (rightScore >= WIN_SCORE) {
            winBox.querySelector("h2").textContent = "Bot Wins!";
        }
    } else if (gameMode === "multi") {
        if (winnerSide === "left") {
            winBox.querySelector("h2").textContent = "Player 1 Wins!";
        } else if (winnerSide === "right") {
            winBox.querySelector("h2").textContent = "Player 2 Wins!";
        } else {
            winBox.querySelector("h2").textContent = "You Win!";
        }
    }
}

function hideWinOverlay() {
    winOverlay.style.display = "none";
    gamePaused = false;
    winnerSide = null;
}

// --- Overlay Events ---
function setupWinOverlayEvents() {
    saveWinBtn.onclick = () => {
        hideWinOverlay();
        showModeSelectOverlay();
        resetGame();
    };
}

function resetGame() {
    leftScore = 0;
    rightScore = 0;
    leftPaddle.y = canvasHeight / 2 - paddleHeight / 2;
    rightPaddle.y = canvasHeight / 2 - paddleHeight / 2;
    leftPaddle.moveUp = false;
    leftPaddle.moveDown = false;
    rightPaddle.moveUp = false;
    rightPaddle.moveDown = false;
    resetBall(ball.vx > 0 ? 1 : -1);
}

function resetBall(direction) {
    ball.x = canvasWidth / 2;
    ball.y = canvasHeight / 2;
    ball.vx = difficultySettings[currentDifficulty].ballSpeed * direction;
    ball.vy = (Math.random() * 4 - 2);
}

// --- Main Loop ---
function gameLoop() {
    if (!gamePaused && gameMode) {
        moveLeftPaddleKeyboard();
        if (gameMode === "single") moveRightPaddleAI();
        else moveRightPaddleKeyboard();
        updateBall();
        draw();

        if (gameMode === "single") {
            if (leftScore >= WIN_SCORE || rightScore >= WIN_SCORE) {
                showWinOverlay();
            }
        } else if (gameMode === "multi") {
            if (leftScore >= WIN_SCORE) {
                showWinOverlay("left");
            } else if (rightScore >= WIN_SCORE) {
                showWinOverlay("right");
            }
        }
    }
    requestAnimationFrame(gameLoop);
}

// --- Initialize ---
setupWinOverlayEvents();
showModeSelectOverlay();
gameLoop();
