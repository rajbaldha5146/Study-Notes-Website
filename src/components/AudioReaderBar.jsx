import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  Square,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from "lucide-react";
import { prepareMarkdownForSpeech, chunkTextForSpeech } from "../utils/speechUtils";

export default function AudioReaderBar({ title, content, isOpen, onClose }) {
  const [rate, setRate] = useState(() => {
    const saved = localStorage.getItem("notemaster_reader_speed");
    return saved ? parseFloat(saved) : 1.0;
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(0);
  const [mounted, setMounted] = useState(false);

  const chunksRef = useRef([]);
  const rateRef = useRef(rate);
  const isPlayingRef = useRef(false);
  const bestVoiceRef = useRef(null);

  rateRef.current = rate;
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const chunks = useMemo(() => {
    if (!isOpen) return [];
    const plainText = prepareMarkdownForSpeech(title, content);
    return chunkTextForSpeech(plainText);
  }, [title, content, isOpen]);

  chunksRef.current = chunks;

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const pickBestVoice = () => {
      const allVoices = window.speechSynthesis.getVoices();
      if (!allVoices?.length) return;
      const preferred =
        allVoices.find(
          (v) =>
            (v.name.includes("Natural") ||
              v.name.includes("Google") ||
              v.name.includes("Neural") ||
              v.name.includes("Samantha") ||
              v.name.includes("Jenny")) &&
            v.lang.startsWith("en")
        ) ||
        allVoices.find((v) => v.lang.startsWith("en")) ||
        allVoices[0];
      bestVoiceRef.current = preferred || null;
    };
    pickBestVoice();
    window.speechSynthesis.onvoiceschanged = pickBestVoice;
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speakChunk = useCallback((index) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const currentChunks = chunksRef.current;
    if (index >= currentChunks.length || index < 0) {
      setIsPlaying(false);
      setIsPaused(false);
      setCurrentChunkIndex(0);
      return;
    }
    setCurrentChunkIndex(index);
    const utterance = new SpeechSynthesisUtterance(currentChunks[index]);
    utterance.rate = rateRef.current;
    utterance.pitch = 1.0;
    if (bestVoiceRef.current) utterance.voice = bestVoiceRef.current;
    utterance.onend = () => {
      if (isPlayingRef.current) speakChunk(index + 1);
    };
    utterance.onerror = (e) => {
      if (e.error !== "canceled" && e.error !== "interrupted") {
        console.error("SpeechSynthesis error:", e);
      }
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => {
    if (isOpen && chunks.length > 0) {
      setIsPlaying(true);
      setIsPaused(false);
      setCurrentChunkIndex(0);
      const timer = setTimeout(() => speakChunk(0), 150);
      return () => clearTimeout(timer);
    }
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentChunkIndex(0);
  }, [isOpen, chunks, speakChunk]);

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  const handlePlayPause = () => {
    if (!("speechSynthesis" in window)) return;
    if (isPlaying && !isPaused) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } else if (isPaused) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } else {
      setIsPlaying(true);
      setIsPaused(false);
      speakChunk(currentChunkIndex);
    }
  };

  const handleStop = () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentChunkIndex(0);
  };

  const handleRateSelect = (newRate) => {
    setRate(newRate);
    rateRef.current = newRate;
    try {
      localStorage.setItem("notemaster_reader_speed", newRate.toString());
    } catch {
      // ignore
    }
    if (isPlaying && !isPaused) speakChunk(currentChunkIndex);
  };

  const handleClose = () => {
    handleStop();
    onClose();
  };

  if (!isOpen || !mounted || typeof document === "undefined" || !document.body) {
    return null;
  }

  const progressPercent =
    chunks.length > 0
      ? Math.round(((currentChunkIndex + 1) / chunks.length) * 100)
      : 0;

  return createPortal(
    <div
      className="fixed bottom-5 left-1/2 -translate-x-1/2 w-[94%] max-w-2xl animate-scale-up"
      style={{ zIndex: "var(--z-floating)" }}
    >
      <div
        className="rounded-lg overflow-hidden backdrop-blur-md flex flex-col"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border-default)",
          boxShadow: "var(--shadow-modal)",
        }}
      >
        <div className="w-full h-1" style={{ background: "var(--border-subtle)" }}>
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${progressPercent}%`, background: "var(--accent)" }}
          />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between px-4 py-3 gap-3">
          <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto flex-1">
            <div
              className="w-9 h-9 rounded-md flex items-center justify-center flex-shrink-0"
              style={{
                background: "var(--accent-soft)",
                border: "1px solid var(--accent-muted)",
                color: "var(--accent)",
              }}
            >
              <Volume2 className="w-4 h-4" />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate" style={{ color: "var(--text-primary)" }}>
                {title || "Reading note aloud..."}
              </p>
              <p className="text-[11px] font-mono tabular-nums mt-0.5" style={{ color: "var(--text-muted)" }}>
                {chunks.length > 0
                  ? `Section ${currentChunkIndex + 1} of ${chunks.length} · ${progressPercent}%`
                  : "Preparing speech..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => speakChunk(Math.max(0, currentChunkIndex - 1))}
              disabled={currentChunkIndex <= 0}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              aria-label="Previous section"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handlePlayPause}
              className="p-2.5 rounded-full transition-transform active:scale-95 cursor-pointer"
              style={{
                background: "var(--accent)",
                color: "var(--btn-primary-text)",
              }}
              aria-label={isPlaying && !isPaused ? "Pause reading" : "Resume reading"}
            >
              {isPlaying && !isPaused ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => speakChunk(Math.min(chunks.length - 1, currentChunkIndex + 1))}
              disabled={currentChunkIndex >= chunks.length - 1}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              style={{ color: "var(--text-secondary)" }}
              aria-label="Next section"
            >
              <SkipForward className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleStop}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              aria-label="Stop playback"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <div
              className="flex items-center p-0.5 rounded-md font-mono text-[11px]"
              style={{
                background: "var(--bg-sunken)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {[
                { label: "0.85x", val: 0.85 },
                { label: "1x", val: 1.0 },
                { label: "1.2x", val: 1.2 },
              ].map((s) => (
                <button
                  key={s.val}
                  type="button"
                  onClick={() => handleRateSelect(s.val)}
                  className="px-2 py-1 rounded font-semibold transition-colors cursor-pointer"
                  style={{
                    background: rate === s.val ? "var(--accent)" : "transparent",
                    color: rate === s.val ? "var(--btn-primary-text)" : "var(--text-secondary)",
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded hover:bg-[var(--bg-hover)] cursor-pointer"
              style={{ color: "var(--text-muted)" }}
              aria-label="Close audio reader"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
