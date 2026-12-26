"use client";

interface YouTubePlayerProps {
  videoId?: string;
  playlistId?: string;
  channel?: string;
}

export default function YouTubePlayer({
  videoId,
  playlistId,
  channel,
}: YouTubePlayerProps) {
  const embedUrl = videoId
    ? `https://www.youtube.com/embed/${videoId}`
    : playlistId
      ? `https://www.youtube.com/embed/videoseries?list=${playlistId}`
      : "";

  if (!embedUrl) {
    return null;
  }

  return (
    <div className="w-full aspect-video rounded-[var(--yh-radius-card)] border border-[var(--yh-border-surface)] bg-black overflow-hidden shadow-[var(--yh-shadow-card)]">
      <iframe
        src={embedUrl}
        title="Pemutar YouTube Resmi"
        className="w-full h-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}
