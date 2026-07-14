let latestKeystats = {
  totalKeys: 0,
  avgDwell: 0,
  avgFlight: 0,
  wpm: 0,
  errorRate: 0,
  sessionTime: "00:00",
  corrections: 0,
  lastActivitySeconds: 0,
  isPaused: false
};

let latestEmotions = {
  neutral: 0,
  happy: 0,
  sad: 0,
  angry: 0,
  fearful: 0,
  disgusted: 0,
  surprised: 0
};

const emotionBufferSize = 5;
const historyKey = "codepulseSessionHistory";
let angryBuffer = [];
let sadBuffer = [];
let lastScore = 0;
let lastRecommendation = "Open a coding platform or editor tab and begin a short practice session.";
let lastCoachInsight = {
  stage: "Understanding",
  stuckLevel: "On Track",
  stuckClass: "",
  issue: "No stuck pattern detected yet.",
  hint: "Start by explaining the problem in plain English before writing code.",
  debugTip: "When you get stuck, check variable names, loop condition, and return statement first."
};
let stuckMoments = 0;
let wasStuck = false;
let hintIndex = 0;

const guidedHints = [
  "Restate the problem in your own words. What is the input, what is the output, and what condition must be satisfied?",
  "Before writing more code, create one small example and manually solve it step by step.",
  "Look for the missing value or condition. Ask: what information do I need to remember while looping?",
  "If a nested loop feels slow, think about storing previous values in a map, set, or temporary structure.",
  "Do not copy the solution yet. Write pseudocode for only the next 2 lines you need.",
  "Test with the smallest input first. If that works, test one edge case."
];

function averageBuffer(buffer) {
  if (buffer.length === 0) return 0;
  return buffer.reduce((a, b) => a + b, 0) / buffer.length;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function parseErrorRate(stats) {
  return Number.parseFloat(stats.errorRate || 0) || 0;
}

function calculateCodingScore(stats, emotions = latestEmotions) {
  if ((stats.totalKeys || 0) < 10) return 100;

  const errorRate = parseErrorRate(stats);
  const speed = Number(stats.wpm || 0);
  const activeMinutes = sessionTimeToMinutes(stats.sessionTime || "00:00");
  const tenseLevel = Math.max(Number(emotions.angry || 0), Number(emotions.sad || 0));

  const accuracyScore = clamp(100 - errorRate * 3, 0, 100);
  const speedScore = clamp(speed * 3.5, 0, 100);
  const consistencyScore = clamp(100 - Math.abs((stats.avgDwell || 180) - 180) / 3, 0, 100);
  const wellnessScore = clamp(100 - tenseLevel * 100, 0, 100);
  const sessionScore = clamp(activeMinutes * 4, 0, 100);

  return Math.round(
    accuracyScore * 0.35 +
    speedScore * 0.20 +
    consistencyScore * 0.15 +
    wellnessScore * 0.20 +
    sessionScore * 0.10
  );
}

function sessionTimeToMinutes(sessionTime) {
  const [minutes = "0", seconds = "0"] = String(sessionTime).split(":");
  return Number(minutes) + Number(seconds) / 60;
}

function getFocusStatus(score, stats, emotions = latestEmotions) {
  const errorRate = parseErrorRate(stats);
  const tenseLevel = Math.max(Number(emotions.angry || 0), Number(emotions.sad || 0));

  if ((stats.totalKeys || 0) < 10) return "Ready to Code";
  if (errorRate > 18 || tenseLevel > 0.45) return "Needs a short reset";
  if (score >= 80) return "Excellent coding flow";
  if (score >= 60) return "Good focus";
  return "Building momentum";
}

function getRecommendation(stats, score, emotions = latestEmotions) {
  const errorRate = parseErrorRate(stats);
  const speed = Number(stats.wpm || 0);
  const activeMinutes = sessionTimeToMinutes(stats.sessionTime || "00:00");
  const angry = Number(emotions.angry || 0);
  const sad = Number(emotions.sad || 0);

  if ((stats.totalKeys || 0) < 10) {
    return "You are starting with a full wellness score. Begin a 10-minute coding practice session and CodePulse will track changes.";
  }

  if (activeMinutes >= 45 && score < 75) {
    return "You have been coding for a long stretch. Take a 5-minute break, then continue with a fresh debugging mindset.";
  }

  if (errorRate > 18 && angry > 0.3) {
    return "Your correction rate and tense expression are high. Pause, read the error message slowly, and debug one line at a time.";
  }

  if (errorRate > 12) {
    return "Many corrections detected. Try writing pseudocode first, then convert each step into code.";
  }

  if (sad > 0.4) {
    return "Fatigue signals detected. Rest your eyes for two minutes before continuing the coding task.";
  }

  if (speed < 12 && activeMinutes > 2) {
    return "Your coding pace is low. Break the problem into smaller functions and solve the easiest part first.";
  }

  if (score >= 80) {
    return "Great coding rhythm. Keep this flow and save your progress before switching tasks.";
  }

  return "Good start. Continue coding in small focused blocks and review mistakes calmly.";
}

function analyzeCoachState(stats, score, emotions = latestEmotions) {
  const totalKeys = Number(stats.totalKeys || 0);
  const errorRate = parseErrorRate(stats);
  const speed = Number(stats.wpm || 0);
  const activeMinutes = sessionTimeToMinutes(stats.sessionTime || "00:00");
  const idleSeconds = Number(stats.lastActivitySeconds || 0);
  const corrections = Number(stats.corrections || 0);
  const tenseLevel = Math.max(Number(emotions.angry || 0), Number(emotions.sad || 0));

  let stage = "Understanding";
  let stageDetail = "Read the question carefully and identify input, output, and constraints.";

  if (totalKeys >= 10 && totalKeys < 35) {
    stage = "Planning";
    stageDetail = "You have started. Slow down briefly and decide the algorithm before typing more code.";
  }

  if (totalKeys >= 35 && errorRate <= 12 && idleSeconds < 20) {
    stage = "Coding";
    stageDetail = "You are actively building the solution. Keep the logic small and readable.";
  }

  if (totalKeys >= 25 && errorRate > 12) {
    stage = "Debugging";
    stageDetail = "Corrections are increasing. Check syntax, loop condition, and variable names.";
  }

  if (activeMinutes >= 5 && score >= 75 && errorRate < 8) {
    stage = "Testing";
    stageDetail = "Your flow looks stable. Try sample inputs and edge cases before submitting.";
  }

  const longPause = totalKeys >= 15 && idleSeconds >= 30;
  const repeatedCorrections = totalKeys >= 20 && errorRate >= 18;
  const frustrated = totalKeys >= 20 && tenseLevel >= 0.38 && errorRate >= 10;
  const slowProgress = activeMinutes >= 2 && totalKeys >= 10 && speed < 8;
  const stuck = longPause || repeatedCorrections || frustrated || slowProgress;

  let stuckLevel = "On Track";
  let stuckClass = "";
  let issue = "No stuck pattern detected yet.";

  if (slowProgress) {
    stuckLevel = "Needs Guidance";
    stuckClass = "warning";
    issue = "Low activity detected. You may be unsure about the next coding step.";
  }

  if (longPause) {
    stuckLevel = "Possibly Stuck";
    stuckClass = "warning";
    issue = "Long pause detected. Break the problem into input, process, and output.";
  }

  if (repeatedCorrections) {
    stuckLevel = "Debugging Struggle";
    stuckClass = "danger";
    issue = "High correction rate detected. Avoid rewriting everything; debug one small part.";
  }

  if (frustrated) {
    stuckLevel = "Frustration Risk";
    stuckClass = "danger";
    issue = "Wellness and typing signals suggest frustration. Pause for 30 seconds and explain the logic aloud.";
  }

  if (stuck && !wasStuck) stuckMoments += 1;
  wasStuck = stuck;

  return {
    stage,
    stageDetail,
    stuck,
    stuckLevel,
    stuckClass,
    issue,
    hint: chooseHint({ stage, longPause, repeatedCorrections, frustrated, slowProgress }),
    debugTip: chooseDebugTip({ errorRate, corrections, longPause, frustrated, stage }),
    mainIssue: chooseMainIssue({ longPause, repeatedCorrections, frustrated, slowProgress, errorRate })
  };
}

function chooseHint(flags) {
  if (flags.frustrated) {
    return "Do not continue typing immediately. First write one sentence: 'My current approach is...'. Then continue with only the next line.";
  }

  if (flags.repeatedCorrections) {
    return "Stop editing the whole solution. Pick one failing line and check what value each variable has before and after it.";
  }

  if (flags.longPause) {
    return "You seem paused. Identify the next smallest step: read input, loop through data, check condition, or return answer.";
  }

  if (flags.slowProgress) {
    return "Write pseudocode first. Even 3 plain-English steps can unlock the coding part.";
  }

  if (flags.stage === "Testing") {
    return "Try one normal case, one small case, and one edge case before submitting.";
  }

  return guidedHints[hintIndex % guidedHints.length];
}

function chooseDebugTip({ errorRate, corrections, longPause, frustrated, stage }) {
  if (frustrated) return "Frustration tip: take one breath, read the error/output slowly, and change only one thing at a time.";
  if (errorRate > 18) return "Debug tip: check spelling, indentation/brackets, loop boundary, and return value before changing the algorithm.";
  if (corrections > 10) return "Debug tip: many corrections detected. Add a small print/log mentally: what should this variable contain here?";
  if (longPause) return "Stuck tip: if you cannot code the full logic, solve the sample manually and convert each step into code.";
  if (stage === "Testing") return "Testing tip: verify sample case, duplicate values, empty/small input, and target not immediately obvious.";
  return "Debug tip: keep changes small. One bug, one test, one fix.";
}

function chooseMainIssue({ longPause, repeatedCorrections, frustrated, slowProgress, errorRate }) {
  if (frustrated) return "Frustration while debugging";
  if (repeatedCorrections || errorRate > 18) return "Repeated corrections";
  if (longPause) return "Long pause / stuck moment";
  if (slowProgress) return "Slow progress";
  return "Stable coding session";
}

function updateCoachPanel(stats, score) {
  const insight = analyzeCoachState(stats, score);
  lastCoachInsight = insight;

  document.getElementById("stage-value").textContent = insight.stage;
  document.getElementById("stage-detail").textContent = insight.stageDetail;

  const stuckBadge = document.getElementById("stuck-value");
  stuckBadge.textContent = insight.stuckLevel;
  stuckBadge.className = `status-badge ${insight.stuckClass}`;

  document.getElementById("stuck-detail").textContent =
    `${insight.issue} Stuck moments this session: ${stuckMoments}.`;
  document.getElementById("hint-text").textContent = insight.hint;
  document.getElementById("debug-tip").textContent = insight.debugTip;
  document.getElementById("report-summary").textContent =
    `Stage: ${insight.stage}. Main issue: ${insight.mainIssue}. Score: ${score}/100. Corrections: ${stats.corrections || 0}.`;
}

function updateUI(stats) {
  latestKeystats = stats;

  const score = calculateCodingScore(stats);
  const errorRate = parseErrorRate(stats);
  const accuracy = clamp(100 - errorRate, 0, 100).toFixed(1);
  lastScore = score;
  lastRecommendation = getRecommendation(stats, score);

  document.getElementById("total-keys").textContent = stats.totalKeys || 0;
  document.getElementById("avg-dwell").textContent = `${stats.avgDwell || 0} ms`;
  document.getElementById("typing-speed").textContent = `${stats.wpm || 0} WPM`;
  document.getElementById("error-rate").textContent = `${errorRate}%`;
  document.getElementById("accuracy").textContent = `${accuracy}%`;
  document.getElementById("session-time").textContent = stats.sessionTime || "00:00";
  document.getElementById("coding-score").textContent = score;
  document.getElementById("score-ring").style.background =
    `conic-gradient(${scoreColor(score)} ${score * 3.6}deg, #1e293b 0deg)`;
  document.getElementById("focus-status").textContent = getFocusStatus(score, stats);
  document.getElementById("score-summary").textContent =
    (stats.totalKeys || 0) < 10
      ? "Score starts at 100 and decreases only when stress, fatigue, corrections, or poor coding rhythm are detected."
      : `Score combines accuracy, typing flow, session time, and wellness signals. Current accuracy: ${accuracy}%.`;
  document.getElementById("recommendation").textContent = lastRecommendation;
  updateCoachPanel(stats, score);
}

function scoreColor(score) {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#38bdf8";
  if (score >= 40) return "#f59e0b";
  return "#ef4444";
}

function requestInitialStats() {
  chrome.runtime.sendMessage({ type: "GETSTATS" }, (response) => {
    if (response && response.data) updateUI(response.data);
  });
}

function ensureTypingListenerInjected() {
  if (!chrome.scripting) return;

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tabId = tabs[0]?.id;
    const url = tabs[0]?.url || "";

    if (!tabId || url.startsWith("chrome://") || url.startsWith("edge://")) return;

    chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ["content.js"]
    }, () => {
      // If a page blocks extension scripts, keep the dashboard alive without noisy errors.
      chrome.runtime.lastError;
    });
  });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "STATSUPDATE") updateUI(message.data);
});

const MODEL_URL = "https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model";
let modelsLoaded = false;
let isDetecting = false;
let videoStream = null;
let lastNudgeType = null;
let lastNudgeTime = 0;
let lastFaceState = true;
const stressAudio = new Audio("sound.mp3");

function showNotification(type) {
  const messages = {
    stress: {
      title: "CodePulse: debugging stress detected",
      message: "Take a short reset. Read the error slowly and continue step by step."
    },
    fatigue: {
      title: "CodePulse: fatigue detected",
      message: "Rest your eyes and stretch before continuing your coding session."
    }
  };

  if (!messages[type]) return;
  chrome.runtime.sendMessage({
    type: "NUDGE_NOTIFICATION",
    title: messages[type].title,
    message: messages[type].message
  });
}

async function loadFaceApiModels() {
  const status = document.getElementById("status");
  status.textContent = "Loading wellness detection models...";

  try {
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
      faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL)
    ]);
    modelsLoaded = true;
    status.textContent = "Models loaded. Click Start / Retry Camera to allow camera access.";
  } catch (error) {
    status.textContent = `Model loading failed: ${error.name || "Unknown error"}. Check internet connection.`;
  }
}

async function startFaceDetection() {
  if (!modelsLoaded) {
    document.getElementById("status").textContent = "Models are still loading. Please wait a moment.";
    return;
  }

  const video = document.getElementById("video");
  const debug = document.getElementById("camera-debug");

  try {
    if (videoStream) videoStream.getTracks().forEach((track) => track.stop());
    document.getElementById("status").textContent = "Requesting camera permission...";
    debug.textContent = `Origin: ${location.origin}`;

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("getUserMedia is not available in this browser context");
    }

    videoStream = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480 },
      audio: false
    });
    video.srcObject = videoStream;
    debug.textContent = "Camera stream received successfully.";
    video.onloadedmetadata = () => {
      video.play();
      detectFaces();
    };
  } catch (error) {
    document.getElementById("status").textContent = cameraErrorMessage(error);
    debug.textContent = `Error detail: ${error.name || "Error"} - ${error.message || "No message"}`;
  }
}

function cameraErrorMessage(error) {
  const name = error?.name || "UnknownError";

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return "Camera blocked. Allow camera permission for CodePulse/Chrome, then click Start / Retry Camera.";
  }

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return "No camera found. Connect/enable a webcam, then click Start / Retry Camera.";
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return "Camera is busy. Close Zoom/Meet/Camera app, then click Start / Retry Camera.";
  }

  if (name === "SecurityError") {
    return "Camera blocked by browser security settings. Allow camera access in Chrome settings.";
  }

  return `Camera error: ${name}. Check Chrome and Windows camera permissions.`;
}

function openCameraTestPage() {
  chrome.tabs.create({ url: chrome.runtime.getURL("camera-test.html") });
}

async function detectFaces() {
  if (!isDetecting) isDetecting = true;

  const video = document.getElementById("video");
  const canvas = document.getElementById("overlay");
  const statusDiv = document.getElementById("status");

  if (video.readyState === 4) {
    const detection = await faceapi
      .detectSingleFace(video, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
      .withFaceLandmarks()
      .withFaceExpressions();

    if (detection) {
      if (!lastFaceState) {
        chrome.runtime.sendMessage({ type: "FACE_DETECTED" });
        lastFaceState = true;
      }

      const ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const displaySize = { width: video.width, height: video.height };
      const resizedDetection = faceapi.resizeResults(detection, displaySize);
      faceapi.draw.drawFaceLandmarks(canvas, resizedDetection);

      latestEmotions = { ...detection.expressions };
      updateEmotionBars(latestEmotions);
      statusDiv.textContent = "Wellness camera active";

      if (angryBuffer.length >= emotionBufferSize) angryBuffer.shift();
      if (sadBuffer.length >= emotionBufferSize) sadBuffer.shift();
      angryBuffer.push(latestEmotions.angry);
      sadBuffer.push(latestEmotions.sad);

      const avgAngry = averageBuffer(angryBuffer);
      const avgSad = averageBuffer(sadBuffer);
      document.getElementById("tense-value").textContent = `${(avgAngry * 100).toFixed(1)}%`;

      updateUI(latestKeystats);
      fusionDecision(latestKeystats, avgAngry, avgSad);
    } else {
      if (lastFaceState) {
        chrome.runtime.sendMessage({ type: "NO_FACE_DETECTED" });
        lastFaceState = false;
      }

      statusDiv.textContent = "No face detected. Session pauses after inactivity.";
      clearEmotionBars();
      canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
      latestEmotions = { neutral: 0, happy: 0, sad: 0, angry: 0, fearful: 0, disgusted: 0, surprised: 0 };
      angryBuffer = [];
      sadBuffer = [];
      document.getElementById("tense-value").textContent = "0%";
    }
  }

  if (isDetecting) setTimeout(detectFaces, 350);
}

function updateEmotionBars(expressions) {
  ["happy", "sad", "angry", "neutral"].forEach((emotion) => {
    const value = Math.round((expressions[emotion] || 0) * 100);
    document.getElementById(`bar-${emotion}`).style.width = `${value}%`;
    document.getElementById(`pct-${emotion}`).textContent = `${value}%`;
  });
}

function clearEmotionBars() {
  ["happy", "sad", "angry", "neutral"].forEach((emotion) => {
    document.getElementById(`bar-${emotion}`).style.width = "0%";
    document.getElementById(`pct-${emotion}`).textContent = "0%";
  });
}

function showWellnessOverlay() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, {
        type: "SHOW_STRESS_NUDGE",
        score: lastScore,
        recommendation: lastRecommendation
      }, () => {
        // Some pages such as chrome://extensions cannot receive content-script messages.
        chrome.runtime.lastError;
      });
    }
  });
}

function fusionDecision(stats, avgTense, avgSad) {
  const now = Date.now();
  const cooldownDuration = 60 * 1000;
  const errorRate = parseErrorRate(stats);

  if (errorRate < 5 || (avgTense <= 0.3 && avgSad <= 0.4)) {
    stressAudio.pause();
    stressAudio.currentTime = 0;
    lastNudgeType = null;
    lastNudgeTime = 0;
    return;
  }

  if (avgTense > 0.3 && errorRate > 15 && shouldNudge("stress", now, cooldownDuration)) {
    triggerNudge("stress", now);
  } else if (avgSad > 0.4 && errorRate > 15 && shouldNudge("fatigue", now, cooldownDuration)) {
    triggerNudge("fatigue", now);
  }
}

function shouldNudge(type, now, cooldownDuration) {
  return lastNudgeType !== type || now - lastNudgeTime > cooldownDuration;
}

function triggerNudge(type, now) {
  showNotification(type);
  showWellnessOverlay();
  stressAudio.play();
  setTimeout(() => {
    stressAudio.pause();
    stressAudio.currentTime = 0;
  }, 8000);
  lastNudgeType = type;
  lastNudgeTime = now;
}

function saveCurrentSession() {
  if ((latestKeystats.totalKeys || 0) < 5) {
    document.getElementById("recommendation").textContent = "Type a little more before saving a useful session report.";
    return;
  }

  chrome.storage.local.get({ [historyKey]: [] }, (result) => {
    const history = result[historyKey];
    const item = {
      date: new Date().toLocaleString(),
      score: lastScore,
      sessionTime: latestKeystats.sessionTime,
      wpm: latestKeystats.wpm,
      errorRate: parseErrorRate(latestKeystats),
      corrections: latestKeystats.corrections || 0,
      stage: lastCoachInsight.stage,
      stuckMoments,
      mainIssue: lastCoachInsight.mainIssue,
      debugTip: lastCoachInsight.debugTip,
      recommendation: lastRecommendation
    };
    const nextHistory = [item, ...history].slice(0, 5);
    chrome.storage.local.set({ [historyKey]: nextHistory }, () => renderHistory(nextHistory));
  });
}

function renderHistory(history = []) {
  const list = document.getElementById("history-list");

  if (!history.length) {
    list.innerHTML = `<div class="history-item"><div><strong>No saved sessions yet</strong>Save your first coding session to track improvement.</div><span>—</span></div>`;
    return;
  }

  list.innerHTML = history.map((item) => `
    <div class="history-item">
      <div>
        <strong>Score ${item.score}/100 • ${item.sessionTime}</strong>
        ${item.date}<br>
        ${item.wpm} WPM • ${item.errorRate}% corrections
      </div>
      <span>${item.score >= 75 ? "Good" : "Review"}</span>
    </div>
  `).join("");
}

function resetCurrentSession() {
  chrome.runtime.sendMessage({ type: "RESETDATA" }, () => {
    stuckMoments = 0;
    wasStuck = false;
    hintIndex = 0;
    document.getElementById("recommendation").textContent = "Session reset. Start a fresh coding practice block.";
  });
}

function showNextHint() {
  hintIndex += 1;
  document.getElementById("hint-text").textContent = guidedHints[hintIndex % guidedHints.length];
}

function loadHistory() {
  chrome.storage.local.get({ [historyKey]: [] }, (result) => renderHistory(result[historyKey]));
}

function renderHistory(history = []) {
  const list = document.getElementById("history-list");

  if (!history.length) {
    list.innerHTML = `<div class="history-item"><div><strong>No saved sessions yet</strong>Save your first coding session to track improvement.</div><span>-</span></div>`;
    return;
  }

  list.innerHTML = history.map((item) => `
    <div class="history-item">
      <div>
        <strong>Score ${item.score}/100 - ${item.sessionTime}</strong>
        ${item.date}<br>
        ${item.wpm} WPM - ${item.errorRate}% corrections<br>
        Stage: ${item.stage || "Coding"} - Issue: ${item.mainIssue || "Stable coding session"}<br>
        Stuck moments: ${item.stuckMoments || 0}
      </div>
      <span>${item.score >= 75 && (item.stuckMoments || 0) < 2 ? "Good" : "Review"}</span>
    </div>
  `).join("");
}

window.addEventListener("unload", () => {
  isDetecting = false;
  if (videoStream) videoStream.getTracks().forEach((track) => track.stop());
});

document.getElementById("save-session").addEventListener("click", saveCurrentSession);
document.getElementById("reset-session").addEventListener("click", resetCurrentSession);
document.getElementById("retry-camera").addEventListener("click", startFaceDetection);
document.getElementById("open-camera-test").addEventListener("click", openCameraTestPage);
document.getElementById("next-hint").addEventListener("click", showNextHint);

requestInitialStats();
ensureTypingListenerInjected();
loadHistory();
loadFaceApiModels();
