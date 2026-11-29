import { useState, useCallback, useRef, useEffect } from 'react';

interface UseAnimationOptions {
  totalSteps: number;
  interval?: number; // ms
}

export function useAnimation({ totalSteps, interval = 1500 }: UseAnimationOptions) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const play = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(true);
    timerRef.current = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= totalSteps - 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, interval);
  }, [totalSteps, interval]);

  const pause = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(false);
  }, []);

  // 步数变化（切换示例）时重置并清理定时器
  const prevTotal = useRef(totalSteps);
  useEffect(() => {
    if (prevTotal.current !== totalSteps) {
      prevTotal.current = totalSteps;
      if (timerRef.current) clearInterval(timerRef.current);
      setIsPlaying(false);
      setCurrentStep(0);
    }
  }, [totalSteps]);

  // 组件卸载时清理
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const reset = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    setIsPlaying(false);
    setCurrentStep(0);
  }, []);

  const stepForward = useCallback(() => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep((prev) => prev + 1);
    }
  }, [currentStep, totalSteps]);

  const stepBackward = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  const goToStep = useCallback((step: number) => {
    if (step >= 0 && step < totalSteps) {
      setCurrentStep(step);
    }
  }, [totalSteps]);

  return {
    currentStep,
    isPlaying,
    play,
    pause,
    reset,
    stepForward,
    stepBackward,
    goToStep,
  };
}
