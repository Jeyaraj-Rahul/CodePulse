const video = document.getElementById("video");
const status = document.getElementById("status");

function describeCameraError(error) {
  const name = error?.name || "UnknownError";
  const message = error?.message || "No message";

  if (name === "NotAllowedError" || name === "PermissionDeniedError") {
    return `Blocked by permission.\n${name}: ${message}\n\nFix: allow camera permission in Chrome and Windows settings.`;
  }

  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return `No camera device found.\n${name}: ${message}`;
  }

  if (name === "NotReadableError" || name === "TrackStartError") {
    return `Camera is busy or blocked by another app.\n${name}: ${message}\n\nFix: close Camera/Zoom/Meet/Teams, then retry.`;
  }

  return `${name}: ${message}`;
}

async function startCamera() {
  try {
    status.textContent = `Requesting camera...\nOrigin: ${location.origin}`;

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("navigator.mediaDevices.getUserMedia is not available");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false
    });

    video.srcObject = stream;
    status.textContent = "Success. Chrome allowed the camera for CodePulse.";
  } catch (error) {
    status.textContent = describeCameraError(error);
  }
}

document.getElementById("start").addEventListener("click", startCamera);
