// app.js
require('dotenv').config();
const express   = require('express');
const path      = require('path');
const { v4: uuidv4 } = require('uuid');

const app  = express();
const PORT = process.env.PORT || 3000;

// 1) JSON bodies
app.use(express.json());

// 2) Serve static assets from ./public
app.use(express.static(path.join(__dirname, 'public')));

// ——— In-memory data pools ———
const companyNames = [
  'Alpha Innovations',
  'Beta Solutions',
  'Gamma Tech',
  'Delta Dynamics',
  'Epsilon Enterprises'
];
const industries = [
  'Technology Consulting',
  'Healthcare Services',
  'Green Energy Startup',
  'EdTech / Online Learning',
  'Fintech / Digital Payments'
];
const owners = [
  'Alice Johnson',
  'Bob Smith',
  'Carol Lee',
  'David Patel',
  'Eva Martinez'
];
const sessions = {};
const challenges = [
  {
    id: 'challenge_ceo',
    role: 'CEO',
    scenario: 'As CEO of {{name}}, propose a growth strategy for Q3.',
    options: [
      { id: 'opt1', text: 'Focus on digital marketing.' },
      { id: 'opt2', text: 'Slash prices to drive volume.' }
    ],
    correct: 'opt1',
    feedbackCorrect: '✅ Good: digital marketing scales quickly.',
    feedbackIncorrect: '❌ Price cuts can hurt margins.'
  },
  {
    id: 'challenge_marketing',
    role: 'Marketing Manager',
    scenario: 'Your MQLs are low; choose a campaign.',
    options: [
      { id: 'opt1', text: 'Run webinars with influencers.' },
      { id: 'opt2', text: 'Buy TV ads.' }
    ],
    correct: 'opt1',
    feedbackCorrect: '✅ Webinars reach a targeted audience.',
    feedbackIncorrect: '❌ TV ads are too broad.'
  },
  {
    id: 'challenge_hr',
    role: 'HR Manager',
    scenario: 'Your turnover has spiked 30%. Design a retention plan.',
    options: [
      { id: 'opt1', text: 'Launch peer-recognition & career ladders.' },
      { id: 'opt2', text: 'Send a memo reminding employees of benefits.' },
      { id: 'opt3', text: 'Threaten involuntary terminations.' }
    ],
    correct: 'opt1',
    feedbackCorrect: '✅ Recognition and development boost morale.',
    feedbackIncorrect: '❌ Memos alone don’t move the needle.'
  },
  {
    id: 'challenge_customer',
    role: 'Customer Success',
    scenario: 'A top client is about to churn. Outline your crisis response.',
    options: [
      { id: 'opt1', text: 'Open a war-room, hourly updates, 3-month service credit.' },
      { id: 'opt2', text: 'Send a generic apology email.' },
      { id: 'opt3', text: 'Offer a standard SLA credit.' }
    ],
    correct: 'opt1',
    feedbackCorrect: '✅ Proactive updates rebuild trust.',
    feedbackIncorrect: '❌ Generic apologies feel dismissive.'
  },
  {
    id: 'challenge_finance',
    role: 'Finance Manager',
    scenario: 'Your cash burn is up 35%. Propose working-capital levers.',
    options: [
      { id: 'opt1', text: 'Negotiate net-60 terms, hiring freeze, pre-paid contracts.' },
      { id: 'opt2', text: 'Lay off 20% and pause marketing.' },
      { id: 'opt3', text: 'Raise prices 50% and defer vendor payments.' }
    ],
    correct: 'opt1',
    feedbackCorrect: '✅ Balanced levers protect runway and growth.',
    feedbackIncorrect: '❌ Drastic cuts stall growth or alienate customers.'
  }
];

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ——— API: start a new simulation ———
app.post('/api/simulations', (req, res) => {
  const sessionId = uuidv4();
  const business = {
    name:  randomPick(companyNames),
    type:  randomPick(industries),
    owner: randomPick(owners)
  };
  sessions[sessionId] = { business, idx: 0, score: 0 };
  res.json({ sessionId, business, total: challenges.length });
});

// ——— API: fetch next challenge ———
app.get('/api/simulations/:sid/challenges/next', (req, res) => {
  const s = sessions[req.params.sid];
  if (!s) return res.status(404).json({ error: 'Session not found' });
  if (s.idx >= challenges.length) {
    return res.json({ done: true, score: s.score });
  }
  const ch = challenges[s.idx];
  const scenario = ch.scenario
    .replace(/{{name}}/g, s.business.name)
    .replace(/{{type}}/g, s.business.type);
  res.json({
    challengeId: ch.id,
    role:        ch.role,
    scenario,
    options:     ch.options
  });
});

// ——— API: submit an answer ———
app.post('/api/simulations/:sid/challenges/:cid/answers', (req, res) => {
  const s = sessions[req.params.sid];
  if (!s) return res.status(404).json({ error: 'Session not found' });
  const ch = challenges[s.idx];
  if (ch.id !== req.params.cid) {
    return res.status(400).json({ error: 'Challenge out of order' });
  }
  const correct = req.body.selectedOption === ch.correct;
  if (correct) s.score++;
  s.idx++;
  res.json({
    evaluation: { feedback: correct ? ch.feedbackCorrect : ch.feedbackIncorrect },
    done:       s.idx >= challenges.length,
    score:      s.score
  });
});

// ——— Fallback: serve your SPA ———
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ——— Launch ———
app.listen(PORT, () => {
  console.log(`🚀 Server listening at http://localhost:${PORT}`);
});
