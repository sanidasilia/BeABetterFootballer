import { useState } from 'react';
import { PlayCircle, Image, ExternalLink, Dumbbell } from 'lucide-react';
import { getExerciseVideo } from '../features/exercises/videos';

type DemoExercise = {
  id?: string;
  name: string;
  category?: string;
  videoUrl?: string;
  imageUrl?: string;
};

type ExerciseDemoProps = {
  exercise?: DemoExercise;
};

function safeUrl(value?: string): URL | null {
  if (!value) return null;

  try {
    const url = new URL(value, window.location.origin);

    if (
      url.protocol === 'https:' ||
      url.origin === window.location.origin
    ) {
      return url;
    }

    return null;
  } catch {
    return null;
  }
}

function getYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  if (
    ![
      'youtube.com',
      'm.youtube.com',
      'youtu.be',
      'youtube-nocookie.com'
    ].includes(host)
  ) {
    return null;
  }

  const id =
    host === 'youtu.be'
      ? parts[0]
      : url.searchParams.get('v') ||
        (['embed', 'shorts', 'live'].includes(parts[0])
          ? parts[1]
          : '');

  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function getEmbedUrl(url: URL): string {
  const youtubeId = getYouTubeId(url);

  if (youtubeId) {
    return `https://www.youtube-nocookie.com/embed/${youtubeId}?playsinline=1&rel=0`;
  }

  const host = url.hostname.replace(/^www\./, '');
  const parts = url.pathname.split('/').filter(Boolean);

  if (['vimeo.com', 'player.vimeo.com'].includes(host)) {
    const id = parts.find(p => /^\d+$/.test(p));

    if (id) {
      return `https://player.vimeo.com/video/${id}`;
    }
  }

  return '';
}

function DemoMedia({ exercise }: { exercise: DemoExercise }) {
  const catalogVideo = exercise.id
    ? getExerciseVideo(exercise.id)
    : undefined;

  const url =
    safeUrl(exercise.videoUrl) ??
    safeUrl(catalogVideo);

  const youtubeId = url ? getYouTubeId(url) : null;

  const embed = url ? getEmbedUrl(url) : '';

  const direct = Boolean(
    url && /\.(mp4|webm|mov|m4v)$/i.test(url.pathname)
  );

  const hasVideo = Boolean(embed || direct);

  const customImage = safeUrl(exercise.imageUrl)?.href;

  const thumbnail = youtubeId
    ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
    : undefined;

  const images = [...new Set(
    [customImage, thumbnail].filter(
      (value): value is string => Boolean(value)
    )
  )];

  const [mode, setMode] = useState<'video' | 'image'>(
    hasVideo ? 'video' : 'image'
  );

  const [imageIndex, setImageIndex] = useState(0);
  const [videoFailed, setVideoFailed] = useState(false);

  const image = images[imageIndex];

  return (
    <div
      className="exercise-demo"
      style={{
        display: 'grid',
        gap: 8,
        margin: '10px 0'
      }}
    >
      <div
        style={{
          width: '100%',
          aspectRatio: '16/9',
          borderRadius: 12,
          overflow: 'hidden',
          background: '#0d1210'
        }}
      >
        {mode === 'video' && hasVideo && !videoFailed ? (
          embed ? (
            <iframe
              title={`${exercise.name} demonstration`}
              src={embed}
              style={{
                width: '100%',
                height: '100%',
                border: 0
              }}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          ) : (
            <video
              src={url?.href}
              controls
              playsInline
              preload="metadata"
              onError={() => {
                setVideoFailed(true);
                setMode('image');
              }}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          )
        ) : image ? (
          <img
            src={image}
            alt={`${exercise.name} demonstration`}
            onError={() => setImageIndex(index => index + 1)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain'
            }}
          />
        ) : (
          <div
            style={{
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 12
            }}
          >
            <Dumbbell size={40} />
            <strong>{exercise.name}</strong>
            <small className="muted">
              No demonstration image available
            </small>
          </div>
        )}
      </div>

      {(hasVideo || images.length > 0) && (
        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap'
          }}
        >
          {hasVideo && (
            <button
              type="button"
              className={
                mode === 'video'
                  ? 'btn btn-primary'
                  : 'btn'
              }
              onClick={() => {
                setVideoFailed(false);
                setMode('video');
              }}
            >
              <PlayCircle size={16} />
              Video
            </button>
          )}

          {images.length > 0 && (
            <button
              type="button"
              className={
                mode === 'image'
                  ? 'btn btn-primary'
                  : 'btn'
              }
              onClick={() => {
                setImageIndex(0);
                setMode('image');
              }}
            >
              <Image size={16} />
              Image
            </button>
          )}

          {url && (
            <a
              className="btn"
              href={url.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open original video"
            >
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function ExerciseDemo({
  exercise
}: ExerciseDemoProps) {
  if (!exercise) return null;

  return (
    <DemoMedia
      key={`${exercise.id ?? exercise.name}:${exercise.videoUrl ?? ''}:${exercise.imageUrl ?? ''}`}
      exercise={exercise}
    />
  );
}