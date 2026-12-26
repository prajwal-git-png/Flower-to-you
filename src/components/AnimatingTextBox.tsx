import { useEffect, useMemo, useRef, useState } from 'react';

interface AnimatingTextBoxProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  prompts: readonly string[];
  multiline?: boolean;
  rows?: number;
  maxLength?: number;
  helperText?: string;
  showLyricPreview?: boolean;
}

function useTypewriterPrompt(prompts: readonly string[], active: boolean): string {
  const [text, setText] = useState(prompts[0] ?? '');

  useEffect(() => {
    if (!active || prompts.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setText(prompts[0]);
      return;
    }

    let promptIndex = 0;
    let charIndex = 0;
    let deleting = false;
    let timer: number;

    const step = () => {
      const target = prompts[promptIndex];
      if (!deleting) {
        charIndex++;
        setText(target.slice(0, charIndex));
        if (charIndex >= target.length) {
          deleting = true;
          timer = window.setTimeout(step, 2200);
          return;
        }
        timer = window.setTimeout(step, 46 + Math.random() * 28);
      } else {
        charIndex--;
        setText(target.slice(0, charIndex));
        if (charIndex <= 0) {
          deleting = false;
          promptIndex = (promptIndex + 1) % prompts.length;
          timer = window.setTimeout(step, 380);
          return;
        }
        timer = window.setTimeout(step, 24);
      }
    };

    timer = window.setTimeout(step, 320);
    return () => window.clearTimeout(timer);
  }, [active, prompts]);

  return text;
}

export function AnimatingTextBox({
  id,
  label,
  value,
  onChange,
  prompts,
  multiline = false,
  rows = 3,
  maxLength,
  helperText,
  showLyricPreview = false,
}: AnimatingTextBoxProps) {
  const [focused, setFocused] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isEmpty = value.length === 0;
  const labelLifted = focused || !isEmpty;
  const showTypewriter = isEmpty && !focused;
  const typedPrompt = useTypewriterPrompt(prompts, showTypewriter);

  const lines = useMemo(
    () =>
      value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [value]
  );

  // Cycle animated preview line inside the lyrics box when lines exist
  useEffect(() => {
    if (!showLyricPreview || lines.length <= 1) {
      setActiveLineIdx(0);
      return;
    }
    const idTimer = window.setInterval(() => {
      setActiveLineIdx((prev) => (prev + 1) % lines.length);
    }, 2600);
    return () => window.clearInterval(idTimer);
  }, [showLyricPreview, lines.length]);

  // Smooth auto-height for multiline textarea
  useEffect(() => {
    if (!multiline || !textareaRef.current) return;
    const el = textareaRef.current;
    el.style.height = 'auto';
    const minH = rows * 24 + 8;
    const maxH = 196;
    el.style.height = `${Math.min(maxH, Math.max(minH, el.scrollHeight))}px`;
  }, [value, multiline, rows]);

  const handleChange = (next: string) => {
    onChange(next);
    setPulseKey((prev) => prev + 1);
  };

  const countDisplay = multiline
    ? `${lines.length} ${lines.length === 1 ? 'line' : 'lines'}`
    : maxLength
      ? `${value.length}/${maxLength}`
      : `${value.length}`;

  const previewLine = lines.length > 0 ? lines[activeLineIdx % lines.length] : null;

  return (
    <div className="flex flex-col gap-2">
      <div
        className="anim-box-shell"
        data-focused={focused ? 'true' : 'false'}
      >
        <div className="anim-box-ring" aria-hidden="true" />

        <div className="relative z-10 px-4 pt-6 pb-3">
          {/* Smooth floating label */}
          <label
            htmlFor={id}
            className={`pointer-events-none absolute left-4 right-16 origin-left truncate transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              labelLifted
                ? 'top-2.5 text-[11px] font-medium tracking-[0.06em] text-white/60'
                : 'top-4 text-[15px] font-normal text-white/55'
            }`}
          >
            {label}
          </label>

          {/* Animated typewriter placeholder shown when empty & unfocused */}
          {showTypewriter && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute left-4 right-4 text-[15px] leading-relaxed text-white/40 ${
                multiline ? 'top-8 whitespace-pre-line line-clamp-2' : 'top-[26px] truncate'
              }`}
            >
              <span>{typedPrompt}</span>
              <span className="anim-caret" />
            </div>
          )}

          {/* Subtle live count readout in top-right */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute right-4 top-2.5 text-[11px] tabular-nums transition-opacity duration-200 ${
              labelLifted ? 'opacity-100 text-white/45' : 'opacity-0'
            }`}
          >
            {countDisplay}
          </span>

          {multiline ? (
            <textarea
              ref={textareaRef}
              id={id}
              value={value}
              rows={rows}
              maxLength={maxLength}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => handleChange(e.target.value)}
              aria-label={label}
              className={`relative z-10 block w-full resize-none bg-transparent text-[15px] leading-relaxed text-white outline-none transition-opacity duration-150 ${
                labelLifted ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : (
            <input
              id={id}
              type="text"
              value={value}
              maxLength={maxLength}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => handleChange(e.target.value)}
              aria-label={label}
              autoComplete="off"
              className={`relative z-10 block w-full bg-transparent pt-0.5 text-[16px] font-medium text-white outline-none transition-opacity duration-150 ${
                labelLifted ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}

          {/* Optional animating live lyric ticker inside the box */}
          {showLyricPreview && previewLine && (
            <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5">
              <span className="shrink-0 text-[11px] text-white/45">Preview</span>
              <div className="min-w-0 flex-1 overflow-hidden text-right">
                <p
                  key={`${activeLineIdx}-${previewLine}`}
                  className="anim-lyric-enter truncate font-display text-[17px] italic text-white/90"
                >
                  {previewLine}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom keystroke light sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-0 h-px overflow-hidden bg-transparent"
        >
          {pulseKey > 0 && <div key={pulseKey} className="anim-sweep-bar" />}
        </div>
      </div>

      {helperText && (
        <p className="px-1 text-[12px] leading-snug text-white/45">{helperText}</p>
      )}
    </div>
  );
}
