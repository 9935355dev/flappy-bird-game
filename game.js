(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const overlay = document.getElementById('overlay');
  const title = document.getElementById('title');
  const eyebrow = document.getElementById('eyebrow');
  const instructions = document.getElementById('instructions');
  const startButton = document.getElementById('startButton');
  const scoreDisplay = document.getElementById('scoreDisplay');
  const bestDisplay = document.getElementById('bestScore');

  const W = canvas.width;
  const H = canvas.height;
  const groundHeight = 78;
  const bird = { x: 112, y: 270, radius: 15, velocity: 0, rotation: 0 };
  const pipeWidth = 62;
  const pipeGap = 158;
  const pipeSpacing = 205;
  let pipes = [];
  let score = 0;
  let best = Number(localStorage.getItem('flappyBest') || 0);
  let state = 'ready';
  let lastTime = 0;
  let groundOffset = 0;
  let animationId;

  bestDisplay.textContent = best;

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#70c5ce');
    sky.addColorStop(1, '#c6edf0');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#ffffff72';
    for (const [x, y, scale] of [[55, 126, 1], [292, 205, .72], [200, 74, .55]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 34 * scale, 12 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 15 * scale, y - 5 * scale, 14 * scale, 13 * scale, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 2 * scale, y - 9 * scale, 18 * scale, 17 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#a3dba9';
    ctx.beginPath();
    ctx.moveTo(0, H - groundHeight - 22);
    ctx.quadraticCurveTo(85, H - groundHeight - 110, 178, H - groundHeight - 27);
    ctx.quadraticCurveTo(285, H - groundHeight - 125, W, H - groundHeight - 32);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
  }

  function drawPipes() {
    for (const pipe of pipes) {
      const topHeight = pipe.gapY - pipeGap / 2;
      const bottomY = pipe.gapY + pipeGap / 2;
      ctx.fillStyle = '#4caf50';
      ctx.strokeStyle = '#348b42';
      ctx.lineWidth = 3;
      ctx.fillRect(pipe.x, 0, pipeWidth, topHeight);
      ctx.strokeRect(pipe.x + 1.5, -2, pipeWidth - 3, topHeight + 1);
      ctx.fillRect(pipe.x - 5, topHeight - 23, pipeWidth + 10, 23);
      ctx.strokeRect(pipe.x - 3.5, topHeight - 21.5, pipeWidth + 7, 20);
      ctx.fillRect(pipe.x, bottomY, pipeWidth, H - groundHeight - bottomY);
      ctx.strokeRect(pipe.x + 1.5, bottomY, pipeWidth - 3, H - groundHeight - bottomY);
      ctx.fillRect(pipe.x - 5, bottomY, pipeWidth + 10, 23);
      ctx.strokeRect(pipe.x - 3.5, bottomY + 1.5, pipeWidth + 7, 20);

      ctx.fillStyle = '#82d36c';
      ctx.fillRect(pipe.x + 8, 0, 6, Math.max(0, topHeight - 24));
      ctx.fillRect(pipe.x + 8, bottomY + 24, 6, Math.max(0, H - groundHeight - bottomY - 24));
    }
  }

  function drawGround(delta) {
    const groundY = H - groundHeight;
    ctx.fillStyle = '#ded895';
    ctx.fillRect(0, groundY, W, groundHeight);
    ctx.fillStyle = '#8ed35b';
    ctx.fillRect(0, groundY, W, 13);
    ctx.fillStyle = '#70bd48';
    ctx.fillRect(0, groundY + 10, W, 5);
    if (state === 'playing') groundOffset = (groundOffset + delta * 155) % 28;
    ctx.fillStyle = '#c7bf79';
    for (let x = -28 + groundOffset; x < W + 28; x += 28) {
      ctx.fillRect(x, groundY + 25, 14, 4);
      ctx.fillRect(x + 12, groundY + 48, 9, 4);
    }
  }

  function drawBird() {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rotation);
    ctx.fillStyle = '#ffd34e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e7a92b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#f2b937';
    ctx.beginPath();
    ctx.ellipse(-5, 5, 9, 6, -.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(9, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#263d46';
    ctx.beginPath();
    ctx.arc(11, -6, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f28b34';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(26, 3);
    ctx.lineTo(15, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function render(delta = 0) {
    drawBackground();
    drawPipes();
    drawGround(delta);
    drawBird();
  }

  function addPipe(x) {
    const minY = 115;
    const maxY = H - groundHeight - 115;
    pipes.push({ x, gapY: minY + Math.random() * (maxY - minY), passed: false });
  }

  function startGame() {
    score = 0;
    pipes = [];
    bird.y = 270;
    bird.velocity = 0;
    bird.rotation = 0;
    addPipe(W + 35);
    addPipe(W + 35 + pipeSpacing);
    scoreDisplay.textContent = '0';
    scoreDisplay.hidden = false;
    overlay.classList.add('is-hidden');
    state = 'playing';
    flap();
  }

  function flap() {
    if (state !== 'playing') return;
    bird.velocity = -390;
  }

  function endGame() {
    if (state !== 'playing') return;
    state = 'over';
    if (score > best) {
      best = score;
      localStorage.setItem('flappyBest', String(best));
      bestDisplay.textContent = best;
    }
    title.textContent = 'Game over!';
    eyebrow.textContent = score > 0 ? `You scored ${score} ${score === 1 ? 'point' : 'points'}.` : 'Give it another go?';
    instructions.textContent = score >= best && score > 0 ? 'That’s your new best. Ready for another flight?' : 'Tap, click, or press Space to try again.';
    startButton.textContent = 'Play again';
    overlay.classList.remove('is-hidden');
    scoreDisplay.hidden = true;
  }

  function update(delta) {
    if (state !== 'playing') {
      if (state === 'ready') {
        bird.y = 270 + Math.sin(performance.now() / 230) * 8;
        bird.rotation = Math.sin(performance.now() / 230) * .04;
      }
      return;
    }

    bird.velocity += 1500 * delta;
    bird.y += bird.velocity * delta;
    bird.rotation = Math.min(Math.PI / 2, Math.max(-.35, bird.velocity / 550));

    const speed = 155 + Math.min(score * 3, 70);
    for (const pipe of pipes) {
      pipe.x -= speed * delta;
      if (!pipe.passed && pipe.x + pipeWidth < bird.x) {
        pipe.passed = true;
        score += 1;
        scoreDisplay.textContent = String(score);
      }
    }
    pipes = pipes.filter(pipe => pipe.x > -pipeWidth - 10);
    if (pipes.length < 3) addPipe(pipes[pipes.length - 1].x + pipeSpacing);

    const groundY = H - groundHeight;
    if (bird.y + bird.radius >= groundY || bird.y - bird.radius <= 0) {
      endGame();
      return;
    }

    for (const pipe of pipes) {
      const overlapsX = bird.x + bird.radius > pipe.x - 4 && bird.x - bird.radius < pipe.x + pipeWidth + 4;
      const gapTop = pipe.gapY - pipeGap / 2;
      const gapBottom = pipe.gapY + pipeGap / 2;
      if (overlapsX && (bird.y - bird.radius < gapTop || bird.y + bird.radius > gapBottom)) {
        endGame();
        return;
      }
    }
  }

  function frame(time) {
    const delta = Math.min((time - (lastTime || time)) / 1000, 0.033);
    lastTime = time;
    update(delta);
    render(delta);
    animationId = requestAnimationFrame(frame);
  }

  function act() {
    if (state === 'ready' || state === 'over') {
      title.textContent = 'Flappy Bird';
      eyebrow.textContent = 'A tiny bird. A big adventure.';
      instructions.innerHTML = 'Tap, click, or press <kbd>Space</kbd> to fly through the pipes.';
      startButton.textContent = 'Let’s fly!';
      startGame();
    } else {
      flap();
    }
  }

  startButton.addEventListener('click', event => {
    event.stopPropagation();
    act();
  });
  canvas.addEventListener('pointerdown', event => {
    event.preventDefault();
    act();
  });
  document.addEventListener('keydown', event => {
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      event.preventDefault();
      if (!event.repeat) act();
    }
  });
  document.addEventListener('visibilitychange', () => { lastTime = 0; });

  render();
  animationId = requestAnimationFrame(frame);
  window.addEventListener('pagehide', () => cancelAnimationFrame(animationId), { once: true });
})();
