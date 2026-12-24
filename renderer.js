const clockEl = document.getElementById('clock');
const statusEl = document.getElementById('statusText');
const orbEl = document.getElementById('orb');
const chatLog = document.getElementById('chatLog');
const cmdForm = document.getElementById('cmdForm');
const cmdInput = document.getElementById('cmdInput');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const apiKeyInput = document.getElementById('apiKeyInput');
const modelSelect = document.getElementById('modelSelect');
const customModelInput = document.getElementById('customModelInput');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');

document.getElementById('minBtn').addEventListener('click', () => window.jarvisAPI.minimize());
document.getElementById('closeBtn').addEventListener('click', () => window.jarvisAPI.close());

// Live clock
function updateClock() {
  const now = new Date();
  clockEl.textContent = now.toLocaleTimeString('en-IN', { hour12: false });
}
updateClock();
setInterval(updateClock, 1000);

// Show/hide custom model input when "custom" is selected
function toggleCustomModelInput() {
  if (modelSelect.value === 'custom') {
    customModelInput.classList.remove('hidden');
  } else {
    customModelInput.classList.add('hidden');
  }
}

modelSelect.addEventListener('change', toggleCustomModelInput);

// Load saved settings
apiKeyInput.value = localStorage.getItem('jarvis_api_key') || '';
const savedModel = localStorage.getItem('jarvis_model') || 'gemini-2.0-flash';
const presetValues = Array.from(modelSelect.options)
  .map((opt) => opt.value)
  .filter((v) => v !== 'custom');

if (presetValues.includes(savedModel)) {
  modelSelect.value = savedModel;
} else {
  modelSelect.value = 'custom';
  customModelInput.value = savedModel;
}
toggleCustomModelInput();

settingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});

saveSettingsBtn.addEventListener('click', () => {
  const chosenModel =
    modelSelect.value === 'custom'
      ? customModelInput.value.trim() || 'gemini-2.0-flash'
      : modelSelect.value;

  localStorage.setItem('jarvis_api_key', apiKeyInput.value.trim());
  localStorage.setItem('jarvis_model', chosenModel);
  settingsPanel.classList.add('hidden');
  addMessage(`Configuration saved locally. Model: ${chosenModel}`, 'system');
});

function addMessage(text, role) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

async function askGemini(prompt) {
  const apiKey = localStorage.getItem('jarvis_api_key');
  const model = localStorage.getItem('jarvis_model') || 'gemini-2.0-flash';

  if (!apiKey) {
    addMessage('Add your Gemini API key in ⚙ Settings first.', 'system');
    settingsPanel.classList.remove('hidden');
    return;
  }

  orbEl.classList.add('thinking');
  statusEl.textContent = 'PROCESSING...';

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: {
            parts: [
              {
                text: 'You are J.A.R.V.I.S., a crisp, intelligent, zero-fluff desktop assistant running on Windows 10. Keep replies concise, practical, and sharp.'
              }
            ]
          },
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      }
    );

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || `HTTP ${res.status}`);
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response received.';
    addMessage(reply, 'ai');
  } catch (err) {
    addMessage(`Error: ${err.message}`, 'system');
  } finally {
    orbEl.classList.remove('thinking');
    statusEl.textContent = 'STANDBY';
  }
}

cmdForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const prompt = cmdInput.value.trim();
  if (!prompt) return;
  cmdInput.value = '';
  addMessage(prompt, 'user');
  askGemini(prompt);
});

document.querySelectorAll('.chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const prompt = chip.getAttribute('data-prompt');
    addMessage(prompt, 'user');
    askGemini(prompt);
  });
});
