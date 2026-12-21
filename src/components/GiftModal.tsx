import { useState } from 'react';
import { Coins, Gift, HeartHandshake, Sparkles, X } from 'lucide-react';
import { GIFT_CATALOG, GIFT_TIERS } from '../data/seedData';
import { INITIATIVE_CONTENT } from '../i18n/initiativeContent';
import { useLanguage } from '../i18n/LanguageContext';
import type { GiftItem, GiftTierId } from '../types/social';
import { calculateGiftSplit } from '../utils/socialEngine';
import { CreatorAgreementInlineLine } from './CreatorAgreementModal';
import { GiftArtwork } from './GiftArtwork';
import { FreeLaunchBanner } from './PalestineInitiativeCard';

interface GiftModalProps {
  isOpen: boolean;
  recipientName: string;
  contextLabel: string;
  viewerCoins: number;
  canClaimDaily: boolean;
  onClose: () => void;
  onSendGift: (gift: GiftItem) => string | undefined;
  onClaimDaily: () => void;
  onOpenCheckout: () => void;
  freeLaunchMode?: boolean;
  onOpenInitiative?: () => void;
  onOpenAgreement?: () => void;
}

export function GiftModal({
  isOpen,
  recipientName,
  contextLabel,
  viewerCoins,
  canClaimDaily,
  onClose,
  onSendGift,
  onClaimDaily,
  onOpenCheckout,
  freeLaunchMode = false,
  onOpenInitiative,
  onOpenAgreement,
}: GiftModalProps) {
  const { locale } = useLanguage();
  const initCopy = INITIATIVE_CONTENT[locale];
  const [selectedTierId, setSelectedTierId] = useState<GiftTierId>('starter');
  const [selectedGiftId, setSelectedGiftId] = useState<string>(GIFT_CATALOG[0].id);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeTier =
    GIFT_TIERS.find((t) => t.id === selectedTierId) ?? GIFT_TIERS[0];
  const tierGifts = GIFT_CATALOG.filter((g) => g.tierId === activeTier.id);
  const selectedGift =
    GIFT_CATALOG.find((g) => g.id === selectedGiftId) ?? tierGifts[0] ?? GIFT_CATALOG[0];
  const split = calculateGiftSplit(selectedGift.coins);
  const selectedEgp = (
    selectedGift.egpValue ?? Math.round(selectedGift.coins / 2)
  ).toLocaleString('en-US');

  const handleSelectTier = (tierId: GiftTierId) => {
    setSelectedTierId(tierId);
    const firstInTier = GIFT_CATALOG.find((g) => g.tierId === tierId);
    if (firstInTier) {
      setSelectedGiftId(firstInTier.id);
    }
    setError(null);
  };

  const handleSend = () => {
    const err = onSendGift(selectedGift);
    if (err) {
      setError(err);
      setReceipt(null);
      return;
    }
    setError(null);
    if (freeLaunchMode) {
      setReceipt(
        `تم إرسال ${selectedGift.name} (${selectedGift.coins.toLocaleString('en-US')} ${initCopy.freeLaunchPointsUnit}) مجاناً إلى ${recipientName} دون أي رسوم أو خصم نقدي.`
      );
      return;
    }
    setReceipt(
      `تم إرسال ${selectedGift.name} (${selectedEgp} ج.م): نصيب المبدع ${split.creatorShare.toLocaleString('en-US')} عملة (70% من الصافي بعد الرسوم) و${split.platformFee.toLocaleString('en-US')} عملة (30% للمنصة) إلى ${recipientName}.`
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إرسال دعم للمبدع"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
    >
      <div className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/10 bg-[#14161D] p-6 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-[#FF2D55]" />
            <div>
              <h2 className="text-base font-bold text-white">دعم {recipientName}</h2>
              <p className="text-xs text-slate-400">{contextLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الهدايا"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {freeLaunchMode ? (
          <FreeLaunchBanner />
        ) : (
          <div className="space-y-2">
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-emerald-300">
                  70% للمبدع / 30% صافي للمنصة بعد الرسوم
                </p>
                <p className="text-[11px] text-slate-300">
                  تُحتسب النسبة من الصافي القابل للتوزيع بعد خصم رسوم الدفع والتحويل وأي استردادات مؤكدة.
                </p>
              </div>
              <div className="shrink-0 text-left">
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 tabular-nums">
                  <Coins className="h-4 w-4" />
                  {viewerCoins.toLocaleString('en-US')}
                </span>
              </div>
            </div>
            {onOpenAgreement && (
              <CreatorAgreementInlineLine onOpenAgreement={onOpenAgreement} />
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {canClaimDaily && !freeLaunchMode && (
            <button
              type="button"
              onClick={() => {
                onClaimDaily();
                setError(null);
              }}
              className="flex flex-1 items-center justify-between rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/15"
            >
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-amber-300" />
                مكافأة يومية
              </span>
              <span>+100 عملة</span>
            </button>
          )}
          {!freeLaunchMode && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCheckout();
              }}
              className="flex flex-1 items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/15"
            >
              <span className="flex items-center gap-1.5">
                <Coins className="h-4 w-4 text-emerald-300" />
                شحن رصيد
              </span>
              <span className="text-[11px] text-emerald-300">10 ج.م حتى 50,000 ج.م</span>
            </button>
          )}
        </div>

        {/* Tier Tabs */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="فئات الهدايا">
            {GIFT_TIERS.map((tier) => {
              const active = tier.id === activeTier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectTier(tier.id)}
                  className={`shrink-0 rounded-xl border px-3 py-2 text-right transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#FF2D55] bg-[#FF2D55]/15 text-white'
                      : 'border-white/10 bg-[#0B0C10] text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="block text-xs font-bold">{tier.label}</span>
                  {!freeLaunchMode && (
                    <span className="block text-[10px] text-slate-400 tabular-nums">
                      {tier.rangeLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-slate-400">
            مستوى التفاعل:{' '}
            <strong className="text-slate-200">{activeTier.animationLabel}</strong>
          </p>

          {/* Gift Selector */}
          <div
            className={`grid gap-2.5 ${
              tierGifts.length === 4 ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-3'
            }`}
          >
            {tierGifts.map((gift) => {
              const active = gift.id === selectedGift.id;
              const gSplit = calculateGiftSplit(gift.coins);
              const gEgp = (gift.egpValue ?? Math.round(gift.coins / 2)).toLocaleString('en-US');
              return (
                <button
                  key={gift.id}
                  type="button"
                  onClick={() => {
                    setSelectedGiftId(gift.id);
                    setError(null);
                  }}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-right transition-colors ${
                    active
                      ? 'border-[#FF2D55] bg-[#FF2D55]/15'
                      : 'border-white/10 bg-[#0B0C10] hover:border-white/25'
                  }`}
                >
                  <GiftArtwork shape={gift.shape} className="h-14 w-14 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-white">{gift.name}</p>
                    <p className="mt-0.5 text-xs font-semibold text-amber-300 tabular-nums">
                      {freeLaunchMode
                        ? `${gift.coins.toLocaleString('en-US')} ${initCopy.freeLaunchPointsUnit}`
                        : `${gEgp} ج.م · ${gift.coins.toLocaleString('en-US')} عملة`}
                    </p>
                    {!freeLaunchMode && (
                      <p className="mt-0.5 text-[10px] text-emerald-400 tabular-nums">
                        للمبدع: {gSplit.creatorShare.toLocaleString('en-US')}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Breakdown summary */}
        {freeLaunchMode ? (
          <div className="rounded-xl border border-sky-500/20 bg-[#0B0C10] px-4 py-2.5 text-xs text-sky-200">
            {initCopy.freeLaunchGiftsLabel}
          </div>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0B0C10] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">
              للمبدع (70% صافي):{' '}
              <strong className="text-emerald-400 tabular-nums">
                {split.creatorShare.toLocaleString('en-US')}
              </strong>
            </span>
            <span className="text-slate-400">
              للمنصة (30% صافي بعد الرسوم):{' '}
              <strong className="text-slate-200 tabular-nums">
                {split.platformFee.toLocaleString('en-US')}
              </strong>
            </span>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        {receipt && (
          <p role="status" className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300">
            {receipt}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {onOpenInitiative ? (
            <button
              type="button"
              onClick={onOpenInitiative}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300/90 hover:text-emerald-200 hover:underline"
            >
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
              <span>{initCopy.compactLinkLabel}</span>
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-white/10 px-4 text-xs font-medium text-slate-300 hover:bg-white/5"
            >
              {initCopy.closeBtn}
            </button>
            <button
              type="button"
              onClick={handleSend}
              className="h-11 rounded-xl bg-[#FF2D55] px-6 text-xs font-semibold text-white hover:bg-[#e6264b]"
            >
              {freeLaunchMode
                ? `${initCopy.freeLaunchSendBtn} · ${selectedGift.name}`
                : `إرسال ${selectedGift.name} (${selectedEgp} ج.م)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
