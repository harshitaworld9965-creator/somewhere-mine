import { useRef, useState } from "react";

export default function MusicPlayer() {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");

  async function toggleMusic() {
    const player = audio.current;
    if (!player) return;

    if (!player.paused) {
      player.pause();
      return;
    }

    try {
      setError("");
      await player.play();
    } catch {
      setError("The song couldn’t play.");
    }
  }

  return (
    <div className="music-player">
      <audio
        ref={audio}
        src="/music/sweet-heat-lightning.mp3"
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false);
          setError("The song couldn’t load.");
        }}
      />

      <button
        type="button"
        className="music-toggle"
        onClick={toggleMusic}
        aria-label={
          playing
            ? "Pause Sweet Heat Lightning"
            : "Play Sweet Heat Lightning"
        }
        aria-pressed={playing}
      >
        <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
      </button>

      <div className="music-details">
        <span className="music-caption">
          {playing ? "A LITTLE BACKGROUND MUSIC" : "SOMETHING TO WRITE TO"}
        </span>
        <span className="music-title">Sweet Heat Lightning</span>
        {error && (
          <span className="music-error" role="status">
            {error}
          </span>
        )}
      </div>
    </div>
  );
}