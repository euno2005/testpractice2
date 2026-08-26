/**
 * 1분 구구단 스피드 챌린지 (1-Minute Multiplication Speed Quiz)
 */

// ==========================================================================
// 1. 사운드 효과 시스템 (Web Audio API)
// ==========================================================================
class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (!this.ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        this.ctx = new AudioContext();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, type, duration, startTime = 0, gainLevel = 0.15) {
    if (!this.enabled || !this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);
      
      gain.gain.setValueAtTime(gainLevel, this.ctx.currentTime + startTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + startTime + duration);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start(this.ctx.currentTime + startTime);
      osc.stop(this.ctx.currentTime + startTime + duration);
    } catch (e) {
      console.warn('Audio play error:', e);
    }
  }

  playCorrect(combo = 0) {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const baseFreq = 523.25; // C5
    const pitchBonus = Math.min(combo * 30, 300);
    this.playTone(baseFreq + pitchBonus, 'triangle', 0.12, 0, 0.2);
    this.playTone((baseFreq * 1.25) + pitchBonus, 'sine', 0.18, 0.08, 0.2);
  }

  playWrong() {
    this.init();
    if (!this.enabled || !this.ctx) return;
    this.playTone(220, 'sawtooth', 0.2, 0, 0.2);
    this.playTone(180, 'sawtooth', 0.25, 0.1, 0.2);
  }

  playTick(isUrgent = false) {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const freq = isUrgent ? 880 : 440;
    this.playTone(freq, 'sine', 0.05, 0, 0.08);
  }

  playStart() {
    this.init();
    if (!this.enabled || !this.ctx) return;
    this.playTone(440, 'triangle', 0.1, 0, 0.15);
    this.playTone(554.37, 'triangle', 0.1, 0.1, 0.15);
    this.playTone(659.25, 'triangle', 0.25, 0.2, 0.2);
  }

  playFanfare() {
    this.init();
    if (!this.enabled || !this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, i) => {
      this.playTone(freq, 'triangle', 0.25, i * 0.12, 0.25);
    });
  }
}

// ==========================================================================
// 2. 가벼운 Canvas 폭죽(Confetti) 효과
// ==========================================================================
class ConfettiEffect {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  start(count = 120) {
    this.resize();
    this.particles = [];
    const colors = ['#6366f1', '#f59e0b', '#10b981', '#ef4444', '#ec4899', '#3b82f6', '#8b5cf6'];

    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: this.canvas.width * 0.5 + (Math.random() - 0.5) * 200,
        y: this.canvas.height * 0.4 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 1.2) * 16 - 4,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 15,
        opacity: 1,
        gravity: 0.35,
        drag: 0.98
      });
    }

    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.render();
  }

  render() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    let activeParticles = 0;
    this.particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.rotation += p.rotationSpeed;
      p.opacity -= 0.007;

      if (p.opacity > 0 && p.y < this.canvas.height + 50) {
        activeParticles++;
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.globalAlpha = Math.max(0, p.opacity);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
        this.ctx.restore();
      }
    });

    if (activeParticles > 0) {
      this.animationId = requestAnimationFrame(() => this.render());
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.animationId = null;
    }
  }

  stop() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.particles = [];
  }
}

// ==========================================================================
// 3. 메인 게임 앱 컨트롤러
// ==========================================================================
class MultiplicationGame {
  constructor() {
    this.sound = new SoundFX();
    this.confetti = new ConfettiEffect('confetti-canvas');

    // DOM 요소 캐싱
    this.startScreen = document.getElementById('start-screen');
    this.gameScreen = document.getElementById('game-screen');
    this.resultScreen = document.getElementById('result-screen');

    this.startBtn = document.getElementById('start-btn');
    this.retryBtn = document.getElementById('retry-btn');
    this.shareBtn = document.getElementById('share-btn');
    this.passBtn = document.getElementById('pass-btn');
    this.restartGameBtn = document.getElementById('restart-game-btn');
    this.soundToggleBtn = document.getElementById('sound-toggle-btn');
    this.soundIcon = document.getElementById('sound-icon');

    this.selectAllBtn = document.getElementById('select-all-btn');
    this.selectBasicBtn = document.getElementById('select-basic-btn');
    this.danCheckboxes = document.querySelectorAll('input[name="dan"]');

    this.highScoreDisplay = document.getElementById('high-score-display');
    this.timeRemainingEl = document.getElementById('time-remaining');
    this.timerBox = document.getElementById('timer-box');
    this.timerProgress = document.getElementById('timer-progress');
    this.currentScoreEl = document.getElementById('current-score');
    this.comboBox = document.getElementById('combo-box');
    this.comboCountEl = document.getElementById('combo-count');
    this.floatingFeedback = document.getElementById('floating-feedback');

    this.numAEl = document.getElementById('num-a');
    this.numBEl = document.getElementById('num-b');
    this.quizForm = document.getElementById('quiz-form');
    this.answerInput = document.getElementById('answer-input');

    // 결과 화면 DOM
    this.finalScoreEl = document.getElementById('final-score');
    this.newRecordBadge = document.getElementById('new-record-badge');
    this.gradeEmoji = document.getElementById('grade-emoji');
    this.gradeTitle = document.getElementById('grade-title');
    this.gradeDesc = document.getElementById('grade-desc');
    this.totalAttemptsEl = document.getElementById('total-attempts');
    this.accuracyRateEl = document.getElementById('accuracy-rate');
    this.maxComboEl = document.getElementById('max-combo');
    this.avgSpeedEl = document.getElementById('avg-speed');
    this.mistakesListEl = document.getElementById('mistakes-list');
    this.mistakeCountEl = document.getElementById('mistake-count');
    this.toast = document.getElementById('toast');

    // 게임 상태 변수
    this.GAME_DURATION = 60; // 60초
    this.state = 'start'; // 'start' | 'playing' | 'result'
    this.timeRemaining = 60;
    this.timerInterval = null;
    this.score = 0;
    this.totalAttempts = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.mistakes = [];
    this.currentProblem = null;
    this.lastProblem = null;
    this.highScore = 0;

    this.init();
  }

  init() {
    this.loadSettings();
    this.bindEvents();
    this.updateHighScoreDisplay();
  }

  loadSettings() {
    // 최고 점수 로드
    const savedHighScore = localStorage.getItem('gugudan_high_score');
    if (savedHighScore !== null) {
      this.highScore = parseInt(savedHighScore, 10) || 0;
    }

    // 사운드 설정 로드
    const savedSound = localStorage.getItem('gugudan_sound_enabled');
    if (savedSound !== null) {
      this.sound.enabled = savedSound === 'true';
    }
    this.updateSoundIcon();

    // 단수 설정 로드
    const savedDans = localStorage.getItem('gugudan_selected_dans');
    if (savedDans) {
      try {
        const dans = JSON.parse(savedDans);
        this.danCheckboxes.forEach((cb) => {
          cb.checked = dans.includes(parseInt(cb.value, 10));
        });
      } catch (e) {
        console.error('Failed to parse saved dans', e);
      }
    }
  }

  saveSettings() {
    localStorage.setItem('gugudan_high_score', this.highScore.toString());
    localStorage.setItem('gugudan_sound_enabled', this.sound.enabled.toString());
    const selected = this.getSelectedDans();
    localStorage.setItem('gugudan_selected_dans', JSON.stringify(selected));
  }

  updateSoundIcon() {
    this.soundIcon.textContent = this.sound.enabled ? '🔊' : '🔇';
  }

  updateHighScoreDisplay() {
    this.highScoreDisplay.textContent = `${this.highScore}개`;
  }

  getSelectedDans() {
    const selected = [];
    this.danCheckboxes.forEach((cb) => {
      if (cb.checked) selected.push(parseInt(cb.value, 10));
    });
    // 아무것도 선택 안했을 경우 2~9단 기본 적용
    if (selected.length === 0) {
      this.danCheckboxes.forEach((cb) => (cb.checked = true));
      return [2, 3, 4, 5, 6, 7, 8, 9];
    }
    return selected;
  }

  bindEvents() {
    // 시작 버튼
    this.startBtn.addEventListener('click', () => this.startGame());

    // 재도전 버튼
    this.retryBtn.addEventListener('click', () => this.startGame());

    // 공유하기 버튼
    this.shareBtn.addEventListener('click', () => this.shareResult());

    // 패스 버튼
    this.passBtn.addEventListener('click', () => this.handlePass());

    // 게임 포기(그만하기) 버튼
    this.restartGameBtn.addEventListener('click', () => {
      if (confirm('게임을 중단하고 메인 화면으로 돌아갈까요?')) {
        this.endGame(false);
        this.showScreen('start');
      }
    });

    // 사운드 토글
    this.soundToggleBtn.addEventListener('click', () => {
      this.sound.enabled = !this.sound.enabled;
      this.updateSoundIcon();
      this.saveSettings();
      if (this.sound.enabled) this.sound.playCorrect(0);
    });

    // 단수 선택 단축 버튼
    this.selectAllBtn.addEventListener('click', () => {
      this.danCheckboxes.forEach((cb) => (cb.checked = true));
      this.saveSettings();
    });

    this.selectBasicBtn.addEventListener('click', () => {
      this.danCheckboxes.forEach((cb) => {
        const val = parseInt(cb.value, 10);
        cb.checked = val >= 2 && val <= 9;
      });
      this.saveSettings();
    });

    this.danCheckboxes.forEach((cb) => {
      cb.addEventListener('change', () => this.saveSettings());
    });

    // 답안 입력 이벤트 (초고속 자동 판정 + 폼 엔터키 제출)
    this.answerInput.addEventListener('input', (e) => this.handleInput(e));
    this.quizForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this.checkAnswer(true);
    });

    // 전역 키보드 단축키
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.state === 'playing') {
        e.preventDefault();
        this.handlePass();
      } else if (
        (e.key === 'Enter' || e.code === 'Space') &&
        (this.state === 'start' || this.state === 'result')
      ) {
        // 모달이나 토스트가 아닌 화면에서 Enter/Space로 시작/재시작
        e.preventDefault();
        this.startGame();
      }
    });
  }

  showScreen(screenName) {
    this.state = screenName;
    this.startScreen.classList.remove('active');
    this.gameScreen.classList.remove('active');
    this.resultScreen.classList.remove('active');

    if (screenName === 'start') {
      this.startScreen.classList.add('active');
      this.updateHighScoreDisplay();
    } else if (screenName === 'playing') {
      this.gameScreen.classList.add('active');
      this.focusInput();
    } else if (screenName === 'result') {
      this.resultScreen.classList.add('active');
    }
  }

  focusInput() {
    setTimeout(() => {
      this.answerInput.focus();
    }, 50);
  }

  startGame() {
    this.sound.init();
    this.sound.playStart();
    this.confetti.stop();

    // 상태 초기화
    this.score = 0;
    this.totalAttempts = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.mistakes = [];
    this.lastProblem = null;
    this.timeRemaining = this.GAME_DURATION;

    // UI 초기화
    this.currentScoreEl.textContent = '0';
    this.updateComboUI();
    this.timerBox.classList.remove('urgent');
    this.timerProgress.classList.remove('urgent');
    this.timerProgress.style.width = '100%';
    this.timeRemainingEl.textContent = this.timeRemaining.toFixed(1);
    this.answerInput.value = '';
    this.answerInput.className = 'answer-input';

    this.showScreen('playing');
    this.nextProblem();

    // 타이머 시작 (100ms 정밀도)
    const startTime = performance.now();
    const totalDurationMs = this.GAME_DURATION * 1000;
    let lastSecond = this.GAME_DURATION;

    if (this.timerInterval) clearInterval(this.timerInterval);

    this.timerInterval = setInterval(() => {
      const elapsedMs = performance.now() - startTime;
      const remainingMs = Math.max(0, totalDurationMs - elapsedMs);
      this.timeRemaining = remainingMs / 1000;

      // 프로그레스 바 & 숫자 업데이트
      const progressPercent = (remainingMs / totalDurationMs) * 100;
      this.timerProgress.style.width = `${progressPercent}%`;
      this.timeRemainingEl.textContent = this.timeRemaining.toFixed(1);

      // 마지막 10초 긴급 모드
      const currentSecFloor = Math.ceil(this.timeRemaining);
      if (this.timeRemaining <= 10) {
        this.timerBox.classList.add('urgent');
        this.timerProgress.classList.add('urgent');

        if (currentSecFloor !== lastSecond && currentSecFloor > 0 && currentSecFloor <= 5) {
          this.sound.playTick(true);
        }
      }
      lastSecond = currentSecFloor;

      // 시간 종료
      if (remainingMs <= 0) {
        clearInterval(this.timerInterval);
        this.timerInterval = null;
        this.endGame(true);
      }
    }, 50);
  }

  nextProblem() {
    const selectedDans = this.getSelectedDans();
    let a, b, problemKey;

    // 직전 문제와 중복 방지
    do {
      a = selectedDans[Math.floor(Math.random() * selectedDans.length)];
      b = Math.floor(Math.random() * 9) + 1; // 1~9
      problemKey = `${a}x${b}`;
    } while (selectedDans.length > 1 && this.lastProblem === problemKey);

    this.lastProblem = problemKey;
    this.currentProblem = { a, b, answer: a * b };

    this.numAEl.textContent = a;
    this.numBEl.textContent = b;
    this.answerInput.value = '';
    this.answerInput.className = 'answer-input';
    this.focusInput();
  }

  handleInput(e) {
    const valStr = this.answerInput.value.trim();
    if (!valStr || !this.currentProblem) return;

    const valNum = parseInt(valStr, 10);
    const correctAns = this.currentProblem.answer;

    // 1. 입력값이 정답과 완벽히 일치하면 Enter를 누르지 않아도 즉시 정답 처리!
    if (valNum === correctAns) {
      this.onCorrect();
    } 
    // 2. 정답의 자리수 이상을 입력했는데 오답인 경우 (예: 정답이 42인데 56을 쳤을 때)
    else if (valStr.length >= correctAns.toString().length) {
      // 엔터를 누르지 않아도 자리수가 찼는데 틀렸다면 오답 피드백 살짝 준비 또는 대기
      // (사용자가 오타 치고 백스페이스 누를 수도 있으므로 즉시 오답처리는 Enter 때 하거나 유지)
    }
  }

  checkAnswer(isManualSubmit = false) {
    const valStr = this.answerInput.value.trim();
    if (!valStr || !this.currentProblem) return;

    const valNum = parseInt(valStr, 10);
    const correctAns = this.currentProblem.answer;

    if (valNum === correctAns) {
      this.onCorrect();
    } else {
      this.onWrong(valNum);
    }
  }

  onCorrect() {
    this.score++;
    this.totalAttempts++;
    this.combo++;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }

    this.sound.playCorrect(this.combo);
    this.currentScoreEl.textContent = this.score;
    this.updateComboUI();

    // 정답 시각 효과
    this.answerInput.classList.add('correct-pulse');
    this.showFloatingFeedback(`+1 정답! ${this.combo >= 5 ? `🔥 ${this.combo}콤보` : ''}`, 'show-correct');

    setTimeout(() => {
      this.nextProblem();
    }, 80);
  }

  onWrong(userVal) {
    this.totalAttempts++;
    this.mistakes.push({
      a: this.currentProblem.a,
      b: this.currentProblem.b,
      answer: this.currentProblem.answer,
      userAnswer: isNaN(userVal) ? '미입력' : userVal,
      isPass: false
    });

    this.combo = 0;
    this.updateComboUI();
    this.sound.playWrong();

    this.answerInput.classList.add('wrong-shake');
    this.showFloatingFeedback(`땡! (${this.currentProblem.a}×${this.currentProblem.b}=${this.currentProblem.answer})`, 'show-wrong');

    setTimeout(() => {
      this.answerInput.value = '';
      this.answerInput.classList.remove('wrong-shake');
      this.nextProblem();
    }, 450);
  }

  handlePass() {
    if (this.state !== 'playing' || !this.currentProblem) return;

    this.totalAttempts++;
    this.mistakes.push({
      a: this.currentProblem.a,
      b: this.currentProblem.b,
      answer: this.currentProblem.answer,
      userAnswer: '패스',
      isPass: true
    });

    this.combo = 0;
    this.updateComboUI();
    this.sound.playWrong();

    this.showFloatingFeedback(`패스! (${this.currentProblem.a}×${this.currentProblem.b}=${this.currentProblem.answer})`, 'show-wrong');
    this.nextProblem();
  }

  updateComboUI() {
    if (this.combo >= 3) {
      this.comboBox.classList.add('active');
      this.comboCountEl.textContent = this.combo;
    } else {
      this.comboBox.classList.remove('active');
    }
  }

  showFloatingFeedback(text, className) {
    this.floatingFeedback.textContent = text;
    this.floatingFeedback.className = `floating-feedback ${className}`;
    setTimeout(() => {
      this.floatingFeedback.className = 'floating-feedback';
    }, 600);
  }

  endGame(completed = true) {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }

    if (!completed) return;

    // 신기록 확인
    const isNewRecord = this.score > this.highScore && this.score > 0;
    if (isNewRecord) {
      this.highScore = this.score;
      this.saveSettings();
    }

    this.sound.playFanfare();
    this.confetti.start(isNewRecord ? 200 : 120);

    // 통계 계산
    const accuracy = this.totalAttempts > 0 ? Math.round((this.score / this.totalAttempts) * 100) : 0;
    const avgSpeed = this.totalAttempts > 0 ? (this.GAME_DURATION / this.totalAttempts).toFixed(2) : '0.00';

    // 결과 렌더링
    this.finalScoreEl.textContent = this.score;
    this.totalAttemptsEl.textContent = `${this.totalAttempts}문제`;
    this.accuracyRateEl.textContent = `${accuracy}%`;
    this.maxComboEl.textContent = `${this.maxCombo}연속`;
    this.avgSpeedEl.textContent = `${avgSpeed}초`;

    this.newRecordBadge.style.display = isNewRecord ? 'inline-block' : 'none';

    // 등급 결정
    const rankInfo = this.getRankInfo(this.score);
    this.gradeEmoji.textContent = rankInfo.emoji;
    this.gradeTitle.textContent = rankInfo.title;
    this.gradeDesc.textContent = rankInfo.desc;

    // 오답 노트 렌더링
    this.renderMistakes();

    this.showScreen('result');
  }

  getRankInfo(score) {
    if (score >= 60) {
      return { emoji: '⚡', title: '구구단의 신 (신계 도달)', desc: '1초에 1문제 이상! 인간 계산기의 경지입니다!' };
    } else if (score >= 45) {
      return { emoji: '👑', title: '암산 마스터', desc: '경이로운 반응 속도와 두뇌 회전력을 가지셨군요!' };
    } else if (score >= 35) {
      return { emoji: '🔥', title: '구구단 고수', desc: '엄청난 스피드! 상위 5% 실력자입니다.' };
    } else if (score >= 25) {
      return { emoji: '🎯', title: '실력자', desc: '기본기가 매우 탄탄하시네요. 조금만 더 하면 고수!' };
    } else if (score >= 15) {
      return { emoji: '🌱', title: '구구단 꿈나무', desc: '좋은 페이스입니다! 반복 연습으로 30개를 노려보세요.' };
    } else {
      return { emoji: '🐣', title: '도전 시작 단계', desc: '조금 더 침착하게 집중하면 점수가 쑥쑥 오를 거예요!' };
    }
  }

  renderMistakes() {
    this.mistakesListEl.innerHTML = '';
    this.mistakeCountEl.textContent = this.mistakes.length;

    if (this.mistakes.length === 0) {
      this.mistakesListEl.innerHTML = '<div class="no-mistakes-msg">🎉 오답 없이 완벽하게 풀었습니다! (100% 정답률)</div>';
      return;
    }

    this.mistakes.forEach((m) => {
      const chip = document.createElement('div');
      chip.className = 'mistake-chip';
      const userText = m.isPass ? '패스' : m.userAnswer;
      chip.innerHTML = `
        <span>${m.a} × ${m.b} = </span>
        <span class="wrong-val">${userText}</span>
        <span>👉</span>
        <span class="correct-val">${m.answer}</span>
      `;
      this.mistakesListEl.appendChild(chip);
    });
  }

  shareResult() {
    const accuracy = this.totalAttempts > 0 ? Math.round((this.score / this.totalAttempts) * 100) : 0;
    const text = `⚡ [1분 구구단 스피드 챌린지 결과]
🏆 점수: ${this.score}개 정답!
📊 정확도: ${accuracy}% (${this.totalAttempts}문제 중 ${this.score}개)
🔥 최대 콤보: ${this.maxCombo}연속
칭호: ${this.gradeEmoji.textContent} ${this.gradeTitle.textContent}

1분 동안 구구단 몇 개 풀 수 있을까? 지금 도전해보세요!`;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        this.showToast('기록이 클립보드에 복사되었습니다! 친구들에게 공유해보세요.');
      }).catch(() => {
        this.fallbackCopy(text);
      });
    } else {
      this.fallbackCopy(text);
    }
  }

  fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      this.showToast('기록이 클립보드에 복사되었습니다!');
    } catch (err) {
      alert('복사에 실패했습니다. 직접 복사해주세요:\n\n' + text);
    }
    document.body.removeChild(textarea);
  }

  showToast(msg) {
    this.toast.textContent = msg;
    this.toast.classList.add('show');
    setTimeout(() => {
      this.toast.classList.remove('show');
    }, 2500);
  }
}

// 앱 실행
document.addEventListener('DOMContentLoaded', () => {
  window.game = new MultiplicationGame();
});
