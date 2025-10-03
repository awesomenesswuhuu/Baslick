console.log('index.js loaded');

let sessionId, currentId, total, studentName;

// DOM refs
const startScreen    = document.getElementById('start-screen');
const gameScreen     = document.getElementById('game-screen');
const beginBtn       = document.getElementById('begin-btn');
const nameInput      = document.getElementById('student-name');
const welcomeMsg     = document.getElementById('welcome-message');
const charRole       = document.getElementById('character-role');
const questionText   = document.getElementById('question-text');
const optionsList    = document.getElementById('options');
const submitBtn      = document.getElementById('submit-answer');
const feedbackCont   = document.getElementById('feedback-container');
const feedbackText   = document.getElementById('feedback-text');
const nextBtn        = document.getElementById('next-btn');
const summaryCont    = document.getElementById('summary');
const finalScoreSpan = document.getElementById('final-score');
const totalSpan      = document.getElementById('total-challenges');
const characterImage = document.getElementById('character-image');

// map roles → image filenames
const roleImages = {
  'CEO':               'conner.png',
  'Marketing Manager': 'krishna.png',
  'HR Manager':        'jacklyn.png',
  'Customer Success':  'john.png',
  'Finance Manager':   'haley.png',
};

beginBtn.onclick   = onBegin;
submitBtn.onclick  = submitAnswer;
nextBtn.onclick    = loadChallenge;

function onBegin() {
  studentName = nameInput.value.trim();
  if (!studentName) return alert('Please enter your name.');
  startScreen.classList.add('hidden');
  gameScreen.classList.remove('hidden');
  startSimulation();
}

function startSimulation() {
  fetch('/api/simulations', { method: 'POST' })
    .then(r => r.json())
    .then(data => {
      sessionId = data.sessionId;
      total     = data.total;
      totalSpan.innerText = total;
      welcomeMsg.innerText = `Welcome, ${studentName}! Ready for your first question?`;
      loadChallenge();
    })
    .catch(console.error);
}

function loadChallenge() {
  // reset UI
  summaryCont.classList.add('hidden');
  feedbackCont.classList.add('hidden');
  nextBtn.style.display   = 'none';
  submitBtn.style.display = 'inline-block';
  document.getElementById('question-container').classList.remove('hidden');
  document.getElementById('character-container').classList.remove('hidden');

  fetch(`/api/simulations/${sessionId}/challenges/next`)
    .then(r => r.json())
    .then(ch => {
      if (ch.done) {
        showSummary(ch.score);
        return;
      }

      currentId = ch.challengeId;
      charRole.innerText     = ch.role;
      questionText.innerText = ch.scenario;

      // swap character image
      const fn = roleImages[ch.role] || 'default.png';
      characterImage.src = fn;
      characterImage.alt = ch.role;

      // render options
      optionsList.innerHTML = '';
      ch.options.forEach(o => {
        const li = document.createElement('li');
        li.innerText  = o.text;
        li.dataset.id = o.id;
        li.onclick    = () => {
          optionsList.querySelectorAll('li').forEach(x => x.classList.remove('selected'));
          li.classList.add('selected');
        };
        optionsList.appendChild(li);
      });
    })
    .catch(console.error);
}

function submitAnswer() {
  const sel = optionsList.querySelector('li.selected');
  if (!sel) return alert('Please select an option.');

  fetch(`/api/simulations/${sessionId}/challenges/${currentId}/answers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ selectedOption: sel.dataset.id })
  })
    .then(r => r.json())
    .then(res => {
      document.getElementById('question-container').classList.add('hidden');
      feedbackText.innerText = res.evaluation.feedback;
      feedbackCont.classList.remove('hidden');

      if (res.done) {
        nextBtn.style.display = 'none';
        showSummary(res.score);
      } else {
        nextBtn.style.display = 'inline-block';
      }
    })
    .catch(console.error);
}

function showSummary(score) {
  // hide everything except summary
  document.getElementById('character-container').classList.add('hidden');
  document.getElementById('question-container').classList.add('hidden');
  feedbackCont.classList.add('hidden');
  summaryCont.classList.remove('hidden');
  finalScoreSpan.innerText = score;
}
