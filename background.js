let keystrokeData = {
  lastKeyDown: null,
  lastKeyUp: null,
  dwellTimes: [],
  flightTimes: [],
  errors: 0,
  totalKeys: 0,
  lastKeyTime: null,
  sessionStart: Date.now(),
};

let sessionPaused = false;
let pausedAt = null;
let totalPausedTime = 0;
let lastActivityTime = Date.now();
let idleTimeout = null;
let faceDetected = true; // Track face presence

const IDLE_THRESHOLD = 10000; // 10 seconds

function checkAndSetIdleTimer() {
  // Clear existing timeout
  if (idleTimeout) clearTimeout(idleTimeout);
  
  // Only set idle timer if no face is detected
  // If face is present, user is actively watching even if not typing
  if (!faceDetected) {
    idleTimeout = setTimeout(() => {
      if (!sessionPaused && !faceDetected) {
        sessionPaused = true;
        pausedAt = Date.now();
        sendStatsUpdateToPanel();
      }
    }, IDLE_THRESHOLD);
  }
}

function resetIdleTimer() {
  lastActivityTime = Date.now();
  
  // Resume if currently paused
  if (sessionPaused && pausedAt) {
    totalPausedTime += Date.now() - pausedAt;
    sessionPaused = false;
    pausedAt = null;
  }
  
  // Check if we should set idle timer
  checkAndSetIdleTimer();
}

function setFaceDetected(detected) {
  faceDetected = detected;
  
  if (detected) {
    // Face is back - resume session if paused
    if (sessionPaused && pausedAt) {
      totalPausedTime += Date.now() - pausedAt;
      sessionPaused = false;
      pausedAt = null;
    }
    // Clear idle timer since face presence = activity
    if (idleTimeout) clearTimeout(idleTimeout);
  } else {
    // No face - start counting inactivity
    checkAndSetIdleTimer();
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === "KEY_EVENT") {
    const currentTime = request.timestamp;
    
    if (request.eventType === "keydown") {
      if (keystrokeData.lastKeyTime) {
        let flightTime = currentTime - keystrokeData.lastKeyTime;
        keystrokeData.flightTimes.push(flightTime);
        if (keystrokeData.flightTimes.length > 100) keystrokeData.flightTimes.shift();
      }
      keystrokeData.totalKeys += 1;
      if (request.isCorrection) keystrokeData.errors += 1;
      keystrokeData.lastKeyDown = currentTime;
    }
    
    if (request.eventType === "keyup") {
      if (keystrokeData.lastKeyDown) {
        let dwellTime = currentTime - keystrokeData.lastKeyDown;
        keystrokeData.dwellTimes.push(dwellTime);
        if (keystrokeData.dwellTimes.length > 100) keystrokeData.dwellTimes.shift();
        keystrokeData.lastKeyTime = currentTime;
      }
      keystrokeData.lastKeyUp = currentTime;
    }
    
    resetIdleTimer();
    sendStatsUpdateToPanel();
    sendResponse({success: true});
    return true;
  }

  if (request.type === "FACE_DETECTED") {
    setFaceDetected(true);
    sendStatsUpdateToPanel();
    sendResponse({ success: true });
    return true;
  }

  if (request.type === "NO_FACE_DETECTED") {
    setFaceDetected(false);
    sendStatsUpdateToPanel();
    sendResponse({ success: true });
    return true;
  }

  if (request.type === "GETSTATS") {
    sendResponse({data: calculateStats()}); 
    return true;
  }

  if (request.type === "RESETDATA") {
    keystrokeData = {
      lastKeyDown: null,
      lastKeyUp: null,
      dwellTimes: [],
      flightTimes: [],
      errors: 0,
      totalKeys: 0,
      lastKeyTime: null,
      sessionStart: Date.now()
    };
    sessionPaused = false;
    totalPausedTime = 0;
    pausedAt = null;
    lastActivityTime = Date.now();
    faceDetected = true;
    if (idleTimeout) clearTimeout(idleTimeout);
    sendStatsUpdateToPanel();
    sendResponse({success: true});
    return true;
  }

  if (request.type === "NUDGE_NOTIFICATION") {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "gcplogo.png",
      title: request.title,
      message: request.message
    });
    sendResponse({ success: true });
    return true;
  }
});

function calculateStats() {
  let effectiveElapsed;
  
  if (sessionPaused && pausedAt) {
    effectiveElapsed = (pausedAt - keystrokeData.sessionStart - totalPausedTime) / 1000;
  } else {
    effectiveElapsed = (Date.now() - keystrokeData.sessionStart - totalPausedTime) / 1000;
  }
  
  const minutes = Math.floor(effectiveElapsed / 60);
  const seconds = Math.floor(effectiveElapsed % 60);

  const avgDwell = keystrokeData.dwellTimes.length > 0 ?
    keystrokeData.dwellTimes.reduce((a, b) => a + b, 0) / keystrokeData.dwellTimes.length : 0;
  
  const avgFlight = keystrokeData.flightTimes.length > 0 ?
    keystrokeData.flightTimes.reduce((a, b) => a + b, 0) / keystrokeData.flightTimes.length : 0;
  
  const wpm = keystrokeData.totalKeys && effectiveElapsed > 0
    ? Math.round((keystrokeData.totalKeys / 5) / (effectiveElapsed / 60)) : 0;
  
  const errorRate = keystrokeData.totalKeys > 0 ?
    ((keystrokeData.errors / keystrokeData.totalKeys) * 100).toFixed(1) : 0;
  
  const sessionTime = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  const lastActivitySeconds = Math.floor((Date.now() - lastActivityTime) / 1000);
  
  return {
    avgDwell: Math.round(avgDwell),
    avgFlight: Math.round(avgFlight),
    wpm,
    errorRate,
    sessionTime,
    totalKeys: keystrokeData.totalKeys,
    corrections: keystrokeData.errors,
    lastActivitySeconds,
    isPaused: sessionPaused
  };
}

function sendStatsUpdateToPanel() {
  chrome.runtime.sendMessage({ type: "STATSUPDATE", data: calculateStats() }, () => {
    // This is normal when the CodePulse dashboard is closed.
    // Reading lastError prevents Chrome from showing a scary extension error.
    chrome.runtime.lastError;
  });
}

setInterval(() => {
  sendStatsUpdateToPanel();
}, 1000);
