import React, { useEffect } from 'react';
import {
  Building2,
  Check,
  ChevronRight,
  Database,
  Languages,
  Moon,
  Palette,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import {
  AccentTheme,
  AppRole,
  FontPreset,
  FontScale,
  PageId,
  ThemeSettings,
  UserProfile,
} from '../types';
import {
  getFirebaseAuthStrings,
  getUiStrings,
  getWorkspaceShellStrings,
  isRtlLanguage,
  NYC_LANGUAGES,
  TRANSLATIONS,
} from '../i18n';
import { useFirebase } from '../context/FirebaseContext';
import { CitizenAvatar } from './CitizenAvatar';
import { ProfilePageTab } from '../pages/AccountCopilotPage';

interface SettingsDrawerProps {
  open: boolean;
  activeRole: AppRole;
  profile: UserProfile;
  theme: ThemeSettings;
  onClose: () => void;
  onChangeRole: (role: AppRole, targetPage?: PageId) => void;
  onUpdateTheme: (patch: Partial<ThemeSettings>) => void;
  onOpenProfile: (tab?: ProfilePageTab) => void;
}

const ACCENT_OPTIONS: Array<{
  id: AccentTheme;
  label: string;
  labelAr: string;
  swatch: string;
}> = [
  { id: 'emerald', label: 'Pulse Emerald', labelAr: 'زمردي حيوي', swatch: '#10B981' },
  { id: 'cobalt', label: 'Civic Cobalt', labelAr: 'أزرق مدني', swatch: '#1D4ED8' },
  { id: 'teal', label: 'Municipal Teal', labelAr: 'فيروزي بلدي', swatch: '#0F766E' },
  { id: 'amber', label: 'Transit Amber', labelAr: 'كهرماني مروري', swatch: '#B45309' },
  { id: 'crimson', label: 'FDNY Crimson', labelAr: 'قرمزي للطوارئ', swatch: '#B91C1C' },
];

const FONT_PRESETS: Array<{
  id: FontPreset;
  label: string;
  labelAr: string;
  detail: string;
  detailAr: string;
}> = [
  {
    id: 'institutional',
    label: 'Institutional Sans',
    labelAr: 'خط مؤسسي قياسي',
    detail: 'Plus Jakarta Sans + Public Sans',
    detailAr: 'خط واضح ومريح للتقارير الرسمية',
  },
  {
    id: 'modern',
    label: 'Civic Geometric',
    labelAr: 'خط هندسي حديث',
    detail: 'Manrope + DM Sans',
    detailAr: 'خط عصري للوحات التحكم التفاعلية',
  },
  {
    id: 'editorial',
    label: 'Archival Editorial',
    labelAr: 'خط تحريري أرشيفي',
    detail: 'Outfit + Source Serif 4',
    detailAr: 'خط كلاسيكي للقراءة المطوّلة والأبحاث',
  },
];

const FONT_SCALES: Array<{ id: FontScale; label: string }> = [
  { id: 'standard', label: '100%' },
  { id: 'comfortable', label: '106%' },
  { id: 'large', label: '112%' },
];

const ROLE_OPTIONS: Array<{
  id: AppRole;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'citizen', icon: Shield },
  { id: 'official', icon: Building2 },
  { id: 'researcher', icon: Database },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  open,
  activeRole,
  profile,
  theme,
  onClose,
  onChangeRole,
  onUpdateTheme,
  onOpenProfile,
}) => {
  const t = TRANSLATIONS[theme.language];
  const ui = getUiStrings(theme.language);
  const authStrings = getFirebaseAuthStrings(theme.language);
  const shell = getWorkspaceShellStrings(theme.language);
  const isRtl = isRtlLanguage(theme.language);

  const { user: firebaseUser } = useFirebase();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const displayName =
    firebaseUser?.displayName ||
    profile.fullName ||
    (firebaseUser ? firebaseUser.email?.split('@')[0] : null) ||
    shell.guestExplorerName;

  const displayEmail =
    profile.email || firebaseUser?.email || shell.guestExplorerSubtitle;

  const getRoleTitle = (roleId: AppRole): string => {
    if (roleId === 'citizen') return shell.roleCitizenTitle;
    if (roleId === 'official') return shell.roleOfficialTitle;
    return shell.roleResearcherTitle;
  };

  return (
    <div
      className={`fixed inset-0 z-50 transition-opacity duration-200 ${
        open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!open}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Slide-Over Panel anchored to logical end (Right in LTR, Left in RTL) */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={shell.settingsDrawerTitle}
        className={`absolute inset-y-0 end-0 w-[min(400px,94vw)] flex flex-col bg-white dark:bg-[#0F1624] text-[#0F172A] dark:text-[#F1F5F9] border-s border-slate-200 dark:border-slate-800 shadow-2xl transition-transform duration-200 ease-out ${
          open ? 'translate-x-0' : isRtl ? '-translate-x-full' : 'translate-x-full'
        }`}
      >
        {/* Drawer Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#0F172A] dark:text-white truncate">
              {shell.settingsBtnLabel}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
              {shell.settingsDrawerSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={shell.closeSettingsAria}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6">
          {/* ==================== 1. PROFILE ACCESS ==================== */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {shell.sectionProfileAccount}
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {firebaseUser ? authStrings.cloudSyncedBadge : authStrings.guestDemoBadge}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProfile('details');
              }}
              className="w-full flex items-center gap-3.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#131C30] hover:bg-slate-100 dark:hover:bg-slate-800/90 transition-colors text-start cursor-pointer"
            >
              <CitizenAvatar
                avatar={profile.avatar}
                avatarDataUrl={profile.avatarDataUrl}
                avatarPresetId={profile.avatarPresetId}
                fullName={displayName}
                size="md"
                className="!w-11 !h-11 shrink-0"
              />

              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#0F172A] dark:text-white truncate">
                  {displayName}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {displayEmail}
                </div>
                <div className="text-[11px] font-medium text-[#059669] dark:text-[#10B981] truncate mt-0.5">
                  {shell.openProfileCardHint}
                </div>
              </div>

              <ChevronRight
                className={`w-4 h-4 text-slate-400 shrink-0 ${
                  isRtl ? 'rotate-180' : ''
                }`}
              />
            </button>
          </section>

          {/* ==================== 2. APPEARANCE, THEME, FONT & LANGUAGE ==================== */}
          <section className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5" />
              <span>{shell.sectionAppearanceLanguage}</span>
            </h3>

            {/* Language Selector */}
            <div className="space-y-1.5">
              <label
                htmlFor="settings-drawer-language"
                className="text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              >
                <Languages className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                <span>{shell.languageSettingLabel}</span>
              </label>
              <select
                id="settings-drawer-language"
                value={theme.language}
                onChange={(e) =>
                  onUpdateTheme({
                    language: e.target.value as ThemeSettings['language'],
                  })
                }
                className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] text-[#0F172A] dark:text-white"
              >
                {NYC_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName} — {lang.englishName}
                  </option>
                ))}
              </select>
            </div>

            {/* Light / Dark Mode Segmented Toggle */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {shell.appearanceSettingLabel}
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1221] border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => onUpdateTheme({ darkMode: false })}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    !theme.darkMode
                      ? 'bg-white text-[#0F172A] shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <span>{t.lightMode}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateTheme({ darkMode: true })}
                  className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    theme.darkMode
                      ? 'bg-[#172136] text-white shadow-xs font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>{t.darkMode}</span>
                </button>
              </div>
            </div>

            {/* Color Theme (Accent Palette) */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {ui.accentPalette}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateTheme({ accent: opt.id })}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      theme.accent === opt.id
                        ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-sm shrink-0"
                        style={{ backgroundColor: opt.swatch }}
                      />
                      <span className="truncate">
                        {isRtl ? opt.labelAr : opt.label}
                      </span>
                    </span>
                    {theme.accent === opt.id && (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Settings (Typography Pairing) */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {ui.typographyPairing}
              </div>
              <div className="space-y-1.5">
                {FONT_PRESETS.map((fp) => (
                  <button
                    key={fp.id}
                    type="button"
                    onClick={() => onUpdateTheme({ fontPreset: fp.id })}
                    className={`w-full text-start px-3 py-2 rounded-lg border transition-colors cursor-pointer ${
                      theme.fontPreset === fp.id
                        ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800 text-[#0F172A] dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="text-xs font-semibold">
                      {isRtl ? fp.labelAr : fp.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {isRtl ? fp.detailAr : fp.detail}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Reading Scale */}
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {ui.readingScale}
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-[#0B1221] rounded-lg border border-slate-200 dark:border-slate-800">
                {FONT_SCALES.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => onUpdateTheme({ fontScale: sc.id })}
                    className={`py-1.5 text-xs font-mono-tabular font-medium rounded-md transition-colors cursor-pointer ${
                      theme.fontScale === sc.id
                        ? 'bg-white dark:bg-[#172136] text-[#0F172A] dark:text-white shadow-xs font-semibold'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ==================== 3. ROLE SELECTION ==================== */}
          <section className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5 pb-2">
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {shell.sectionWorkspace}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                {shell.demoRoleSwitcherHint}
              </p>
            </div>

            <div className="space-y-1.5">
              {ROLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isCurrent = activeRole === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChangeRole(opt.id);
                      onClose();
                    }}
                    aria-pressed={isCurrent}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-start transition-colors cursor-pointer ${
                      isCurrent
                        ? 'border-emerald-500/50 bg-emerald-500/10 text-[#0F172A] dark:text-white font-semibold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isCurrent
                            ? 'text-[#059669] dark:text-[#10B981]'
                            : 'text-slate-400'
                        }`}
                      />
                      <span className="text-xs truncate">{getRoleTitle(opt.id)}</span>
                    </span>
                    {isCurrent && (
                      <Check className="w-4 h-4 text-[#059669] dark:text-[#10B981] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
