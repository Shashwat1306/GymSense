import { calculateAngle } from "./calculateangle";

let stage: "up" | "down" | null = null;
let counter = 0;


interface NormalizedLandmark {
  x: number;   // 0–1 normalized by image width
  y: number;   // 0–1 normalized by image height
  z: number;   // depth
  visibility?: number;
}


export function detectBicepCurl(landmarks: NormalizedLandmark[]) {
  // right arm
  const rShoulder = landmarks[12];
  const rElbow = landmarks[14];
  const rWrist = landmarks[16];
  const rightAngle = calculateAngle(rShoulder, rElbow, rWrist);

  // left arm
  const lShoulder = landmarks[11];
  const lElbow = landmarks[13];
  const lWrist = landmarks[15];
  const leftAngle = calculateAngle(lShoulder, lElbow, lWrist);

  // choose active arm (whichever is more bent)
  const activeAngle = Math.min(rightAngle, leftAngle);

  let feedback = "Lower slowly";

  // arm fully down
  if (activeAngle > 165) {
    stage = "down";
  }

  // full curl completed
  if (activeAngle < 55 && stage === "down") {
    stage = "up";
    counter++;
    feedback = "Good rep!";
  } else if (activeAngle < 70) {
    feedback = "Squeeze";
  } else if (activeAngle < 120) {
    feedback = "Keep curling";
  }

  return {
    angle: Math.round(activeAngle),
    feedback,
    reps: counter,
  };
}
