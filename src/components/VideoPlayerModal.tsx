import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  Maximize2,
  PictureInPicture2,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { subtitleVttUrl } from '../lib/api.ts';
import { formatBytes } from '../lib/format.ts';
import type { MovieDetails, PlayableStream } from '../types/movie.ts';

interface VideoPlayerModalProps {
  movie: MovieDetails | null;
  initialPositionSec?: number;
  subtitleSize: 'sm' | 'md' | 'lg';
  onProgress: (positionSec: number, durationSec: number) => void;
  onClose: () => void;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

export function VideoPlayerModal({
  movie,
  initialPositionSec = 0,
  subtitleSize,
  onProgress,
  onClose,
}: VideoPlayerModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const lastSaveRef = useRef<number>(0);

  const [streamIndex, setStreamIndex] = useState(0);
  const [selectedSubId, setSelectedSubId] = useState<string>('off');
  const [speed, setSpeed] = useState(1);
  const [muted, setMuted] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const streams = movie?.streams ?? [];
  const activeStream: PlayableStream | undefined = streams[streamIndex];

  useEffect(() => {
    setStreamIndex(0);
    setPlayerError(null);
    setSelectedSubId(movie?.subtitles?.[0]?.id ?? 'off');
  }, [movie?.id, movie?.subtitles]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (movie) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [movie]);

  useEffect(() => {
    if (!movie || !activeStream) return;
    const video = videoRef.current;
    if (!video) return;

    setPlayerError(null);
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls =
      activeStream.format === 'hls' || activeStream.url.toLowerCase().includes('.m3u8');

    const seekOnReady = () => {
      if (initialPositionSec > 5 && video.duration && initialPositionSec < video.duration * 0.95) {
        try {
          video.currentTime = initialPositionSec;
        } catch {}
      }
      video.playbackRate = speed;
      video.play().catch(() => {});
    };

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(activeStream.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, seekOnReady);
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) {
          if (streamIndex + 1 < streams.length) {
            setStreamIndex((i) => i + 1);
          } else {
            setPlayerError('All stream mirrors failed to load. Try opening the source page directly.');
          }
        }
      });
    } else {
      video.src = activeStream.url;
      video.addEventListener('loadedmetadata', seekOnReady, { once: true });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      video.removeEventListener('loadedmetadata', seekOnReady);
    };
  }, [movie, activeStream?.url, streamIndex, streams.length]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  const handleVideoError = useCallback(() => {
    if (streamIndex + 1 < streams.length) {
      setStreamIndex((i) => i + 1);
      setPlayerError('Primary mirror failed — switched automatically to backup mirror.');
    } else {
      setPlayerError('Unable to play this video format in the browser. Try another mirror or source link.');
    }
  }, [streamIndex, streams.length]);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.currentTime)) return;
    const now = Date.now();
    if (now - lastSaveRef.current >= 5000) {
      lastSaveRef.current = now;
      onProgress(v.currentTime, v.duration || 0);
    }
  }, [onProgress]);

  const handleClose = useCallback(() => {
    const v = videoRef.current;
    if (v && Number.isFinite(v.currentTime) && v.currentTime > 5) {
      onProgress(v.currentTime, v.duration || 0);
    }
    onClose();
  }, [onProgress, onClose]);

  const toggleFullscreen = () => {
    const v = videoRef.current;
    if (!v) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      v.requestFullscreen?.().catch(() => {});
    }
  };

  const togglePiP = () => {
    const v = videoRef.current as HTMLVideoElement & {
      requestPictureInPicture?: () => Promise<void>;
    };
    if (!v || !document.pictureInPictureEnabled) return;
    if (document.pictureInPictureElement) {
      document.exitPictureInPicture().catch(() => {});
    } else {
      v.requestPictureInPicture?.().catch(() => {});
    }
  };

  useEffect(() => {
    if (!movie) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      const v = videoRef.current;
      if (!v) return;
      if (e.code === 'Space') {
        e.preventDefault();
        v.paused ? v.play().catch(() => {}) : v.pause();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((m) => !m);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        v.currentTime = Math.min(v.duration || v.currentTime + 10, v.currentTime + 10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        v.currentTime = Math.max(0, v.currentTime - 10);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [movie]);

  if (!movie) return null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleClose();
      }}
      aria-label={`Player: ${movie.title}`}
      className="m-auto w-[min(96vw,1120px)] max-h-[94vh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0b0b10] p-0 text-zinc-100 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-bold text-white sm:text-lg">
            {movie.title}
          </h2>
          <p className="text-xs text-zinc-400">
            {movie.year ? `${movie.year} · ` : ''}
            {movie.license || 'Public Domain'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close player"
          className="accent-ring flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.08] text-zinc-200 hover:bg-white/[0.16]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="bg-black">
        {activeStream ? (
          <video
            ref={videoRef}
            controls
            playsInline
            crossOrigin="anonymous"
            width={1280}
            height={720}
            poster={movie.backdropUrl || movie.posterUrl || undefined}
            onError={handleVideoError}
            onTimeUpdate={handleTimeUpdate}
            className={`aspect-video w-full bg-black object-contain sub-${subtitleSize}`}
          >
            {movie.subtitles.map((sub) => (
              <track
                key={sub.id}
                kind="subtitles"
                src={subtitleVttUrl(sub.url)}
                srcLang={sub.lang}
                label={sub.label}
                default={selectedSubId === sub.id}
              />
            ))}
          </video>
        ) : (
          <div className="flex aspect-video flex-col items-center justify-center gap-2 p-8 text-center text-zinc-400">
            <AlertTriangle className="h-8 w-8 text-amber-400" aria-hidden="true" />
            <p className="text-sm font-medium text-zinc-200">No direct stream resolved for this title.</p>
          </div>
        )}
      </div>

      {playerError ? (
        <div
          role="alert"
          className="flex items-center gap-2 border-b border-amber-500/20 bg-amber-500/10 px-4 py-2 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{playerError}</span>
        </div>
      ) : null}

      {streams.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-zinc-400">
              <span>Mirror</span>
              <select
                value={streamIndex}
                onChange={(e) => setStreamIndex(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-[#18181f] px-2.5 py-1.5 text-zinc-100"
              >
                {streams.map((s, idx) => (
                  <option key={s.id} value={idx}>
                    {s.label}
                    {s.sizeBytes ? ` · ${formatBytes(s.sizeBytes)}` : ''}
                  </option>
                ))}
              </select>
            </label>

            {movie.subtitles.length > 0 ? (
              <label className="flex items-center gap-1.5 text-zinc-400">
                <Subtitles className="h-3.5 w-3.5" aria-hidden="true" />
                <select
                  value={selectedSubId}
                  onChange={(e) => setSelectedSubId(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#18181f] px-2.5 py-1.5 text-zinc-100"
                >
                  <option value="off">Subtitles Off</option>
                  {movie.subtitles.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.label} ({sub.format.toUpperCase()})
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <label className="flex items-center gap-1.5 text-zinc-400">
              <span>Speed</span>
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="rounded-lg border border-white/10 bg-[#18181f] px-2 py-1.5 font-mono-tech text-zinc-100"
              >
                {SPEEDS.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}x
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="mr-2 hidden text-[11px] text-zinc-500 md:inline">
              Space Play · ←/→ 10s · M Mute · F Fullscreen
            </span>
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="accent-ring flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={togglePiP}
              aria-label="Picture in Picture"
              className="accent-ring flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
            >
              <PictureInPicture2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label="Fullscreen"
              className="accent-ring flex h-8 w-8 items-center justify-center rounded-lg bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
