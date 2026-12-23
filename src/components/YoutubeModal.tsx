import { X } from 'lucide-react';

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|shorts\/))([\w-]{11})/
  );
  return match ? match[1] : null;
}

interface YouTubeModalProps {
  title: string;
  url: string;
  onClose: () => void;
}

export function YouTubeModal({ title, url, onClose }: YouTubeModalProps) {
  const videoId = extractYouTubeId(url);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-xl w-full max-w-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <h3 className="font-semibold text-sm truncate pr-4">{title}</h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg"
            aria-label="Zatvori"
          >
            <X size={18} />
          </button>
        </div>
        {videoId ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-slate-400 space-y-2">
            <p>Nije moguće ugraditi ovaj link.</p>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 underline"
            >
              Otvori na YouTube-u
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
