// ===== Mobile Camera + Bodygram Example =====
let stream;
let usingFront = false;
let stage = "front"; // front → side
let captures = [];

const video = document.getElementById("preview");
const switchBtn = document.getElementById("switchCamera");
const captureBtn = document.getElementById("captureBtn");
const startScanBtn = document.getElementById("startScan");
const thumbs = document.getElementById("thumbs");
const guideText = document.getElementById("guideText");

// Check if getUserMedia is available
function getMediaDevices() {
  // Modern API
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    return navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
  }
  // Fallback for older browsers
  else if (navigator.getUserMedia) {
    return (constraints) => {
      return new Promise((resolve, reject) => {
        navigator.getUserMedia(constraints, resolve, reject);
      });
    };
  }
  // Fallback with vendor prefixes
  else if (navigator.webkitGetUserMedia) {
    return (constraints) => {
      return new Promise((resolve, reject) => {
        navigator.webkitGetUserMedia(constraints, resolve, reject);
      });
    };
  }
  else if (navigator.mozGetUserMedia) {
    return (constraints) => {
      return new Promise((resolve, reject) => {
        navigator.mozGetUserMedia(constraints, resolve, reject);
      });
    };
  }
  return null;
}

// Check if HTTPS is required
function checkHTTPSRequirement() {
  const isLocalhost = window.location.hostname === 'localhost' || 
                      window.location.hostname === '127.0.0.1' ||
                      window.location.hostname === '[::1]';
  const isHTTPS = window.location.protocol === 'https:';
  
  if (!isLocalhost && !isHTTPS) {
    return {
      required: true,
      message: 'HTTPS is required for camera access on mobile devices when accessing via IP address.\n\n' +
               'Please use HTTPS or access via localhost on your laptop.'
    };
  }
  return { required: false };
}

// Start camera
async function startCamera() {
  if (stream) stopCamera();

  // Check HTTPS requirement
  const httpsCheck = checkHTTPSRequirement();
  if (httpsCheck.required) {
    alert(httpsCheck.message);
    guideText.innerText = "HTTPS Required";
    return;
  }

  // Get getUserMedia function
  const getUserMedia = getMediaDevices();
  if (!getUserMedia) {
    const errorMsg = 'Camera API not supported in this browser.\n\n' +
                     'Please use a modern browser (Chrome, Firefox, Safari, Edge).';
    alert(errorMsg);
    guideText.innerText = "Camera Not Supported";
    console.error('getUserMedia not available');
    return;
  }

  try {
    stream = await getUserMedia({
      video: {
        facingMode: usingFront ? "user" : "environment",
      },
      audio: false,
    });
    video.srcObject = stream;
    guideText.innerText = "Capture Front Photo";
  } catch (err) {
    console.error("Camera error:", err);
    let errorMsg = "Camera access failed: " + err.message;
    
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      errorMsg = "Camera permission denied.\n\nPlease allow camera access in your browser settings.";
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      errorMsg = "No camera found.\n\nPlease make sure a camera is connected.";
    } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      errorMsg = "Camera is already in use by another application.\n\nPlease close other apps using the camera.";
    } else if (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError') {
      errorMsg = "Camera constraints not supported.\n\nTrying with default settings...";
      // Try with simpler constraints
      try {
        stream = await getUserMedia({ video: true, audio: false });
        video.srcObject = stream;
        guideText.innerText = "Capture Front Photo";
        return;
      } catch (retryErr) {
        errorMsg = "Camera access failed: " + retryErr.message;
      }
    }
    
    alert(errorMsg);
    guideText.innerText = "Camera Error";
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
}

switchBtn.onclick = () => {
  usingFront = !usingFront;
  startCamera();
};

captureBtn.onclick = () => capturePhoto();

function capturePhoto() {
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext("2d");

  // Mirror if front camera
  if (usingFront) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const dataURL = canvas.toDataURL("image/jpeg", 0.9);

  captures.push(dataURL);

  const img = document.createElement("img");
  img.src = dataURL;
  thumbs.appendChild(img);

  if (stage === "front") {
    stage = "side";
    guideText.innerText = "Capture Side Photo";
  } else {
    guideText.innerText = "Front + Side ready";
  }
}

// ===== Bodygram Scanner Integration (Iframe) =====
startScanBtn.onclick = () => {
  // Your manually-created scan token
  const cam = encodeURIComponent(JSON.stringify({ facingMode: "environment" }));

  const SCAN_TOKEN =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlblR5cGUiOiJzY2FuIiwib3JnSWQiOiJvcmdfQnFLMFdhcHljS05sWllPbEpXUVpyIiwib3duZXJUeXBlIjoia2V5Iiwib3duZXJJZCI6ImtleV8ybGVYb2JuQm1CUXFLOWZPQWdMd3F6Iiwic2NvcGUiOiJhcGkucGxhdGZvcm0uYm9keWdyYW0uY29tL3NjYW5zOmNyZWF0ZSIsImN1c3RvbVNjYW5JZCI6IiIsImlhdCI6MTc2NDU4OTQ5MCwiZXhwIjoxNzk2MTI1NDkwLCJqdGkiOiJ0b2tlbl9GVUdNa3ZIczV6c1RteVRYRFVLWDUiLCJpc3MiOiJodHRwczovL2F1dGgucGxhdGZvcm0uYm9keWdyYW0uY29tIn0.Vg5AFfyybG3Iln24whfUcWOwYAvZR80yimfSuuLenhY";
  const ORG_ID = "org_BqK0WapycKNlZYOlJWQZr";

  const url = `https://platform.bodygram.com/en/${ORG_ID}/scan?token=${SCAN_TOKEN}&system=metric&tap=true&camera-constraints=${cam}`;

  const container = document.getElementById("scanContainer");
  container.innerHTML = ""; // clear old scan

  const iframe = document.createElement("iframe");
  iframe.src = url;
  iframe.style.width = "100%";
  iframe.style.height = "100%";

  iframe.setAttribute(
  "allow",
  "camera *; microphone *; accelerometer *; magnetometer *; gyroscope *"
);

  iframe.setAttribute("data-bg-scanflow", "true");

  container.appendChild(iframe);

  // Setup communication
  window.BGPlatformSDK.init({
    shouldSetupIframe: true,
  });
};

// Start the camera on load
startCamera(); 
