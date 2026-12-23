import { Check, ChevronLeft, ChevronRight, Eye, FlipHorizontal2, Gauge, RotateCcw, SkipForward, Volume2, Zap } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Card navigation that never records a review, except "I know it". */
export function StudyControls({ preview, canFlip, direct, onPreview, onPrevious, onFlip, onNext, onSkip, onAudio, onKnow }: {
  preview: boolean; canFlip: boolean; onPreview: () => void; onPrevious: () => void; onFlip: () => void; onNext: () => void; onSkip: () => void; onAudio: () => void; onKnow?: (rating?: 1 | 2 | 3 | 4) => void; direct?: boolean;
}) {
  const { t } = useI18n();
  const items = [
    { id: "previous", key: "←", keys: "ArrowLeft", label: t("study.control.previous"), icon: ChevronLeft, onClick: onPrevious, directional: true },
    { id: "flip", key: "F", keys: "F", label: t("study.control.flip"), icon: FlipHorizontal2, onClick: onFlip, disabled: !canFlip },
    { id: "audio", key: "R", keys: "R", label: t("study.control.audio"), icon: Volume2, onClick: onAudio },
    { id: "skip", key: "S", keys: "S", label: t("study.control.skip"), icon: SkipForward, onClick: onSkip, directional: true },
    { id: "next", key: "→", keys: "ArrowRight", label: t("study.control.next"), icon: ChevronRight, onClick: onNext, directional: true },
    ...(onKnow && !direct ? [{ id: "know", label: t("study.control.know"), icon: Check, onClick: () => onKnow() }] : []),
    { id: "preview", label: t("study.control.preview"), icon: Eye, onClick: onPreview, pressed: preview },
  ];
  const grades = [
    { rating: 1, label: t("study.rating.again"), icon: RotateCcw },
    { rating: 2, label: t("study.rating.hard"), icon: Gauge },
    { rating: 3, label: t("study.rating.good"), icon: Check },
    { rating: 4, label: t("study.rating.easy"), icon: Zap },
  ] as const;
  return (
    <>
    {direct && onKnow && (
      <div className="mm-grades" role="group" aria-label={t("study.control.know")}>
        {grades.map((g) => (
          <button key={g.rating} id={`study-grade-${g.rating}`} type="button" data-rating={g.rating} onClick={() => onKnow(g.rating)}>
            <g.icon className="size-4" aria-hidden="true" />{g.label}
          </button>
        ))}
      </div>
    )}
    <div className="grid auto-cols-fr grid-flow-col gap-1 pb-2 [@media(max-height:500px)]:fixed [@media(max-height:500px)]:right-2 [@media(max-height:500px)]:top-24 [@media(max-height:500px)]:z-30 [@media(max-height:500px)]:w-16 [@media(max-height:500px)]:grid-flow-row" role="toolbar" aria-label={t("study.control.toolbar")}>
      {items.map((i) => (
        <button key={i.id} id={`study-${i.id}`} type="button" title={"key" in i ? `${i.label} (${i.key})` : i.label} aria-keyshortcuts={"keys" in i ? i.keys : undefined} onClick={i.onClick} disabled={"disabled" in i && i.disabled} aria-pressed={"pressed" in i ? i.pressed : undefined}
          className={cn("flex min-h-12 [@media(max-height:500px)]:min-h-10 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-border px-0.5 text-[10px] leading-tight active:bg-accent disabled:opacity-40", "pressed" in i && i.pressed && "bg-highlight/15 text-highlight")}>
          <i.icon className={cn("size-4", "directional" in i && i.directional && "rtl:-scale-x-100")} /><span className="max-w-full truncate">{i.label}</span>
        </button>
      ))}
    </div>
    </>
  );
}
