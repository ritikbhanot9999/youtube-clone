import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Captions,
  Settings,
  PictureInPicture2,
  RectangleHorizontal,
  SkipBack,
  SkipForward,
  Sparkles,
  X,
  Expand,
} from 'lucide-react';
import type { Channel, VideoItem } from '../types';
import { formatDuration } from '../utils/format';

interface VideoPlayerProps {
  video: VideoItem;
  channel: Channel;
  initialTime?: number;
  isTheater: boolean;
  isMiniplayer: boolean;
  autoplayNext: boolean;
  hasNextVideo: boolean;
  nextVideoTitle?: string;
  onToggleTheater: () => void;
  onToggleMiniplayer: () => void;
  onCloseMiniplayer?: () => void;
  onToggleAutoplay: () => void;
  onNextVideo: () => void;
  onPrevVideo: () => void;
  onProgressUpdate: (seconds: number) => void;
  seekRequest?: { time: number; seq: number } | null;
}

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
const QUALITIES = ['2160p 4K', '1440p QHD', '1080p HD', '720p', '480p'];

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  video,
  channel,
  initialTime = 0,
  isTheater,
  isMiniplayer,
  autoplayNext,
  hasNextVideo,
  nextVideoTitle,
  onToggleTheater,
  onToggleMiniplayer,
  onCloseMiniplayer,
  onToggleAutoplay,
  onNextVideo,
  onPrevVideo,
  onProgressUpdate,
  seekRequest,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const realVideoRef = useRef<HTMLVideoElement>(null);
  const thumbImageRef = useRef<HTMLImageElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [duration, setDuration] = useState(video.duration);
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(true); // start muted so browser autoplay works seamlessly; unmute on click
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [quality, setQuality] = useState('1080p HD');
  const [captionsOn, setCaptionsOn] = useState(true);
  const [ambientOn, setAmbientOn] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'main' | 'speed' | 'quality'>('main');
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [hoverX, setHoverX] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [autoplayCountdown, setAutoplayCountdown] = useState<number | null>(null);
  const [hudNotice, setHudNotice] = useState<string | null>(null);

  const controlsTimerRef = useRef<number | null>(null);
  const hudTimerRef = useRef<number | null>(null);
  const lastSavedProgressRef = useRef(0);

  const flashHud = useCallback((msg: string) => {
    setHudNotice(msg);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudNotice(null), 900);
  }, []);

  // Reset state when switching videos
  useEffect(() => {
    setCurrentTime(initialTime);
    setDuration(video.duration);
    setIsPlaying(true);
    setAutoplayCountdown(null);
    lastSavedProgressRef.current = initialTime;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = video.thumbnail;
    thumbImageRef.current = img;
  }, [video.id, video.duration, video.thumbnail, initialTime]);

  // External seek requests (e.g. clicking chapter timestamp in description)
  useEffect(() => {
    if (!seekRequest) return;
    const clamped = Math.max(0, Math.min(duration, seekRequest.time));
    setCurrentTime(clamped);
    if (realVideoRef.current) {
      realVideoRef.current.currentTime = clamped;
    }
    setIsPlaying(true);
    flashHud(`Jumped to ${formatDuration(clamped)}`);
  }, [seekRequest, duration, flashHud]);

  // Web Audio ambient synth engine for catalog videos without mp4 stream
  useEffect(() => {
    if (video.videoUrl || !isPlaying || isMuted) {
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.08);
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.09;
      masterGain.connect(ctx.destination);
      gainNodeRef.current = masterGain;

      const baseFreqs =
        video.audioMood === 'synth'
          ? [110, 164.81, 220, 277.18]
          : video.audioMood === 'gaming'
          ? [130.81, 196, 261.63, 329.63]
          : video.audioMood === 'vlog'
          ? [146.83, 220, 293.66, 369.99]
          : [123.47, 185, 246.94, 311.13];

      const oscs = baseFreqs.map((freq, idx) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 520 + idx * 140;
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.value = freq * (playbackSpeed > 1.2 ? 1.04 : 1);
        osc.connect(filter);
        filter.connect(masterGain);
        osc.start();
        return osc;
      });

      return () => {
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // ignore cleanup errors
          }
        });
        try {
          masterGain.disconnect();
        } catch {
          // ignore
        }
      };
    } catch {
      return undefined;
    }
  }, [video.videoUrl, video.audioMood, isPlaying, isMuted, volume, playbackSpeed]);

  // Sync real HTMLVideoElement if user uploaded a video file
  useEffect(() => {
    const el = realVideoRef.current;
    if (!el || !video.videoUrl) return;
    el.volume = isMuted ? 0 : volume;
    el.playbackRate = playbackSpeed;
    if (isPlaying) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [video.videoUrl, isPlaying, isMuted, volume, playbackSpeed]);

  // Procedural 60fps canvas renderer & timeline ticker
  useEffect(() => {
    if (video.videoUrl) return;
    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;

      let activeTime = currentTime;
      if (isPlaying && autoplayCountdown === null) {
        activeTime = currentTime + dt * playbackSpeed;
        if (activeTime >= duration) {
          activeTime = duration;
          setCurrentTime(duration);
          setIsPlaying(false);
          if (autoplayNext && hasNextVideo) {
            setAutoplayCountdown(5);
          }
        } else {
          setCurrentTime(activeTime);
        }
      }

      if (Math.abs(activeTime - lastSavedProgressRef.current) >= 4) {
        lastSavedProgressRef.current = activeTime;
        onProgressUpdate(Math.floor(activeTime));
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Base dark backdrop
          ctx.fillStyle = '#090b10';
          ctx.fillRect(0, 0, w, h);

          // Draw Ken Burns motion thumbnail
          const img = thumbImageRef.current;
          if (img && img.complete && img.naturalWidth > 0) {
            const progress = duration > 0 ? activeTime / duration : 0;
            const zoom = 1.04 + Math.sin(progress * Math.PI * 2) * 0.04;
            const panX = Math.sin(activeTime * 0.25) * 18;
            const panY = Math.cos(activeTime * 0.2) * 10;

            const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
            const drawW = img.naturalWidth * scale;
            const drawH = img.naturalHeight * scale;
            const drawX = (w - drawW) / 2 + panX;
            const drawY = (h - drawH) / 2 + panY;

            ctx.save();
            ctx.globalAlpha = 0.88;
            ctx.drawImage(img, drawX, drawY, drawW, drawH);
            ctx.restore();
          }

          // Subtle cinematic vignette
          const grad = ctx.createLinearGradient(0, 0, 0, h);
          grad.addColorStop(0, 'rgba(9, 11, 16, 0.35)');
          grad.addColorStop(0.5, 'rgba(9, 11, 16, 0.08)');
          grad.addColorStop(1, 'rgba(9, 11, 16, 0.72)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);

          // Audio-reactive kinetic waveform strip at bottom-left
          const bars = 28;
          const barW = 4;
          const gap = 3;
          const startX = 28;
          const baseY = h - 26;
          for (let i = 0; i < bars; i++) {
            const energy = isPlaying
              ? 6 + Math.abs(Math.sin(activeTime * 4.5 + i * 0.55) * Math.cos(activeTime * 1.9 + i * 0.3)) * 22
              : 4;
            ctx.fillStyle = i % 5 === 0 ? video.accentColor : 'rgba(255,255,255,0.68)';
            ctx.fillRect(startX + i * (barW + gap), baseY - energy, barW, energy);
          }

          // Active chapter indicator in top-left corner of frame
          const currentChapter = [...video.chapters]
            .reverse()
            .find((ch) => activeTime >= ch.time);
          if (currentChapter && !isMiniplayer) {
            ctx.fillStyle = 'rgba(15, 17, 23, 0.72)';
            ctx.fillRect(24, 22, Math.min(340, ctx.measureText(currentChapter.title).width + 32), 28);
            ctx.font = '500 13px "DM Sans", sans-serif';
            ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
            ctx.fillText(currentChapter.title, 36, 40);
          }
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    video.videoUrl,
    video.accentColor,
    video.chapters,
    currentTime,
    duration,
    isPlaying,
    playbackSpeed,
    autoplayNext,
    hasNextVideo,
    autoplayCountdown,
    isMiniplayer,
    onProgressUpdate,
  ]);

  // Autoplay countdown ticker
  useEffect(() => {
    if (autoplayCountdown === null) return;
    if (autoplayCountdown <= 0) {
      setAutoplayCountdown(null);
      onNextVideo();
      return;
    }
    const timer = window.setTimeout(() => {
      setAutoplayCountdown((c) => (c !== null ? c - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [autoplayCountdown, onNextVideo]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    setAutoplayCountdown(null);
    if (currentTime >= duration) {
      setCurrentTime(0);
      if (realVideoRef.current) realVideoRef.current.currentTime = 0;
      setIsPlaying(true);
      flashHud('Replaying');
      return;
    }
    setIsPlaying((prev) => {
      flashHud(!prev ? 'Play' : 'Paused');
      return !prev;
    });
  }, [currentTime, duration, flashHud]);

  const seekBy = useCallback(
    (delta: number) => {
      setAutoplayCountdown(null);
      setCurrentTime((prev) => {
        const next = Math.max(0, Math.min(duration, prev + delta));
        if (realVideoRef.current) realVideoRef.current.currentTime = next;
        return next;
      });
      flashHud(delta > 0 ? `+${delta}s` : `${delta}s`);
    },
    [duration, flashHud]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      const next = !m;
      flashHud(next ? 'Muted' : `Volume ${Math.round(volume * 100)}%`);
      return next;
    });
  }, [volume, flashHud]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {});
    } else {
      void document.exitFullscreen().catch(() => {});
    }
  }, []);

  // Keyboard shortcuts when player is mounted
  useEffect(() => {
    if (isMiniplayer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key.toLowerCase()) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'j':
          e.preventDefault();
          seekBy(-10);
          break;
        case 'l':
          e.preventDefault();
          seekBy(10);
          break;
        case 'arrowleft':
          e.preventDefault();
          seekBy(-5);
          break;
        case 'arrowright':
          e.preventDefault();
          seekBy(5);
          break;
        case 'm':
          e.preventDefault();
          toggleMute();
          break;
        case 'c':
          e.preventDefault();
          setCaptionsOn((v) => !v);
          break;
        case 't':
          e.preventDefault();
          onToggleTheater();
          break;
        case 'i':
          e.preventDefault();
          onToggleMiniplayer();
          break;
        case 'f':
          e.preventDefault();
          toggleFullscreen();
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMiniplayer, togglePlay, seekBy, toggleMute, onToggleTheater, onToggleMiniplayer, toggleFullscreen]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimerRef.current) window.clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = window.setTimeout(() => {
      if (isPlaying && !showSettings) setShowControls(false);
    }, 2400);
  };

  const handleTimelineHover = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime(ratio * duration);
    setHoverX(e.clientX - rect.left);
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const next = ratio * duration;
    setAutoplayCountdown(null);
    setCurrentTime(next);
    if (realVideoRef.current) realVideoRef.current.currentTime = next;
  };

  const activeSubtitle = captionsOn
    ? video.subtitles.find((s) => currentTime >= s.start && currentTime <= s.end)
    : undefined;

  const hoverChapter =
    hoverTime !== null
      ? [...video.chapters].reverse().find((c) => hoverTime >= c.time)
      : undefined;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  if (isMiniplayer) {
    return (
      <div className="fixed bottom-4 right-4 z-50 w-80 sm:w-96 rounded-xl overflow-hidden bg-neutral-950 border border-neutral-800 shadow-2xl">
        <div
          className="relative aspect-video bg-black cursor-pointer group"
          onClick={togglePlay}
        >
          {video.videoUrl ? (
            <video
              ref={realVideoRef}
              src={video.videoUrl}
              className="w-full h-full object-cover"
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || video.duration)}
            />
          ) : (
            <canvas ref={canvasRef} width={640} height={360} className="w-full h-full block" />
          )}

          <div className="absolute inset-0 bg-black/35 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-between px-3 py-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMiniplayer();
              }}
              aria-label="Expand player"
              className="p-2 rounded-lg bg-black/70 text-white hover:bg-black"
            >
              <Expand className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                togglePlay();
              }}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="p-2.5 rounded-full bg-red-600 text-white hover:bg-red-700"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            {onCloseMiniplayer && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseMiniplayer();
                }}
                aria-label="Close miniplayer"
                className="p-2 rounded-lg bg-black/70 text-white hover:bg-black"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="absolute bottom-0 inset-x-0 h-1 bg-white/20">
            <div className="h-full bg-red-600" style={{ width: `${progressPct}%` }} />
          </div>
        </div>
        <div className="px-3 py-2.5 flex items-center justify-between gap-2 bg-neutral-950 text-neutral-100">
          <div className="min-w-0">
            <p className="text-xs font-medium truncate">{video.title}</p>
            <p className="text-[11px] text-neutral-400 truncate">
              {channel.name} · <span className="font-mono tabular-nums">{formatDuration(currentTime)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMiniplayer}
            className="text-xs font-medium text-red-400 hover:text-red-300 whitespace-nowrap shrink-0"
          >
            Return
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Ambient Mode subtle backdrop bleed */}
      {ambientOn && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-3xl opacity-30 blur-3xl transition-opacity duration-500 -z-10"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${video.accentColor}, transparent 72%)`,
          }}
        />
      )}

      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => {
          if (isPlaying && !showSettings) setShowControls(false);
        }}
        className={`relative w-full overflow-hidden bg-black select-none ${
          isFullscreen
            ? 'h-screen rounded-none'
            : isTheater
            ? 'aspect-[21/9] max-h-[76vh] rounded-xl border border-neutral-800'
            : 'aspect-video rounded-xl border border-neutral-200 dark:border-neutral-800'
        }`}
      >
        {/* Active Media Surface */}
        {video.videoUrl ? (
          <video
            ref={realVideoRef}
            src={video.videoUrl}
            onClick={togglePlay}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setCurrentTime(t);
              if (Math.abs(t - lastSavedProgressRef.current) >= 4) {
                lastSavedProgressRef.current = t;
                onProgressUpdate(Math.floor(t));
              }
            }}
            onLoadedMetadata={(e) => {
              if (e.currentTarget.duration) setDuration(e.currentTarget.duration);
            }}
            onEnded={() => {
              setIsPlaying(false);
              if (autoplayNext && hasNextVideo) setAutoplayCountdown(5);
            }}
            className="w-full h-full object-contain cursor-pointer"
          />
        ) : (
          <canvas
            ref={canvasRef}
            width={1280}
            height={720}
            onClick={togglePlay}
            className="w-full h-full object-cover cursor-pointer block"
          />
        )}

        {/* Closed Captions Overlay */}
        {activeSubtitle && (
          <div className="pointer-events-none absolute bottom-16 inset-x-0 flex justify-center px-6">
            <div className="max-w-2xl rounded-md bg-black/80 px-3.5 py-1.5 text-center text-sm sm:text-base font-medium text-white shadow-lg">
              {activeSubtitle.text}
            </div>
          </div>
        )}

        {/* Transient HUD feedback */}
        {hudNotice && (
          <div className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-lg bg-black/75 px-4 py-2 text-sm font-medium text-white backdrop-blur-sm">
            {hudNotice}
          </div>
        )}

        {/* Autoplay Next Video Countdown Overlay */}
        {autoplayCountdown !== null && hasNextVideo && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-20">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2 font-mono tabular-nums">
              Up Next in {autoplayCountdown}s
            </p>
            <h3 className="text-lg sm:text-xl font-semibold text-white max-w-md mb-5">
              {nextVideoTitle}
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAutoplayCountdown(null)}
                className="px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-sm font-medium text-white transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setAutoplayCountdown(null);
                  onNextVideo();
                }}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-medium text-white transition-colors"
              >
                Play Now
              </button>
            </div>
          </div>
        )}

        {/* Bottom Gradient & Control Bar */}
        <div
          className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent pt-12 pb-3 px-3 sm:px-4 transition-opacity duration-200 z-10 ${
            showControls || !isPlaying || showSettings ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Interactive Scrubber Timeline */}
          <div
            className="relative h-5 flex items-center cursor-pointer group/scrubber mb-1"
            onMouseMove={handleTimelineHover}
            onMouseLeave={() => setHoverTime(null)}
            onClick={handleTimelineClick}
          >
            {hoverTime !== null && (
              <div
                className="pointer-events-none absolute -top-11 -translate-x-1/2 rounded-md bg-neutral-900/95 border border-neutral-700 px-2.5 py-1 text-center shadow-lg whitespace-nowrap"
                style={{ left: `${Math.max(48, hoverX)}px` }}
              >
                {hoverChapter && (
                  <div className="text-[11px] font-medium text-neutral-200 max-w-[180px] truncate">
                    {hoverChapter.title}
                  </div>
                )}
                <div className="text-[11px] font-mono tabular-nums text-neutral-400">
                  {formatDuration(hoverTime)}
                </div>
              </div>
            )}

            <div className="w-full h-1 group-hover/scrubber:h-1.5 transition-all bg-white/25 rounded-full relative overflow-hidden">
              {/* Buffered segment */}
              <div
                className="absolute inset-y-0 left-0 bg-white/35"
                style={{ width: `${Math.min(100, progressPct + 14)}%` }}
              />
              {/* Played progress */}
              <div
                className="absolute inset-y-0 left-0 bg-red-600"
                style={{ width: `${progressPct}%` }}
              />
              {/* Chapter tick marks */}
              {video.chapters.slice(1).map((ch) => {
                const leftPct = duration > 0 ? (ch.time / duration) * 100 : 0;
                return (
                  <div
                    key={ch.time}
                    className="absolute inset-y-0 w-0.5 bg-black/80"
                    style={{ left: `${leftPct}%` }}
                  />
                );
              })}
            </div>
            <div
              className="pointer-events-none absolute w-3 h-3 rounded-full bg-red-600 border-2 border-white shadow opacity-0 group-hover/scrubber:opacity-100 transition-opacity -translate-x-1/2"
              style={{ left: `${progressPct}%` }}
            />
          </div>

          {/* Controls Row */}
          <div className="flex items-center justify-between gap-2 text-white">
            {/* Left Controls */}
            <div className="flex items-center gap-1 sm:gap-2 min-w-0">
              <button
                type="button"
                onClick={onPrevVideo}
                aria-label="Previous video"
                className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause (k)' : 'Play (k)'}
                className="p-2 rounded-lg hover:bg-white/15 transition-colors"
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-white" />}
              </button>

              <button
                type="button"
                onClick={onNextVideo}
                disabled={!hasNextVideo}
                aria-label="Next video"
                className="p-1.5 rounded-lg hover:bg-white/15 disabled:opacity-40 transition-colors"
              >
                <SkipForward className="w-4 h-4" />
              </button>

              {/* Volume cluster */}
              <div className="flex items-center gap-1.5 group/vol">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute (m)' : 'Mute (m)'}
                  className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-5 h-5 text-red-400" />
                  ) : (
                    <Volume2 className="w-5 h-5" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  aria-label="Volume"
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    setIsMuted(v === 0);
                  }}
                  className="player-range w-16 sm:w-20 h-1 bg-white/30 rounded-full accent-red-600"
                />
              </div>

              <div className="ml-1 text-xs font-mono tabular-nums text-neutral-200 whitespace-nowrap">
                {formatDuration(currentTime)} <span className="text-neutral-400">/ {formatDuration(duration)}</span>
              </div>
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-1 relative shrink-0">
              <button
                type="button"
                onClick={onToggleAutoplay}
                aria-label="Toggle autoplay"
                title={`Autoplay: ${autoplayNext ? 'On' : 'Off'}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/15 text-xs font-medium whitespace-nowrap"
              >
                <span
                  className={`inline-flex w-7 h-4 rounded-full p-0.5 transition-colors ${
                    autoplayNext ? 'bg-red-600' : 'bg-white/25'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full bg-white transition-transform ${
                      autoplayNext ? 'translate-x-3' : 'translate-x-0'
                    }`}
                  />
                </span>
                <span className="hidden md:inline">Autoplay</span>
              </button>

              <button
                type="button"
                onClick={() => setCaptionsOn((v) => !v)}
                aria-label="Toggle captions (c)"
                title="Captions (c)"
                className={`p-1.5 rounded-lg hover:bg-white/15 transition-colors ${
                  captionsOn ? 'text-red-400' : 'text-white/80'
                }`}
              >
                <Captions className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSettingsTab('main');
                  setShowSettings((s) => !s);
                }}
                aria-label="Player settings"
                title="Playback settings"
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onToggleMiniplayer}
                aria-label="Miniplayer (i)"
                title="Miniplayer (i)"
                className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                <PictureInPicture2 className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={onToggleTheater}
                aria-label="Theater mode (t)"
                title="Theater mode (t)"
                className={`hidden lg:inline-flex p-1.5 rounded-lg hover:bg-white/15 transition-colors ${
                  isTheater ? 'text-red-400' : 'text-white'
                }`}
              >
                <RectangleHorizontal className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Fullscreen (f)"
                title="Fullscreen (f)"
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
              </button>

              {/* Settings Popover */}
              {showSettings && (
                <div className="absolute bottom-11 right-0 w-56 rounded-xl bg-neutral-950/95 border border-neutral-800 shadow-2xl p-1.5 text-xs text-neutral-100 backdrop-blur-md z-30">
                  {settingsTab === 'main' && (
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setAmbientOn((a) => !a)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10"
                      >
                        <span className="flex items-center gap-2">
                          <Sparkles className="w-3.5 h-3.5" /> Ambient mode
                        </span>
                        <span className="text-neutral-400">{ambientOn ? 'On' : 'Off'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsTab('speed')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10"
                      >
                        <span>Playback speed</span>
                        <span className="font-mono text-neutral-400">
                          {playbackSpeed === 1 ? 'Normal' : `${playbackSpeed}x`}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettingsTab('quality')}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10"
                      >
                        <span>Quality</span>
                        <span className="font-mono text-neutral-400">{quality}</span>
                      </button>
                    </div>
                  )}

                  {settingsTab === 'speed' && (
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setSettingsTab('main')}
                        className="w-full text-left px-3 py-1.5 text-neutral-400 hover:text-white border-b border-neutral-800 mb-1"
                      >
                        ← Playback speed
                      </button>
                      {SPEEDS.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => {
                            setPlaybackSpeed(s);
                            setShowSettings(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-white/10 font-mono ${
                            playbackSpeed === s ? 'text-red-400 font-semibold' : ''
                          }`}
                        >
                          <span>{s === 1 ? 'Normal (1x)' : `${s}x`}</span>
                          {playbackSpeed === s && <span>Active</span>}
                        </button>
                      ))}
                    </div>
                  )}

                  {settingsTab === 'quality' && (
                    <div className="space-y-0.5">
                      <button
                        type="button"
                        onClick={() => setSettingsTab('main')}
                        className="w-full text-left px-3 py-1.5 text-neutral-400 hover:text-white border-b border-neutral-800 mb-1"
                      >
                        ← Quality
                      </button>
                      {QUALITIES.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setQuality(q);
                            setShowSettings(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg hover:bg-white/10 font-mono ${
                            quality === q ? 'text-red-400 font-semibold' : ''
                          }`}
                        >
                          <span>{q}</span>
                          {quality === q && <span>Selected</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
