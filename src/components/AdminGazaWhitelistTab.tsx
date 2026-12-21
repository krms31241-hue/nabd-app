import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  HeartHandshake,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import { useLanguage } from '../i18n/LanguageContext';
import type { ReliefOrgItem } from '../types/platform';
import {
  createReliefOrg,
  deleteReliefOrg,
  toggleReliefOrgActive,
  updateReliefOrg,
} from '../utils/platformEngine';

interface AdminGazaWhitelistTabProps {
  whitelist: ReliefOrgItem[];
  onChangeWhitelist: (nextList: ReliefOrgItem[]) => void;
}

export function AdminGazaWhitelistTab({
  whitelist,
  onChangeWhitelist,
}: AdminGazaWhitelistTabProps) {
  const { locale } = useLanguage();
  const copy = INITIATIVE_CONTENT[locale];

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [officialUrl, setOfficialUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setOfficialUrl('');
    setError(null);
  };

  const handleEdit = (org: ReliefOrgItem) => {
    setEditingId(org.id);
    setName(org.name);
    setDescription(org.description);
    setOfficialUrl(org.officialUrl);
    setError(null);
    setSavedNotice(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(null);

    if (editingId) {
      const res = updateReliefOrg(whitelist, editingId, {
        name,
        description,
        officialUrl,
      });
      if (res.error) {
        setError(copy.adminErrorMap[res.error] ?? res.error);
        return;
      }
      onChangeWhitelist(res.list);
      setSavedNotice(copy.adminSaveOrg);
      resetForm();
      return;
    }

    const res = createReliefOrg(whitelist, {
      name,
      description,
      officialUrl,
      enabled: true,
    });
    if (res.error) {
      setError(copy.adminErrorMap[res.error] ?? res.error);
      return;
    }
    onChangeWhitelist(res.list);
    setSavedNotice(copy.adminSaveOrg);
    resetForm();
  };

  return (
    <div className="space-y-5">
      {/* Header & Anti-fraud Notice */}
      <section className="rounded-2xl border border-emerald-500/25 bg-[#14161D] p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">{copy.adminWhitelistTitle}</h2>
          </div>
          <span className="rounded-md bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 tabular-nums">
            <bdi dir="ltr">{whitelist.filter((o) => o.enabled).length} / {whitelist.length}</bdi>
          </span>
        </div>
        <p className="text-xs text-slate-400">{copy.adminWhitelistSubtitle}</p>
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
          <p>{copy.adminAntiFraudWarning}</p>
        </div>
      </section>

      {/* Add / Edit Form */}
      <form
        noValidate
        onSubmit={handleSubmit}
        className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-4"
      >
        <h3 className="flex items-center gap-2 text-sm font-bold text-white">
          <Plus className="h-4 w-4 text-emerald-400" />
          <span>{editingId ? copy.adminEditOrg : copy.adminAddOrg}</span>
        </h3>

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200"
          >
            {error}
          </p>
        )}

        {savedNotice && (
          <p
            role="status"
            className="flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-3.5 py-2 text-xs text-emerald-200"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{savedNotice}</span>
          </p>
        )}

        <div className="grid gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="gaza-org-name" className="block text-xs font-semibold text-slate-300">
              {copy.adminNameLabel}
            </label>
            <input
              id="gaza-org-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder={copy.adminNamePlaceholder}
              className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="gaza-org-url" className="block text-xs font-semibold text-slate-300">
              {copy.adminUrlLabel}
            </label>
            <input
              id="gaza-org-url"
              type="url"
              dir="ltr"
              value={officialUrl}
              onChange={(e) => {
                setOfficialUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder={copy.adminUrlPlaceholder}
              className="h-10 w-full rounded-xl border border-white/15 bg-[#0B0C10] px-3 text-left font-mono text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="gaza-org-desc" className="block text-xs font-semibold text-slate-300">
            {copy.adminDescLabel}
          </label>
          <textarea
            id="gaza-org-desc"
            rows={2}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (error) setError(null);
            }}
            placeholder={copy.adminDescPlaceholder}
            className="w-full rounded-xl border border-white/15 bg-[#0B0C10] p-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-emerald-500 px-4 text-xs font-bold text-[#0B0C10] hover:bg-emerald-400"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{copy.adminSaveOrg}</span>
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="h-10 rounded-xl border border-white/15 px-4 text-xs font-semibold text-slate-300 hover:bg-white/5"
            >
              {copy.adminCancel}
            </button>
          )}
        </div>
      </form>

      {/* Whitelist Table / List */}
      <section className="rounded-2xl border border-white/10 bg-[#14161D] p-5 space-y-3">
        {whitelist.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">{copy.noActiveOrgs}</p>
        ) : (
          <ul className="divide-y divide-white/10">
            {whitelist.map((org) => (
              <li
                key={org.id}
                className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{org.name}</h4>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        org.enabled
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      {org.enabled ? copy.adminEnabledStatus : copy.adminDisabledStatus}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-400">{org.description}</p>
                  {/^https:\/\//i.test(org.officialUrl.trim()) && (
                    <a
                      href={org.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-sky-300 hover:underline"
                    >
                      <bdi dir="ltr">{org.officialUrl}</bdi>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChangeWhitelist(toggleReliefOrgActive(whitelist, org.id))}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      org.enabled
                        ? 'border border-amber-500/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        : 'border border-emerald-500/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                    }`}
                  >
                    {org.enabled ? copy.adminDisableBtn : copy.adminEnableBtn}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleEdit(org)}
                    aria-label={`${copy.adminEditOrg}: ${org.name}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>{copy.adminEditOrg}</span>
                  </button>

                  {confirmDeleteId === org.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onChangeWhitelist(deleteReliefOrg(whitelist, org.id));
                          setConfirmDeleteId(null);
                          if (editingId === org.id) resetForm();
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                      >
                        {copy.adminDeleteBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/5"
                      >
                        {copy.adminCancel}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(org.id)}
                      aria-label={`${copy.adminDeleteBtn}: ${org.name}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{copy.adminDeleteBtn}</span>
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
