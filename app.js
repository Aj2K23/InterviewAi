// =============================================
// app.js — Main Application Controller
// =============================================
import { GeminiService } from './services/gemini.js';
import { ElevenLabsService } from './services/elevenlabs.js';
import { SpeechRecognizer } from './utils/helpers.js';
import { calculateScore, showToast } from './utils/helpers.js';

// ---- Starter Questions per Role ----
const STARTER_QUESTIONS = {
  'Software Engineer': "Let's get started. Tell me about a challenging technical problem you solved recently and how you approached it.",
  'Product Manager': "Welcome! Walk me through a product you've worked on — how did you define its success metrics?",
  'Marketing': "Great to meet you. Describe a successful marketing campaign you led and the key results it delivered.",
  'HR': "Thanks for joining. How have you handled a difficult employee situation or conflict in the past?",
  'Data Scientist': "Let's begin. Tell me about a machine learning or data project you built and its business impact."
};

const ROLES = [
  { id: 'Software Engineer', emoji: '💻', name: 'Software Engineer' },
  { id: 'Product Manager',   emoji: '📦', name: 'Product Manager' },
  { id: 'Marketing',         emoji: '📣', name: 'Marketing' },
  { id: 'HR',                emoji: '🤝', name: 'HR' },
  { id: 'Data Scientist',    emoji: '📊', name: 'Data Scientist' }
];

// ---- App State ----
const state = {
  screen: 'setup',
  role: 'Software Engineer',
  difficulty: 'Medium',
  geminiKey: '',
  elevenLabsKey: '',
  history: [],       // { role: 'user'|'interviewer', content: string }
  questionCount: 0,
  isProcessing: false,
  isRecording: false,
  isPlaying: false,
  currentTranscript: ''
};

let gemini, tts, recognizer;

// =============================================
// SCREEN MANAGEMENT
// =============================================
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(`${name}-screen`);
  if (el) { el.classList.add('active'); state.screen = name; }
}

// =============================================
// SETUP SCREEN
// =============================================
function initSetup() {
  const container = document.getElementById('setup-screen');

  // Load saved keys
  state.geminiKey = sessionStorage.getItem('gemini_key') || '';
  state.elevenLabsKey = sessionStorage.getItem('el_key') || '';

  // Role cards
  const roleGrid = document.getElementById('role-grid');
  ROLES.forEach(r => {
    const card = document.createElement('div');
    card.className = 'role-card' + (r.id === state.role ? ' selected' : '');
    card.dataset.role = r.id;
    card.innerHTML = `<span class="role-emoji">${r.emoji}</span><span class="role-name">${r.name}</span>`;
    card.onclick = () => {
      document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
      card.classList.add('selected');
      state.role = r.id;
    };
    roleGrid.appendChild(card);
  });

  // Difficulty
  document.querySelectorAll('.diff-btn').forEach(btn => {
    if (btn.dataset.diff === state.difficulty) btn.classList.add('selected', btn.dataset.diff.toLowerCase());
    btn.onclick = () => {
      document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('selected', 'easy', 'medium', 'hard'));
      btn.classList.add('selected', btn.dataset.diff.toLowerCase());
      state.difficulty = btn.dataset.diff;
    };
  });

  // API Key inputs
  const geminiInput = document.getElementById('gemini-key');
  const elInput = document.getElementById('el-key');
  geminiInput.value = state.geminiKey;
  elInput.value = state.elevenLabsKey;
  geminiInput.oninput = () => { state.geminiKey = geminiInput.value.trim(); sessionStorage.setItem('gemini_key', state.geminiKey); };
  elInput.oninput = () => { state.elevenLabsKey = elInput.value.trim(); sessionStorage.setItem('el_key', state.elevenLabsKey); };

  // Eye toggles
  document.querySelectorAll('.toggle-eye').forEach(btn => {
    btn.onclick = () => {
      const input = document.getElementById(btn.dataset.target);
      input.type = input.type === 'password' ? 'text' : 'password';
      btn.innerHTML = input.type === 'password'
        ? `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`
        : `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;
    };
  });

  // Start button
  document.getElementById('btn-start').onclick = startInterview;
}

// =============================================
// INTERVIEW SCREEN
// =============================================
function initInterview() {
  // Init services
  gemini = new GeminiService(state.geminiKey);
  tts = new ElevenLabsService(state.elevenLabsKey);
  recognizer = new SpeechRecognizer();

  // Update header badges
  document.getElementById('badge-role').textContent = state.role;
  const diffBadge = document.getElementById('badge-diff');
  diffBadge.textContent = state.difficulty;
  diffBadge.className = `badge badge-diff-${state.difficulty.toLowerCase()}`;

  // Clear chat
  document.getElementById('chat-area').innerHTML = '';
  state.history = [];
  state.questionCount = 0;
  updateQuestionCounter();

  // Speech recognizer hooks
  if (recognizer.supported) {
    recognizer.onResult = ({ final, isFinal }) => {
      const input = document.getElementById('user-input');
      input.value = final;
      state.currentTranscript = final;
    };
    recognizer.onEnd = () => {
      state.isRecording = false;
      updateMicBtn();
      if (state.currentTranscript) {
        // Auto submit after voice
        submitAnswer();
      }
    };
    recognizer.onError = (err) => {
      state.isRecording = false;
      updateMicBtn();
      if (err === 'not_supported') showToast('Speech recognition not supported in this browser', 'warning');
      else if (err === 'network') showToast('Mic error — check permissions', 'error');
    };
  }

  // Mic button
  document.getElementById('btn-mic').onclick = toggleMic;
  // Send button
  document.getElementById('btn-send').onclick = submitAnswer;
  // End button
  document.getElementById('btn-end').onclick = endInterview;

  // Enter key to send
  document.getElementById('user-input').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitAnswer(); }
  });

  // Ask first question (predefined, no API call)
  setTimeout(() => {
    const q = STARTER_QUESTIONS[state.role] || STARTER_QUESTIONS['Software Engineer'];
    addInterviewerMessage({ feedback: '', question: q });
    speakText(q);
  }, 400);
}

// ---- Toggle Mic ----
function toggleMic() {
  if (!recognizer) return;
  if (state.isRecording) {
    recognizer.stop();
    state.isRecording = false;
  } else {
    tts.stopCurrent(); // Stop audio playback before recording
    document.getElementById('user-input').value = '';
    state.currentTranscript = '';
    const started = recognizer.start();
    if (started) { state.isRecording = true; showToast('Listening...', 'info', 1500); }
    else showToast('Could not start microphone', 'error');
  }
  updateMicBtn();
}

function updateMicBtn() {
  const btn = document.getElementById('btn-mic');
  if (!btn) return;
  btn.classList.toggle('active', state.isRecording);
  btn.title = state.isRecording ? 'Stop recording' : 'Start recording';
}

// ---- Submit Answer ----
async function submitAnswer() {
  if (state.isProcessing) return;
  const input = document.getElementById('user-input');
  const answer = (input.value || state.currentTranscript || '').trim();
  if (!answer) { showToast('Please say or type your answer first', 'warning'); return; }

  // Stop mic if still recording
  if (state.isRecording) { recognizer.stop(); state.isRecording = false; updateMicBtn(); }

  input.value = '';
  state.currentTranscript = '';
  setProcessing(true);

  // Show user message
  addUserMessage(answer);
  state.history.push({ role: 'user', content: answer });

  // Show typing indicator
  const typingId = showTyping();

  try {
    if (!state.geminiKey) throw new Error('NO_KEY');
    const result = await gemini.getResponse(state.role, state.difficulty, state.history, answer);
    removeTyping(typingId);
    state.questionCount++;
    updateQuestionCounter();

    // Add interviewer message
    addInterviewerMessage(result);
    state.history.push({ role: 'interviewer', content: `Feedback: ${result.feedback}\nFollow-up Question: ${result.question}` });

    // Speak: combine feedback + question (one TTS call)
    const toSpeak = [result.feedback, result.question].filter(Boolean).join('. ');
    speakText(toSpeak);
  } catch (err) {
    removeTyping(typingId);
    if (err.message === 'NO_KEY') {
      showToast('Please enter your Gemini API key in setup', 'error');
      addInterviewerMessage({ feedback: '', question: "Hmm, I need my notes. Could you add a Gemini API key and restart?" });
    } else if (err.message === 'QUOTA_EXCEEDED') {
      showToast('Gemini quota exceeded. Try again later.', 'error');
      addInterviewerMessage({ feedback: 'API limit reached.', question: "Let's pause here. Great effort so far!" });
    } else {
      showToast(`AI error: ${err.message}`, 'error');
      addInterviewerMessage({ feedback: '', question: "I had trouble processing that. Could you elaborate further?" });
    }
  }

  setProcessing(false);
}

// ---- End Interview ----
function endInterview() {
  tts.stopCurrent();
  recognizer?.stop();
  showResults();
}

// =============================================
// RESULTS SCREEN
// =============================================
function showResults() {
  showScreen('results');
  const score = calculateScore(state.history);

  // Animate score ring
  document.getElementById('score-number').textContent = score.overall;
  const fill = document.getElementById('score-fill');
  const circumference = 340;
  setTimeout(() => {
    fill.style.strokeDashoffset = circumference - (circumference * score.overall / 100);
  }, 200);

  // Breakdown
  document.getElementById('score-clarity').textContent = score.clarity;
  document.getElementById('score-depth').textContent = score.depth;
  document.getElementById('score-relevance').textContent = score.relevance;

  // Q&A list
  const qaList = document.getElementById('qa-list');
  qaList.innerHTML = '';
  const pairs = [];
  let lastQ = '';
  state.history.forEach(msg => {
    if (msg.role === 'interviewer') {
      const qMatch = msg.content.match(/Follow-up Question:\s*(.+)/si);
      lastQ = qMatch ? qMatch[1].trim() : msg.content;
    } else if (msg.role === 'user' && lastQ) {
      pairs.push({ q: lastQ, a: msg.content });
      lastQ = '';
    }
  });
  // Add first question
  const firstQ = STARTER_QUESTIONS[state.role] || '';
  if (firstQ && state.history.find(m => m.role === 'user')) {
    pairs.unshift({ q: firstQ, a: state.history.find(m => m.role === 'user')?.content || '' });
  }

  pairs.slice(0, 5).forEach(p => {
    const div = document.createElement('div');
    div.className = 'qa-item';
    div.innerHTML = `<div class="qa-q">❓ ${p.q}</div><div class="qa-a">💬 ${p.a.slice(0, 200)}${p.a.length > 200 ? '...' : ''}</div>`;
    qaList.appendChild(div);
  });

  if (!pairs.length) qaList.innerHTML = '<div style="color:var(--text-muted);font-size:0.85rem;text-align:center;padding:1rem">No answers recorded yet</div>';

  // Buttons
  document.getElementById('btn-try-again').onclick = () => { showScreen('interview'); initInterview(); };
  document.getElementById('btn-change-role').onclick = () => showScreen('setup');
}

// =============================================
// CHAT UI HELPERS
// =============================================
function addInterviewerMessage({ feedback, question }) {
  const area = document.getElementById('chat-area');
  const div = document.createElement('div');
  div.className = 'msg interviewer';
  div.innerHTML = `
    <div class="msg-avatar">🤖</div>
    <div class="msg-bubble">
      ${feedback ? `<div class="feedback-text">${escapeHtml(feedback)}</div>` : ''}
      <div class="question-text">${escapeHtml(question)}</div>
      <div class="audio-wave hidden" id="wave-${Date.now()}">
        <div class="audio-bar"></div><div class="audio-bar"></div>
        <div class="audio-bar"></div><div class="audio-bar"></div>
        <div class="audio-bar"></div>
      </div>
    </div>`;
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
  return div;
}

function addUserMessage(text) {
  const area = document.getElementById('chat-area');
  const div = document.createElement('div');
  div.className = 'msg user';
  div.innerHTML = `<div class="msg-avatar">👤</div><div class="msg-bubble">${escapeHtml(text)}</div>`;
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
}

function showTyping() {
  const area = document.getElementById('chat-area');
  const id = `typing-${Date.now()}`;
  const div = document.createElement('div');
  div.className = 'msg interviewer'; div.id = id;
  div.innerHTML = `<div class="msg-avatar">🤖</div><div class="msg-bubble"><div class="typing-indicator"><div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div></div></div>`;
  area.appendChild(div);
  area.scrollTop = area.scrollHeight;
  return id;
}

function removeTyping(id) {
  document.getElementById(id)?.remove();
}

function speakText(text) {
  // Show audio wave on last interviewer message
  const waves = document.querySelectorAll('.audio-wave');
  waves.forEach(w => { w.classList.add('hidden'); });
  const lastWave = waves[waves.length - 1];
  if (lastWave) lastWave.classList.remove('hidden');

  tts.speak(text,
    () => { state.isPlaying = true; },
    () => { state.isPlaying = false; if (lastWave) lastWave.classList.add('hidden'); }
  );
}

function setProcessing(val) {
  state.isProcessing = val;
  const sendBtn = document.getElementById('btn-send');
  const micBtn = document.getElementById('btn-mic');
  if (sendBtn) sendBtn.disabled = val;
  if (micBtn) micBtn.disabled = val;
}

function updateQuestionCounter() {
  const el = document.getElementById('question-counter');
  if (el) el.textContent = `Question ${state.questionCount + 1}`;
}

function escapeHtml(text) {
  return (text || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// =============================================
// ENTRY POINT
// =============================================
function startInterview() {
  if (!state.geminiKey) {
    showToast('Please enter your Gemini API key to continue', 'error');
    document.getElementById('gemini-key').focus();
    return;
  }
  showScreen('interview');
  initInterview();
}

// Init on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  initSetup();
  showScreen('setup');
});
