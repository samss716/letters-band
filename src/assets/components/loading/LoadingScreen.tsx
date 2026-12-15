import { useEffect } from "react";
import { useProgress } from "@react-three/drei";
import BottlePreview from "./BottlePreview";

interface LoadingScreenProps {
  onComplete: () => void;
}

export default function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const { progress, active } = useProgress();

  useEffect(() => {
    if (progress >= 100 && !active) {
      const timer = window.setTimeout(() => {
        onComplete();
      }, 1000);

      return () => window.clearTimeout(timer);
    }
  }, [progress, active, onComplete]);

  return (
    <main className="loading-screen">
      <BottlePreview />

      <div className="loading-content">
        <p className="loading-eyebrow">A COLLECTION OF THINGS LEFT UNSENT</p>

        <h1>Letters</h1>

        <div className="loading-progress-info">
          <span>COLLECTING MESSAGES...</span>
          <span>{Math.round(progress)}%</span>
        </div>

        <div className="loading-track">
          <div className="loading-fill" style={{ width: `${progress}%` }} />
        </div>

        <p className="loading-caption">
          Something is making its way to shore...
        </p>
      </div>
    </main>
  );
}
