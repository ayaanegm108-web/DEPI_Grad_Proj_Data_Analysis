import React, { useEffect, useRef } from 'react';
import { Bell, MapPin, ShieldCheck, X, CheckCheck } from 'lucide-react';
import { CivicTicket, Language } from '../types';
import { useCityData } from '../context/CityDataContext';
import { getCitizenHomeStrings } from '../i18nCitizenHome';
import { localizeSeverity } from '../i18n';
import { ProximitySafetyRadarBanner } from './ProximitySafetyRadarBanner';

interface SafetyRadarNotificationPopoverProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onViewHazardOnMap: (ticket: CivicTicket) => void;
}

export const SafetyRadarNotificationPopover: React.FC<
  SafetyRadarNotificationPopoverProps
> = ({ open, language, onClose, onViewHazardOnMap }) => {
  const s = getCitizenHomeStrings(language);
  const isAr = language === 'ar';
  const panelRef = useRef<HTMLDivElement | null>(null);
  const {
    tickets,
    boroughs,
    notifications,
    unreadNotificationCount,
    markAllNotificationsRead,
    activeProximityHazard,
  } = useCityData();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        panelRef.current &&
        !panelRef.current.contains(target) &&
        !target?.closest('[data-radar-bell-trigger="true"]')
      ) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const boroughNameMap = Object.fromEntries(
    boroughs.map((b) => [b.id, isAr ? b.nameAr : b.name])
  );

  const nearbyActiveHazards = tickets
    .filter((tk) => tk.status !== 'Resolved' && (tk.severity === 'Critical' || tk.severity === 'High'))
    .slice(0, 4);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label={s.notifDrawerTitle}
      className="fixed top-[60px] end-3 sm:end-6 z-40 w-[min(94vw,520px)] max-h-[calc(100vh-80px)] rounded-2xl border border-slate-200 dark:border-slate-700/90 bg-white dark:bg-[#081526] text-[#0F172A] dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#06101E] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#0FAB7D]/15 text-[#059669] dark:text-[#0FAB7D] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
              {s.notifDrawerTitle}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {s.notifDrawerSubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {unreadNotificationCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              title={s.notifMarkAllRead}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{s.notifMarkAllRead}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label={s.notifCloseAria}
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body: Full 200m Proximity Safety Radar + Nearby NYC Alerts */}
      <div className="p-4 space-y-4 overflow-y-auto">
        <ProximitySafetyRadarBanner
          language={language}
          tickets={tickets}
          onViewHazardOnMap={(hazardTicket) => {
            onClose();
            onViewHazardOnMap(hazardTicket);
          }}
        />

        {/* Recent Alert Stream / Active NYC Priority Alerts */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-slate-200">
              {s.notifNearbyListTitle}
            </span>
            <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
              {activeProximityHazard
                ? `${Math.round(activeProximityHazard.distanceM)}m`
                : `${nearbyActiveHazards.length} NYC`}
            </span>
          </div>

          {notifications.length > 0 && (
            <div className="space-y-1.5">
              {notifications.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0A192E] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {item.subtitle}
                    </div>
                  </div>
                  {item.ticket && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onViewHazardOnMap(item.ticket!);
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0FAB7D]/15 text-[#059669] dark:text-[#0FAB7D] hover:bg-[#0FAB7D]/25 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{s.notifViewMapShort}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {nearbyActiveHazards.length === 0 ? (
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0A192E]/70 flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-[#0FAB7D] shrink-0" />
              <span>{s.notifAllClear}</span>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0A192E] overflow-hidden">
              {nearbyActiveHazards.map((tk) => (
                <div
                  key={tk.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular">
                      <span className="font-semibold text-[#0284C7] dark:text-[#38BDF8]">
                        {tk.id}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">
                        {boroughNameMap[tk.borough] ?? tk.borough}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        ·
                      </span>
                      <span
                        className={
                          tk.severity === 'Critical'
                            ? 'font-semibold text-red-600 dark:text-red-400'
                            : 'font-semibold text-amber-600 dark:text-amber-400'
                        }
                      >
                        {localizeSeverity(tk.severity, language)}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-white truncate mt-0.5">
                      {tk.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {tk.address}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewHazardOnMap(tk);
                    }}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-[#0FAB7D]/60 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3 h-3 text-[#0FAB7D]" />
                    <span>{s.notifViewMapShort}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
