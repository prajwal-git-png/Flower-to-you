import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  RotateCcw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { AnimatingTextBox } from './components/AnimatingTextBox';
import { PortraitStage, type PortraitStageHandle } from './components/PortraitStage';
import {
  LANGUAGES,
  LYRIC_PROMPTS,
  NAME_PROMPTS,
  WARM_TONE_PRESETS,
  type WarmToneId,
} from './data/languages';

const LANGUAGE_MAP = new Map<string, string>(LANGUAGES.map(([name, phrase]) => [name, phrase]));

export default function App() {
  const stageRef = useRef<PortraitStageHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [sourceSize, setSourceSize] = useState<{ width: number; height: number } | null>(null);
  const [toneId, setToneId] = useState<WarmToneId>('amber');
  const [who, setWho] = useState('');
  const [lines, setLines] = useState('');
  const [forceReveal, setForceReveal] = useState(false);
  const [hoveredLang, setHoveredLang] = useState<string | null>(null);
  const [note, setNote] = useState('Your photo stays on this device.');
  const [saving, setSaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const hasCustomizations = who.trim().length > 0 || lines.trim().length > 0 || toneId !== 'amber';
  const defaultTitle = who.trim() || 'I love you';

  // Close settings on Escape and lock body scroll while open on small screens
  useEffect(() => {
    if (!settingsOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const prevOverflow = document.body.style.overflow;
    if (window.innerWidth < 1024) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [settingsOpen]);

  const loadFile = (file: File) => {
    const reader = new FileReader();
    reader.onerror = () => {
      setNote('That image could not be opened. Try a JPG or PNG.');
    };
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        setNote('That image could not be opened. Try a JPG or PNG.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        setForceReveal(false);
        setSourceImage(img);
        setSourceSize({ width: img.naturalWidth || img.width, height: img.naturalHeight || img.height });
        setNote('Your photo stays on this device.');
      };
      img.onerror = () => {
        setNote('That image could not be opened. Try a JPG or PNG.');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      loadFile(file);
    }
    e.target.value = '';
  };

  const triggerPick = () => {
    fileInputRef.current?.click();
  };

  const handleReplay = () => {
    setForceReveal(false);
    setSettingsOpen(false);
    stageRef.current?.replay();
  };

  const handleToggleReveal = () => {
    setForceReveal((prev) => {
      const next = !prev;
      if (next) setSettingsOpen(false);
      return next;
    });
  };

  const handleResetDefaults = () => {
    setWho('');
    setLines('');
    setToneId('amber');
    setForceReveal(false);
    setNote('Reset to default “I love you” portrait.');
  };

  const handleSave = async () => {
    if (!stageRef.current || saving) return;
    setSaving(true);
    const ok = await stageRef.current.exportPng();
    setSaving(false);
    setNote(ok ? `Saved warm-tone portrait (${toneId}).` : 'Could not save the image. Try again.');
  };

  const hoveredPhrase = hoveredLang ? LANGUAGE_MAP.get(hoveredLang) : null;

  return (
    <div className="flex min-h-[100svh] flex-col bg-black text-white">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Choose a photo"
      />

      {/* Minimal single-row pitch-black header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 font-display text-[26px] font-semibold leading-none tracking-[-0.01em] text-white"
          >
            Lovetype
          </a>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-expanded={settingsOpen}
              aria-controls="customization-panel"
              aria-label="Open customization settings"
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-black px-3.5 py-2 text-[13px] font-medium text-white transition-colors duration-150 hover:border-white/40 hover:bg-white/5 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={triggerPick}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-black transition-transform duration-150 hover:bg-white/90 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Choose photo</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean normal view: centered warm-tone portrait only */}
      <main
        id="top"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      >
        <section
          className="flex w-full flex-col items-center gap-5"
          aria-label="Portrait preview"
        >
          <PortraitStage
            ref={stageRef}
            sourceImage={sourceImage}
            sourceSize={sourceSize}
            toneId={toneId}
            who={who}
            lines={lines}
            forceReveal={forceReveal}
            onUserInteract={() => {
              if (forceReveal) setForceReveal(false);
            }}
            onDropFile={loadFile}
            onLanguageHover={setHoveredLang}
          />

          {/* Quiet unboxed status line */}
          <div className="flex min-h-[24px] w-full max-w-lg flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-[13px] text-white/55">
            {hoveredLang ? (
              <>
                <span className="font-medium text-white">{hoveredLang}</span>
                <span aria-hidden="true">·</span>
                <span className="text-white/80">{hoveredPhrase}</span>
              </>
            ) : (
              <span>Touch or hover to reveal · Rest 4s for “{defaultTitle}”</span>
            )}
          </div>

          <p className="sr-only" aria-live="polite">
            {note}
          </p>
        </section>
      </main>

      {/* Settings backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setSettingsOpen(false)}
        className={`fixed inset-0 z-40 bg-black/65 backdrop-blur-[2px] transition-opacity duration-200 ${
          settingsOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Responsive Settings Panel: bottom sheet on mobile, right drawer on desktop */}
      <aside
        id="customization-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Portrait customization settings"
        aria-hidden={!settingsOpen}
        className={`fixed inset-x-0 bottom-0 z-50 flex max-h-[86svh] flex-col rounded-t-3xl border-t border-white/15 bg-[#050505] text-white transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:inset-y-0 lg:left-auto lg:right-0 lg:max-h-none lg:w-full lg:max-w-[400px] lg:rounded-none lg:border-l lg:border-t-0 ${
          settingsOpen
            ? 'translate-y-0 lg:translate-x-0'
            : 'pointer-events-none translate-y-full lg:translate-y-0 lg:translate-x-full'
        }`}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-3 pb-1 lg:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Panel header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 lg:px-6">
          <div className="flex items-baseline gap-3">
            <h2 className="font-display text-[26px] font-semibold leading-none tracking-[-0.01em] text-white">
              Settings
            </h2>
            {hasCustomizations && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="cursor-pointer whitespace-nowrap text-[12px] text-white/55 underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Reset
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close settings"
            className="inline-flex min-h-[44px] min-w-[44px] -mr-2 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable customization body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:px-6">
          <div className="flex flex-col gap-6">
            {/* Animating text boxes */}
            <div className="flex flex-col gap-5">
              <AnimatingTextBox
                id="who"
                label="Their name"
                value={who}
                onChange={setWho}
                prompts={NAME_PROMPTS}
                maxLength={30}
                helperText="Leave blank to use “I love you” as the default."
              />

              <AnimatingTextBox
                id="lines"
                label="Your lines or lyrics"
                value={lines}
                onChange={setLines}
                prompts={LYRIC_PROMPTS}
                multiline
                rows={3}
                maxLength={400}
                showLyricPreview
                helperText="One line per phrase. They glide upward during the reveal."
              />
            </div>

            {/* Warm tone selector */}
            <div className="flex flex-col gap-2.5 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium text-white/75">Warm tone</span>
                <span className="text-white/45">
                  {WARM_TONE_PRESETS.find((t) => t.id === toneId)?.label}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Portrait warm tone"
                className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/12 bg-black p-1"
              >
                {WARM_TONE_PRESETS.map((preset) => {
                  const active = toneId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setToneId(preset.id)}
                      className={`inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        active
                          ? 'bg-white text-black'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/25"
                        style={{ backgroundColor: preset.swatch }}
                      />
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2.5 border-t border-white/10 pt-5">
              <span className="text-[12px] font-medium text-white/75">Actions</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-black px-3 text-[13px] font-medium text-white transition-colors hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Replay
                </button>

                <button
                  type="button"
                  onClick={handleToggleReveal}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                    forceReveal
                      ? 'border-white bg-white text-black'
                      : 'border-white/15 bg-black text-white hover:border-white/40'
                  }`}
                >
                  {forceReveal ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {forceReveal ? 'Portrait' : 'Reveal'}
                </button>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-black px-3 text-[13px] font-medium text-white transition-colors hover:border-white/40 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {saving ? 'Saving' : 'Save'}
                </button>
              </div>
            </div>

            <p className="text-[12px] text-white/45" aria-live="polite">
              {note}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
