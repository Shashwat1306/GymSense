import { calculateAngle } from "./calculateangle";

let stage: "up" | "down" | null = null;
let counter = 0;
let lastRepTime = 0;
let minAngleSeen = 180;
let maxAngleSeen = 0;

export function resetBicepCurl() {
  stage = null;
  counter = 0;
  lastRepTime = 0;
  minAngleSeen = 180;
  maxAngleSeen = 0;
}


interface NormalizedLandmark {
  x: number;   // 0–1 normalized by image width
  y: number;   // 0–1 normalized by image height
  z: number;   // depth
  visibility?: number;
}

export function detectBicepCurl(landmarks: NormalizedLandmark[]) {
  const rShoulder = landmarks[12];
  const rElbow = landmarks[14];
  const rWrist = landmarks[16];

  const lShoulder = landmarks[11];
  const lElbow = landmarks[13];
  const lWrist = landmarks[15];

  const rightAngle = calculateAngle(rShoulder, rElbow, rWrist);
  const leftAngle = calculateAngle(lShoulder, lElbow, lWrist);

  const activeAngle = Math.min(rightAngle, leftAngle);

  const now = Date.now();
  let feedback = "Lower slowly";

  // Track movement range
  minAngleSeen = Math.min(minAngleSeen, activeAngle);
  maxAngleSeen = Math.max(maxAngleSeen, activeAngle);

  const movementRange = maxAngleSeen - minAngleSeen;

  // Require minimum movement (prevents random jitter)
  const MIN_MOVEMENT = 40;

  // Require cooldown
  const COOLDOWN = 700;

  if (movementRange > MIN_MOVEMENT) {
    if (activeAngle > 165) {
      stage = "down";
    }

    if (
      activeAngle < 55 &&
      stage === "down" &&
      now - lastRepTime > COOLDOWN
    ) {
      stage = "up";
      counter++;
      lastRepTime = now;

      // Reset movement tracking
      minAngleSeen = 180;
      maxAngleSeen = 0;

      feedback = "Good rep!";
    } else if (activeAngle < 70) {
      feedback = "Squeeze";
    } else if (activeAngle < 120) {
      feedback = "Keep curling";
    }
  }

  return {
    angle: Math.round(activeAngle),
    feedback,
    reps: counter,
  };
}