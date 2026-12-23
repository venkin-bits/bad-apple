import { BAD_APPLE_CHAPTERS, ChapterMarker, formatTimestamp } from '../utils/asciiEngine';

interface ChapterStripProps {
  activeChapter: ChapterMarker;
  onSelectChapter: (chapter: ChapterMarker) => void;
}

export function ChapterStrip({ activeChapter, onSelectChapter }: ChapterStripProps) {
  return (
    <section
      id="chapters"
      aria-label="Scene chapters"
      className="mx-auto max-w-[1440px] px-4 pt-10 sm:px-6 lg:px-8"
    >
      <div className="border-t border-zinc-800/80 pt-6">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-semibold tracking-tight text-zinc-100">
            Scene Chapters
          </h2>
          <span className="text-xs text-zinc-400">
            Jump directly to key silhouettes in Ado&apos;s Bad Apple!! cover
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-7">
          {BAD_APPLE_CHAPTERS.map((chapter) => {
            const isActive = chapter.id === activeChapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onSelectChapter(chapter)}
                aria-current={isActive ? 'true' : undefined}
                className={`group flex flex-col items-start rounded-md border px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer ${
                  isActive
                    ? 'border-[#E11D48] bg-[#E11D48]/10'
                    : 'border-zinc-800/90 bg-[#0B0B0D] hover:border-zinc-600'
                }`}
              >
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    isActive ? 'text-[#FB7185]' : 'text-zinc-500 group-hover:text-zinc-300'
                  }`}
                >
                  {formatTimestamp(chapter.time)}
                </span>
                <span className="mt-0.5 text-xs font-semibold text-zinc-100 truncate w-full">
                  {chapter.title}
                </span>
                <span className="mt-0.5 text-[11px] text-zinc-400 line-clamp-1 w-full">
                  {chapter.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
