if (!window.__codePulseContentLoaded) {
  window.__codePulseContentLoaded = true;

function getRandomMotivation() {
  const messages = [
    "Read the error message slowly. Most bugs become smaller when you name exactly what failed.",
    "Take a two-minute eye break, then return and debug one line at a time.",
    "Write the logic in plain English first. Then convert each step into code.",
    "If you feel stuck, test the smallest part of the program before changing everything.",
    "Save your work, breathe, and continue with one focused coding goal.",
    "A good programmer is not someone who never makes mistakes. A good programmer learns from each correction.",
    "Break the problem into input, process, and output. Solve one part first."
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

function showStressDialog(score, recommendation) {
  if (document.getElementById('stress-nudge-overlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'stress-nudge-overlay';
  overlay.style = `
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(2, 6, 23, 0.82);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 9999999;
    padding: 20px;
  `;

  const dialog = document.createElement('div');
  dialog.style = `
    background: #0f172a;
    border: 2px solid #38bdf8;
    border-radius: 20px;
    max-width: 600px;
    width: 90%;
    padding: 40px 50px;
    text-align: center;
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    color: #e0f2fe;
    box-shadow: 0 24px 80px rgba(0,0,0,0.45);
  `;

  const title = document.createElement('h2');
  title.textContent = "CodePulse Wellness Check";
  title.style = `
    font-size: 36px;
    margin-bottom: 25px;
    font-weight: 700;
  `;

  const quote = document.createElement('p');
  quote.textContent = recommendation || getRandomMotivation();
  quote.style = `
    font-size: 26px;
    font-weight: 600;
    margin-bottom: 35px;
    line-height: 1.6;
  `;

  const bigLine = document.createElement('div');
  bigLine.textContent = score ? `Current Coding Wellness Score: ${score}/100` : "Reset. Refocus. Continue.";
  bigLine.style = `
    font-size: 32px;
    font-weight: bold;
    color: #444;
    margin: 30px 0;
  `;

  const closeBtn = document.createElement('button');
  closeBtn.textContent = "Got it!";
  closeBtn.style = `
    background-color: transparent;
    color: #38bdf8;
    border: 2px solid #38bdf8;
    padding: 14px 30px;
    border-radius: 10px;
    font-size: 18px;
    cursor: pointer;
    transition: all 0.3s ease;
  `;
  closeBtn.onmouseenter = () => {
    closeBtn.style.backgroundColor = "#38bdf8";
    closeBtn.style.color = "#020617";
  };
  closeBtn.onmouseleave = () => {
    closeBtn.style.backgroundColor = "transparent";
    closeBtn.style.color = "#38bdf8";
  };

  closeBtn.onclick = () => overlay.remove();

  dialog.appendChild(title);
  dialog.appendChild(quote);
  dialog.appendChild(bigLine);
  dialog.appendChild(closeBtn);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);
}


chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'SHOW_STRESS_NUDGE') {
    showStressDialog(msg.score, msg.recommendation);
  }

  if (msg.type === 'HIDE_STRESS_NUDGE') {
    document.getElementById('stress-nudge-overlay')?.remove();
  }
});

function sendKeyEvent(eventType, isCorrection = false) {
  try {
    if (!chrome?.runtime?.id) return;

    chrome.runtime.sendMessage({
      type: "KEY_EVENT",
      eventType,
      isCorrection,
      timestamp: Date.now()
    }, () => {
      try {
        chrome.runtime.lastError;
      } catch (error) {
        stopCodePulseListeners();
      }
    });
  } catch (error) {
    stopCodePulseListeners();
  }
}

const handledEvents = new WeakSet();
let lastKeyboardEventAt = 0;

function handleKeyDown(e) {
  try {
    if (handledEvents.has(e)) return;
    handledEvents.add(e);
    lastKeyboardEventAt = Date.now();
    sendKeyEvent("keydown", e.key === "Backspace" || e.key === "Delete");
  } catch (error) {
    stopCodePulseListeners();
  }
}

function handleKeyUp(e) {
  try {
    if (handledEvents.has(e)) return;
    handledEvents.add(e);
    lastKeyboardEventAt = Date.now();
    sendKeyEvent("keyup", false);
  } catch (error) {
    stopCodePulseListeners();
  }
}

function handleInput(e) {
  try {
    if (handledEvents.has(e)) return;
    handledEvents.add(e);
    if (Date.now() - lastKeyboardEventAt < 120) return;
    // Some coding editors swallow keyboard events, but still emit input events.
    // Use this as a fallback so CodePulse can detect activity in Monaco/CodeMirror editors.
    const inputType = e.inputType || "";
    const isCorrection = inputType.includes("delete");
    sendKeyEvent("keydown", isCorrection);
    setTimeout(() => sendKeyEvent("keyup", false), 25);
  } catch (error) {
    stopCodePulseListeners();
  }
}

function stopCodePulseListeners() {
  window.removeEventListener("keydown", handleKeyDown, true);
  window.removeEventListener("keyup", handleKeyUp, true);
  document.removeEventListener("keydown", handleKeyDown, true);
  document.removeEventListener("keyup", handleKeyUp, true);
  document.removeEventListener("beforeinput", handleInput, true);
  document.removeEventListener("input", handleInput, true);
}

window.addEventListener("keydown", handleKeyDown, true);
window.addEventListener("keyup", handleKeyUp, true);
document.addEventListener("keydown", handleKeyDown, true);
document.addEventListener("keyup", handleKeyUp, true);
document.addEventListener("beforeinput", handleInput, true);
document.addEventListener("input", handleInput, true);

}

