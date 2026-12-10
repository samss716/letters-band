import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import WaveSurfer from "wavesurfer.js";
import Navbar from "../components/Navbar";
import {
  useSiteContent,
  getSiteImageUrl,
  getSiteAudioUrl,
} from "../../hooks/useSiteContent";

/*const SIREN_SONG_URL = "/audio/Siren's%20Song.mp3"; */

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function Music() {
  //supabase
  const { siteContent, loading, error } = useSiteContent();

  const heroImage = getSiteImageUrl(siteContent?.hero_music);
  const musicHeading = siteContent?.music_text_header;
  const musicBody = siteContent?.music_text_body;

  const audioUrl = getSiteAudioUrl(siteContent?.audio_track);
  const audioTitle = siteContent?.audio_title ?? "Untitled";
  const audioNumber = siteContent?.audio_number;

  //wave.js
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const container = waveformRef.current;
    if (!container || !audioUrl) return;

    let cancelled = false;

    /*audio params */
    setIsReady(false);
    setHasError(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const ws = WaveSurfer.create({
      container,
      url: audioUrl,
      waveColor: "rgba(243, 239, 229, 0.88)",
      progressColor: "#A78A96",
      cursorColor: "rgba(243, 239, 229, 0.72)",
      cursorWidth: 1,
      barWidth: 2,
      barGap: 2,
      barRadius: 1,
      barMinHeight: 2,
      height: 92,
      normalize: true,
      dragToSeek: true,
    });

    wavesurferRef.current = ws;

    ws.on("ready", (trackDuration) => {
      if (cancelled) return;
      setDuration(trackDuration);
      setIsReady(true);
      setHasError(false);
    });

    ws.on("timeupdate", (time) => {
      if (!cancelled) setCurrentTime(time);
    });

    ws.on("play", () => {
      if (!cancelled) setIsPlaying(true);
    });

    ws.on("pause", () => {
      if (!cancelled) setIsPlaying(false);
    });

    ws.on("finish", () => {
      if (!cancelled) setIsPlaying(false);
    });

    ws.on("error", (err) => {
      if (cancelled) return;
      if (err instanceof Error && err.name === "AbortError") return;
      setHasError(true);
    });

    return () => {
      cancelled = true;
      wavesurferRef.current = null;
      ws.destroy();
    };
  }, [audioUrl]);

  const handleTogglePlay = () => {
    const ws = wavesurferRef.current;
    if (!ws || !isReady) return;
    void ws.playPause();
  };

  //supabase conditional rendering
  if (loading) return <p>Loading...</p>;
  if (error) return <p>Unable to load site content.</p>;
  if (!siteContent) return <p>Site content not found.</p>;
  if (!audioUrl) return <p>No audio found.</p>;

  return (
    <main className="music-page">
      {/* DARK COLLAGE HERO WITH LANA PHOTO, ORCHS, TRACKLIST & WAVESURFER */}
      <section className="music-hero" aria-labelledby="music-tracklist-heading">
        <Navbar />

        <div className="about-hero-distress" aria-hidden="true" />
        <div className="about-hero-orchid-glow" aria-hidden="true" />
        <div className="photocopy-grain about-hero-grain" aria-hidden="true" />

        {/* Small floating orchids framing the top corners against dark backdrop */}
        <div className="music-orchid-top-left" aria-hidden="true">
          <img src="/media/orchid_01.png" alt="" />
        </div>
        <div className="music-orchid-top-right" aria-hidden="true">
          <img src="/media/orchid_02.png" alt="" />
        </div>

        {/* Left hero photo filling the left side and gradient-blending into #111010 */}
        <div className="music-photo-col">
          <figure className="music-photo-wrap">
            <img
              src={heroImage}
              alt="Lana under gold stage lights"
              className="music-lana-img"
            />
          </figure>
        </div>

        <div className="music-hero-grid">
          {/* Right: Tracklist header, editorial copy, and WaveSurfer player */}
          <div className="music-tracklist-col">
            <h1 id="music-tracklist-heading" className="music-title">
              {musicHeading}
            </h1>

            <p className="music-description">{musicBody}</p>

            <div className="music-player-box">
              <div className="music-player-header">
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  disabled={!isReady}
                  aria-label={
                    isPlaying ? "Pause Siren's Song" : "Play Siren's Song"
                  }
                  className="music-play-btn"
                >
                  {isPlaying ? (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Play
                      className="h-3.5 w-3.5 translate-x-[0.5px]"
                      aria-hidden="true"
                    />
                  )}
                  <span>{isPlaying ? "Pause" : "Play"}</span>
                </button>

                <div className="music-track-meta">
                  <span className="music-track-name">
                    {audioNumber} &middot; {audioTitle}
                  </span>
                  <span className="music-track-time" aria-live="off">
                    {hasError
                      ? "Audio unavailable"
                      : isReady
                      ? `${formatTime(currentTime)} / ${formatTime(duration)}`
                      : "Loading waveform…"}
                  </span>
                </div>
              </div>

              <div
                ref={waveformRef}
                className="music-waveform-container"
                aria-label="Audio waveform for Siren's Song"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Vintage aged paper strip revealed cleanly beneath the torn hero edge */}
    </main>
  );
}

export default Music;
