import { useEffect, useRef, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';
import {
  Award, Briefcase, Camera, ChevronLeft, ChevronRight, Cloud, CloudDrizzle,
  CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun, type LucideIcon,
} from 'lucide-react';
import { content } from '../content/content';
import { fillTemplate } from '../os/copyTemplate';
import { useMotionDisabled } from '../os/motion';
import { isSameDay, monthGrid, shiftMonth, startOfDay, weekDays } from '../os/calendar';
import { loadBangkokWeather, type BangkokWeather, type WeatherConditionKey } from '../os/weather';
import { setFeedsScrollTarget, formatFeedDate } from '../apps/FeedsWindow';
import { setProjectsCardTarget } from '../apps/ProjectsWindow';
import type { AppId } from '../apps/registry';

const copy = content.copy.island;

const WEATHER_GLYPHS: Record<WeatherConditionKey, LucideIcon> = {
  clear: Sun,
  partlyCloudy: CloudSun,
  overcast: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  rainShowers: CloudRain,
  snow: CloudSnow,
  thunderstorm: CloudLightning,
  unknown: Cloud,
};

const fullDateFmt = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const monthYearFmt = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
const weekdayNarrowFmt = new Intl.DateTimeFormat('en', { weekday: 'narrow' });

/** Viewport-clamped panel geometry under the pill (pure, exported for reuse). */
export function islandPanelGeometry(pill: { left: number; right: number; bottom: number } | null, viewport: { width: number; height: number }) {
  const width = viewport.width < 640 ? viewport.width - 16 : Math.min(400, viewport.width - 16);
  const center = pill ? (pill.left + pill.right) / 2 : viewport.width / 2;
  const left = Math.min(Math.max(center - width / 2, 8), Math.max(8, viewport.width - width - 8));
  const top = pill ? pill.bottom + 8 : 44;
  const originX = Math.min(Math.max(center - left, 24), Math.max(24, width - 24));
  return { width: Math.max(width, 0), left, top, originX };
}

interface Props {
  now?: Date;
  onOpenApp: (id: AppId) => void;
  onClose: () => void;
  pillRef?: RefObject<HTMLElement | null>;
  panelRef?: RefObject<HTMLElement | null>;
}

type WeatherState =
  | { kind: 'loading' }
  | { kind: 'ready'; weather: BangkokWeather }
  | { kind: 'error' };

export function IslandPanel({ now = new Date(), onOpenApp, onClose, pillRef, panelRef }: Props) {
  const motionDisabled = useMotionDisabled();
  const today = startOfDay(now);
  const [selected, setSelected] = useState<Date>(today);
  const [expanded, setExpanded] = useState(false);
  const [view, setView] = useState(() => ({ year: now.getFullYear(), month: now.getMonth() }));
  const [weatherState, setWeatherState] = useState<WeatherState>({ kind: 'loading' });
  const [geometry, setGeometry] = useState(() => {
    const pill = pillRef?.current?.getBoundingClientRect() ?? null;
    return islandPanelGeometry(pill, { width: window.innerWidth || 1280, height: window.innerHeight || 800 });
  });
  const localPanelRef = useRef<HTMLElement | null>(null);
  const [adjustedTop, setAdjustedTop] = useState<number | null>(null);

  // Re-measure once mounted (pill rect + own height) and clamp vertically.
  useEffect(() => {
    const pill = pillRef?.current?.getBoundingClientRect() ?? null;
    const viewport = { width: window.innerWidth || 1280, height: window.innerHeight || 800 };
    const g = islandPanelGeometry(pill, viewport);
    setGeometry(g);
    const el = localPanelRef.current;
    if (el) {
      const h = el.offsetHeight;
      const maxTop = Math.max(44, viewport.height - h - 8);
      setAdjustedTop(Math.min(g.top, maxTop));
    }
    // Mount-only measurement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Weather: fetch on (first) open; module cache dedupes later opens.
  useEffect(() => {
    let cancelled = false;
    void loadBangkokWeather().then((w) => {
      if (cancelled) return;
      setWeatherState(w ? { kind: 'ready', weather: w } : { kind: 'error' });
    });
    return () => { cancelled = true; };
  }, []);

  const mergeRef = (el: HTMLElement | null) => {
    localPanelRef.current = el;
    if (panelRef) panelRef.current = el;
  };

  const launch = (appId: AppId, target?: { feedPostId?: string; projectId?: string }) => {
    onClose();
    if (target?.feedPostId) setFeedsScrollTarget(target.feedPostId);
    if (target?.projectId) setProjectsCardTarget(target.projectId);
    onOpenApp(appId);
  };

  const dayButtonClass = (isToday: boolean, inMonth = true) =>
    `flex min-h-10 min-w-0 flex-col items-center justify-center rounded-lg px-1 py-1 text-sm focus-visible:outline-2 focus-visible:outline-blue-500 ${
      isToday ? 'bg-blue-500 font-semibold text-white' : 'hover:bg-black/5 dark:hover:bg-white/10'
    } ${inMonth ? '' : 'opacity-40'}`;

  const renderDayButton = (date: Date, inMonth: boolean, showWeekday: boolean) => (
    <button
      key={date.toISOString()}
      type="button"
      aria-label={fullDateFmt.format(date)}
      aria-pressed={isSameDay(date, selected)}
      onClick={() => setSelected(date)}
      className={dayButtonClass(isSameDay(date, today), inMonth)}
    >
      {showWeekday && <span aria-hidden="true" className="text-[11px] font-medium opacity-70">{weekdayNarrowFmt.format(date)}</span>}
      <span>{date.getDate()}</span>
    </button>
  );

  const feedActivities = [...content.feedPosts].slice(-3).reverse();
  const experienceActivity = content.experience.experience[0];
  const projectActivities = content.projects.slice(0, 2);
  const Glyph = weatherState.kind === 'ready' ? WEATHER_GLYPHS[weatherState.weather.conditionKey] : CloudSun;

  return (
    <motion.section
      ref={mergeRef}
      role="dialog"
      aria-label={copy.panelLabel}
      tabIndex={-1}
      data-motion-disabled={motionDisabled ? 'true' : 'false'}
      initial={motionDisabled ? { opacity: 1 } : { opacity: 0, scale: 0.92, y: -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={motionDisabled ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 28 }}
      style={{
        left: geometry.left,
        top: adjustedTop ?? geometry.top,
        width: geometry.width,
        transformOrigin: `${geometry.originX}px top`,
      }}
      className="glass-window fixed z-[96] max-h-[calc(100dvh-56px)] overflow-y-auto rounded-3xl p-4 text-neutral-800 shadow-2xl dark:text-neutral-100"
    >
      {/* Calendar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">{copy.calendarHeading}</h3>
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
            className="min-h-10 rounded-full px-3 text-xs font-medium hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
          >
            {expanded ? copy.collapseCalendarLabel : copy.expandCalendarLabel}
          </button>
        </div>
        {!expanded ? (
          <>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={copy.calendarHeading}>
              {weekDays(today).map((date) => renderDayButton(date, true, true))}
            </div>
            <p className="text-sm font-medium">{fullDateFmt.format(selected)}</p>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label={copy.previousMonthLabel}
                onClick={() => setView((v) => shiftMonth(v.year, v.month, -1))}
                className="flex min-h-10 min-w-10 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
              >
                <ChevronLeft aria-hidden="true" className="h-5 w-5" />
              </button>
              <h3 className="text-sm font-semibold">{monthYearFmt.format(new Date(view.year, view.month, 1))}</h3>
              <button
                type="button"
                aria-label={copy.nextMonthLabel}
                onClick={() => setView((v) => shiftMonth(v.year, v.month, 1))}
                className="flex min-h-10 min-w-10 items-center justify-center rounded-full hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
              >
                <ChevronRight aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium opacity-70">
              {weekDays(today).map((date, i) => <span key={i}>{weekdayNarrowFmt.format(date)}</span>)}
            </div>
            <div className="grid grid-cols-7 gap-1" role="group" aria-label={monthYearFmt.format(new Date(view.year, view.month, 1))}>
              {monthGrid(view.year, view.month, today).map((cell) => renderDayButton(cell.date, cell.inMonth, false))}
            </div>
            <p className="text-sm font-medium">{fullDateFmt.format(selected)}</p>
          </>
        )}
      </div>

      {/* Weather (Bangkok, fixed coordinates; placeholder on failure) */}
      <div className="mt-4 border-t border-black/10 pt-3 dark:border-white/15">
        <h3 className="text-sm font-semibold">{copy.weatherHeading}</h3>
        {weatherState.kind === 'loading' && (
          <div role="status" aria-label={copy.weatherLoading} className="mt-2 flex items-center gap-3">
            <span className="sr-only">{copy.weatherLoading}</span>
            <div aria-hidden="true" className={`h-10 w-10 rounded-full bg-neutral-300/60 dark:bg-neutral-600/50 ${motionDisabled ? '' : 'animate-pulse'}`} />
            <div aria-hidden="true" className="flex-1 space-y-2">
              <div className={`h-4 w-1/3 rounded bg-neutral-300/60 dark:bg-neutral-600/50 ${motionDisabled ? '' : 'animate-pulse'}`} />
              <div className={`h-3 w-1/2 rounded bg-neutral-300/60 dark:bg-neutral-600/50 ${motionDisabled ? '' : 'animate-pulse'}`} />
            </div>
          </div>
        )}
        {weatherState.kind === 'ready' && (
          <div className="mt-1 flex items-center gap-3">
            <Glyph aria-hidden="true" className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <p className="text-2xl font-semibold leading-tight">{weatherState.weather.temperatureC}°</p>
              <p className="text-sm">{copy.weatherCodes[weatherState.weather.conditionKey]}</p>
              <p className="text-xs opacity-70">
                {fillTemplate(copy.weatherHigh, { temp: `${weatherState.weather.hiC}°` })}{' '}
                {fillTemplate(copy.weatherLow, { temp: `${weatherState.weather.loC}°` })}
              </p>
            </div>
          </div>
        )}
        {weatherState.kind === 'error' && (
          <div className="mt-1 flex items-center gap-3">
            <CloudSun aria-hidden="true" className="h-10 w-10 shrink-0" />
            <div className="min-w-0">
              <p className="text-2xl font-semibold leading-tight">{copy.weatherPlaceholderTemp}</p>
              <p className="text-sm">{copy.weatherPlaceholderCondition}</p>
              <p className="text-xs opacity-70">
                {fillTemplate(copy.weatherHigh, { temp: copy.weatherPlaceholderHigh })}{' '}
                {fillTemplate(copy.weatherLow, { temp: copy.weatherPlaceholderLow })}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Activities (derived from content at render) */}
      <div className="mt-4 border-t border-black/10 pt-3 dark:border-white/15">
        <h3 className="text-sm font-semibold">{copy.activitiesHeading}</h3>
        <div className="mt-2 flex flex-col gap-1">
          {feedActivities.map((post) => {
            const subject = post.caption.trim() || formatFeedDate(post.date);
            return (
              <button
                key={post.id}
                type="button"
                aria-label={fillTemplate(copy.activityFeedLabel, { title: subject })}
                onClick={() => launch('feeds', { feedPostId: post.id })}
                className="flex min-h-10 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
              >
                <Camera aria-hidden="true" className="h-5 w-5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{subject}</span>
                  <span className="block text-xs opacity-70">{formatFeedDate(post.date)}</span>
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
              </button>
            );
          })}
          {experienceActivity && (
            <button
              type="button"
              aria-label={fillTemplate(copy.activityExperienceLabel, { title: experienceActivity.role })}
              onClick={() => launch('experience')}
              className="flex min-h-10 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
            >
              <Award aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{experienceActivity.role}</span>
                <span className="block text-xs opacity-70">{experienceActivity.organization} · {experienceActivity.period}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
            </button>
          )}
          {projectActivities.map((project) => (
            <button
              key={project.id}
              type="button"
              aria-label={fillTemplate(copy.activityProjectLabel, { title: project.title })}
              onClick={() => launch('projects', { projectId: project.id })}
              className="flex min-h-10 w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-blue-500 dark:hover:bg-white/10"
            >
              <Briefcase aria-hidden="true" className="h-5 w-5 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{project.title}</span>
                <span className="block truncate text-xs opacity-70">{project.technologies.join(', ')}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-60" />
            </button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
