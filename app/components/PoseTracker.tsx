"use client";

import { useEffect, useRef } from "react";
import {
  DrawingUtils,
  FilesetResolver,
  PoseLandmarker,
} from "@mediapipe/tasks-vision";
import { detectBicepCurl } from "../../lib/exercises/bicep-curl";

export default function PoseTracker() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lastTimestampRef = useRef(0);

  useEffect(() => {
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

      const timestampMs = video.currentTime * 1000;
      if (timestampMs <= lastTimestampRef.current) {
        animationId = requestAnimationFrame(renderLoop);
        return;
      }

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

      landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
      });

      if (!videoRef.current) return;

      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      renderLoop();
    };

    void setup();

    return () => {
      running = false;
      cancelAnimationFrame(animationId);
      landmarker?.close();
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="flex flex-col items-center">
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
          className="rounded-xl border"
        />
      </div>
      <p className="mt-4">Pose tracking active</p>
    </div>
  );
}
