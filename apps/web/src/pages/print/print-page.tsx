import {
  addDays,
  indexLogs,
  isLocalDate,
  isoWeek,
  startOfIsoWeek,
  todayInTimeZone,
} from '@weekly-habits/shared';
import { ArrowLeft, ChevronLeft, ChevronRight, FileDown, Printer } from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useMe } from '@/auth/session';
import { Avatar } from '@/components/avatar';
import { FormError } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Switch, Toggle } from '@/components/ui/controls';
import { useTracker } from '@/habits/queries';
import { downloadFile } from '@/lib/api';
import { errorMessage } from '@/lib/errors';
import { weekMonthLabel, WeeklySheet } from '@weekly-habits/print';
import '@weekly-habits/print/sheet.css';
import { useLocale, useT } from '@/i18n';

const A4_LANDSCAPE_PX = 1123; // 297mm at 96 dpi

/** Shrinks the A4 preview to the screen width; printing is unaffected. */
function usePreviewZoom() {
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    const update = () => setZoom(Math.min(1, (window.innerWidth - 32) / A4_LANDSCAPE_PX));
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return zoom;
}

export function PrintPage() {
  const me = useMe();
  const t = useT();
  const { locale } = useLocale();
  const [params, setParams] = useSearchParams();
  const today = todayInTimeZone(me.user.timezone);
  const requestedWeek = params.get('week');
  const monday = startOfIsoWeek(
    requestedWeek && isLocalDate(requestedWeek) ? requestedWeek : today,
  );
  const children = me.profiles.filter((p) => p.kind === 'CHILD');
  const defaultIds = (children.length ? children : me.profiles).map((p) => p.id);
  const selectedIds =
    params
      .get('profiles')
      ?.split(',')
      .filter((id) => me.profiles.some((p) => p.id === id)) ?? defaultIds;
  const filled = params.get('filled') === '1';
  const zoom = usePreviewZoom();

  const tracker = useTracker(monday, addDays(monday, 6));
  const logs = useMemo(() => indexLogs(tracker.data?.logs ?? []), [tracker.data]);
  const selected = me.profiles.filter((p) => selectedIds.includes(p.id));

  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const downloadPdf = async () => {
    setPdfError(null);
    setDownloading(true);
    try {
      const query = new URLSearchParams({
        week: monday,
        profileIds: selected.map((p) => p.id).join(','),
        filled: String(filled),
        locale,
      });
      await downloadFile(`/print/pdf?${query}`, 'calendar.pdf');
    } catch (e) {
      setPdfError(errorMessage(e));
    } finally {
      setDownloading(false);
    }
  };

  const update = (next: { week?: string; profiles?: string[]; filled?: boolean }) => {
    const p = new URLSearchParams(params);
    if (next.week) p.set('week', next.week);
    if (next.profiles) p.set('profiles', next.profiles.join(','));
    if (next.filled !== undefined) p.set('filled', next.filled ? '1' : '0');
    setParams(p, { replace: true });
  };

  useEffect(() => {
    const previous = document.title;
    document.title = t.print.documentTitle(isoWeek(monday).week);
    return () => {
      document.title = previous;
    };
  }, [monday, t]);

  return (
    <div className="sheet-root min-h-dvh bg-[#e7e7ea]">
      <div className="no-print sticky top-0 z-10 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Link
            to="/week"
            className="flex items-center gap-1 font-bold text-ink-soft hover:text-ink"
          >
            <ArrowLeft className="size-4" aria-hidden /> {t.print.back}
          </Link>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => update({ week: addDays(monday, -7) })}
              aria-label={t.tracking.previousWeek}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </Button>
            <span className="min-w-40 text-center font-bold">
              {t.print.weekShort(isoWeek(monday).week, weekMonthLabel(monday, locale))}
            </span>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => update({ week: addDays(monday, 7) })}
              aria-label={t.tracking.nextWeek}
            >
              <ChevronRight className="size-5" aria-hidden />
            </Button>
          </div>
          {me.profiles.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t.print.forWhom}>
              {me.profiles.map((p) => (
                <Toggle
                  key={p.id}
                  pressed={selectedIds.includes(p.id)}
                  onPressedChange={(on) =>
                    update({
                      profiles: on
                        ? [...selectedIds, p.id]
                        : selectedIds.filter((id) => id !== p.id),
                    })
                  }
                  className="h-10 pr-3 pl-1"
                >
                  <Avatar name={p.name} color={p.accentColor} size="sm" />
                  {p.name}
                </Toggle>
              ))}
            </div>
          )}
          <div className="w-64">
            <Switch
              checked={filled}
              onChange={(v) => update({ filled: v })}
              label={t.print.filled}
            />
          </div>
          <div className="ml-auto flex gap-2">
            <Button
              variant="secondary"
              onClick={() => void downloadPdf()}
              loading={downloading}
              disabled={selected.length === 0}
            >
              <FileDown className="size-5" aria-hidden /> {t.print.pdf}
            </Button>
            <Button
              onClick={() => window.print()}
              disabled={selected.length === 0 || tracker.isPending}
            >
              <Printer className="size-5" aria-hidden /> {t.print.print}
            </Button>
          </div>
        </div>
      </div>

      <div className="no-print mx-auto max-w-5xl px-4 pt-4">
        <FormError message={tracker.error ? errorMessage(tracker.error) : pdfError} />
        {selected.length === 0 && (
          <p className="text-center text-ink-soft">{t.print.chooseSomeone}</p>
        )}
      </div>

      <div
        className="sheets flex flex-col items-center gap-8 px-4 py-6"
        style={{ '--preview-zoom': zoom } as CSSProperties}
      >
        {!tracker.isPending &&
          selected.map((profile) => (
            <WeeklySheet
              key={profile.id}
              profile={profile}
              habits={tracker.data?.habits ?? []}
              logs={logs}
              monday={monday}
              filled={filled}
              locale={locale}
            />
          ))}
      </div>
    </div>
  );
}
