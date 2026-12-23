import { Check, Copy } from 'lucide-react';

interface HeaderProps {
  copied: boolean;
  onCopyFrame: () => void;
}

export function Header({ copied, onCopyFrame }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#050505]/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <a
          href="#stage"
          className="font-display text-lg font-bold tracking-tight text-zinc-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-sm"
        >
          Bad Apple ASCII
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
        >
          <a
            href="#stage"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Stage
          </a>
          <a
            href="#chapters"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Chapters
          </a>
          <a
            href="#controls"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Controls
          </a>
          <a
            href="#code"
            className="hover:text-zinc-100 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Code
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onCopyFrame}
            className="inline-flex items-center gap-2 rounded-md bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#BE123C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Frame
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
