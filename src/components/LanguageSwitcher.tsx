import { Globe } from 'lucide-react';
import { LOCALES, type LocaleId } from '../i18n/translations';
import { useLanguage } from '../i18n/LanguageContext';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useLanguage();

  if (compact) {
    return (
      <div className="relative flex items-center">
        <Globe className="pointer-events-none h-3.5 w-3.5 text-slate-300 absolute start-2" />
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as LocaleId)}
          aria-label={t('changeLanguage')}
          className="h-8 appearance-none rounded-lg border border-white/15 bg-black/50 ps-7 pe-2 text-[11px] font-bold text-white backdrop-blur-sm focus:border-[#FF2D55] focus:outline-none cursor-pointer"
        >
          {LOCALES.map((item) => (
            <option key={item.id} value={item.id} className="bg-[#14161D] text-white">
              {item.shortLabel}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#14161D] px-2.5 py-1.5">
      <span className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
        <Globe className="h-3.5 w-3.5 text-[#FF2D55]" />
        <span>{t('language')}</span>
      </span>
      <select
        value={locale}
        onChange={(e) => setLocale(e.target.value as LocaleId)}
        aria-label={t('changeLanguage')}
        className="h-7 rounded-lg border border-white/10 bg-[#0B0C10] px-2 text-[11px] font-semibold text-white focus:border-[#FF2D55] focus:outline-none cursor-pointer"
      >
        {LOCALES.map((item) => (
          <option key={item.id} value={item.id}>
            {item.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
}
