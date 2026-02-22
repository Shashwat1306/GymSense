"use client";

import { useEffect, useRef, useState } from "react";
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import { detectBicepCurl, resetBicepCurl } from "../../lib/exercises/bicep-curl";
import { Button } from "@/components/ui/button";
import axios from "axios";

export default function PoseTracker() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastTimestampRef = useRef(0);
  const [isActive, setIsActive] = useState(false);
  const [isTracking, setIsTracking] = useState(false);
  const [reps, setReps] = useState(0);
  const [goodReps, setGoodReps] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);

  // Refs so the render loop always sees fresh values (avoids stale closure)
  const isTrackingRef = useRef(false);
  const repsRef = useRef(0);
  const goodRepsRef = useRef(0);
  const prevRepsRef = useRef(0); // tracks last known rep count to detect a new rep

  useEffect(() => {
    if (!isActive) return;

    let running = true;
    let animationId = 0;
    let stream: MediaStream | null = null;
    let landmarker: PoseLandmarker | null = null;
    let loggedDetectionError = false;

    const renderLoop = () => {
      if (!running || !videoRef.current || !canvasRef.current || !landmarker) {
        return;
      }

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");

      if (!ctx || video.readyState < 2 || video.videoWidth === 0) {
        animationId = requestAnimationFrame(renderLoop);
        return;
      }

      const timestampMs = Math.max(performance.now(), lastTimestampRef.current + 1);
      lastTimestampRef.current = timestampMs;

      let results: ReturnType<PoseLandmarker["detectForVideo"]> | undefined;

      try {
        results = landmarker.detectForVideo(video, timestampMs);
      } catch (error) {
        if (!loggedDetectionError) {
          console.warn("Pose detection warning", error);
          loggedDetectionError = true;
        }
        animationId = requestAnimationFrame(renderLoop);
        return;
      }

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      if (results.landmarks && results.landmarks.length > 0) {
        const drawingUtils = new DrawingUtils(ctx);
        for (const poseLandmarks of results.landmarks) {
          drawingUtils.drawConnectors(
            poseLandmarks,
            PoseLandmarker.POSE_CONNECTIONS,
            {
              color: "#00ff88",
              lineWidth: 3,
            },
          );
          drawingUtils.drawLandmarks(poseLandmarks, {
            color: "#ff4757",
            lineWidth: 2,
            radius: 3,
          });
          // BICEP CURL DETECTION HERE
          const result = detectBicepCurl(poseLandmarks);

          if (isTrackingRef.current) {
            // Sync total reps
            repsRef.current = result.reps;
            setReps(result.reps);

            // Only count a good rep once — when the rep count actually increases
            if (result.reps > prevRepsRef.current) {
              prevRepsRef.current = result.reps;
              if (result.feedback === "Good rep!") {
                goodRepsRef.current += 1;
                setGoodReps(goodRepsRef.current);
              }
            }
          }

          ctx.fillStyle = "yellow";
          ctx.font = "28px Arial";
          ctx.fillText(result.feedback, 20, 40);

          ctx.fillStyle = "white";
          ctx.font = "18px Arial";
          ctx.fillText(`Angle: ${result.angle}`, 20, 70);

          ctx.fillStyle = "#00ff88";
          ctx.font = "36px Arial";
          ctx.fillText(`Reps: ${result.reps}`, 20, 120);
        }
      }

      ctx.restore();
      animationId = requestAnimationFrame(renderLoop);
    };

    const setup = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm",
      );
      if (!running) return;

      landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_heavy/float16/1/pose_landmarker_heavy.task",
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.7,
        minPosePresenceConfidence: 0.7,
        minTrackingConfidence: 0.7,
      });

      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });
      if (!running) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      if (!videoRef.current) return;

      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      if (!running) return;
      renderLoop();
    };

    void setup();

    return () => {
      running = false;
      cancelAnimationFrame(animationId);
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext("2d");
        ctx?.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      lastTimestampRef.current = 0;
    };
  }, [isActive]);

  const handleEndWorkout = async () => {
    if (!isTrackingRef.current || !startTime) return;

    // Read from refs for the most up-to-date values
    const finalReps = repsRef.current;
    const finalGoodReps = goodRepsRef.current;
    const duration = Math.floor((Date.now() - startTime) / 1000);
    const calories = finalReps * 0.4;

    isTrackingRef.current = false;
    setIsTracking(false);

    try {
      await axios.post("/api/workouts", {
        exercise: "bicep_curl",
        reps: finalReps,
        goodReps: finalGoodReps,
        badReps: finalReps - finalGoodReps,
        duration,
        calories,
      });
      alert("Workout saved!");
    } catch (err) {
      if (axios.isAxiosError(err)) {
        alert(err.response?.data?.error || "Error saving workout");
      } else {
        alert("Error saving workout");
      }
      console.error(err);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 py-6">
      <div className="relative">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="hidden"
          width={640}
          height={480}
        />
        <canvas
          ref={canvasRef}
          width={640}
          height={480}
          className={`rounded-xl border transition-opacity duration-300 ${isActive ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        />
        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-xl border border-border/50 w-[640px] h-[480px]">
            <p className="text-muted-foreground text-sm mb-4">Camera is off</p>
            <Button onClick={() => setIsActive(true)}>Start Camera</Button>
          </div>
        )}
      </div>
      {isActive && (
        <div className="flex gap-3">
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setIsActive(false)}
          >
            Stop Camera
          </Button>

          {!isTracking ? (
            <Button
              className="bg-green-600"
              onClick={() => {
                resetBicepCurl();
                repsRef.current = 0;
                goodRepsRef.current = 0;
                prevRepsRef.current = 0;
                setReps(0);
                setGoodReps(0);
                setStartTime(Date.now());
                isTrackingRef.current = true;
                setIsTracking(true);
              }}
            >
              Start Workout
            </Button>
          ) : (
            <Button className="bg-blue-600" onClick={handleEndWorkout}>
              End & Save
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
