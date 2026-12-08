'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { SHOP_CATALOG } from '@/content/gamification/catalog';
import { SHOP_SLOTS, type ShopItem, type ShopSlot } from '@/content/types';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { SyncStatusPill } from '@/components/student/SyncStatusPill';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

interface EquippedConfig {
  outfit?: string;
  hat?: string;
  glasses?: string;
  furniture?: string;
  pet?: string;
  room_theme?: string;
}

interface ProgressResponse {
  studentName?: string;
  starsBalance?: number;
  streakDays?: number;
  streakFreezeAvailable?: boolean;
  ownedShopItemIds?: string[];
  avatarConfig?: Record<string, string | undefined>;
  roomConfig?: Record<string, string | undefined>;
}

const SLOT_META: Readonly<Record<ShopSlot, { labelEn: string; labelTr: string; emoji: string }>> = {
  outfit: { labelEn: 'Outfits', labelTr: 'Kıyafetler', emoji: '👗' },
  hat: { labelEn: 'Hats', labelTr: 'Şapkalar', emoji: '👒' },
  glasses: { labelEn: 'Glasses', labelTr: 'Gözlükler', emoji: '👓' },
  furniture: { labelEn: 'Furniture', labelTr: 'Mobilya', emoji: '🛋️' },
  pet: { labelEn: 'Room Pets', labelTr: 'Evcil Dostlar', emoji: '🐰' },
  room_theme: { labelEn: 'Room Themes', labelTr: 'Oda Temaları', emoji: '🌌' },
};

const ROOM_THEME_STYLES: Readonly<Record<string, { bg: string; wall: string; floor: string; accent: string }>> = {
  'theme-starry-attic': { bg: '#1e1b4b', wall: '#312e81', floor: '#4c1d95', accent: '#fde047' },
  'theme-sakura-garden': { bg: '#fff1f2', wall: '#ffe4e6', floor: '#fbcfe8', accent: '#f43f5e' },
  'theme-istanbul-terrace': { bg: '#e0f2fe', wall: '#bae6fd', floor: '#fed7aa', accent: '#0284c7' },
  'theme-cozy-library': { bg: '#fef3c7', wall: '#fde68a', floor: '#d97706', accent: '#92400e' },
  'theme-ocean-cove': { bg: '#cffafe', wall: '#a5f3fc', floor: '#67e8f9', accent: '#0e7490' },
};

const DEFAULT_THEME_STYLE = {
  bg: '#fdf4ff',
  wall: '#f5d0fe',
  floor: '#fde68a',
  accent: '#a855f7',
};

function findItemById(id: string | undefined): ShopItem | undefined {
  if (!id) return undefined;
  return SHOP_CATALOG.find((item) => item.id === id);
}

export default function PrizeShopPage() {
  const { turkishHelp } = useStudentPreferences();
  const [isDemo, setIsDemo] = useState(true);
  const [studentName, setStudentName] = useState<string | undefined>(undefined);
  const [stars, setStars] = useState(150);
  const [streakDays, setStreakDays] = useState(0);
  const [streakFreezeAvailable, setStreakFreezeAvailable] = useState(true);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(() => new Set());
  const [equipped, setEquipped] = useState<EquippedConfig>({});
  const [activeSlot, setActiveSlot] = useState<'all' | ShopSlot>('all');
  const [lunaMood, setLunaMood] = useState<LunaMood>('happy');
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/student/progress')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as ProgressResponse;
      })
      .then((data) => {
        if (cancelled || !data) return;
        setIsDemo(false);
        setStudentName(data.studentName);
        if (typeof data.starsBalance === 'number') setStars(data.starsBalance);
        if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);
        if (typeof data.streakFreezeAvailable === 'boolean') {
          setStreakFreezeAvailable(data.streakFreezeAvailable);
        }
        if (Array.isArray(data.ownedShopItemIds)) {
          setOwnedIds(new Set(data.ownedShopItemIds));
        }
        setEquipped({
          outfit: data.avatarConfig?.outfit,
          hat: data.avatarConfig?.hat,
          glasses: data.avatarConfig?.glasses,
          furniture: data.roomConfig?.furniture,
          pet: data.roomConfig?.pet,
          room_theme: data.roomConfig?.room_theme,
        });
      })
      .catch(() => {
        // Stay gracefully in demo mode
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (activeSlot === 'all') return SHOP_CATALOG;
    return SHOP_CATALOG.filter((item) => item.slot === activeSlot);
  }, [activeSlot]);

  const themeStyle =
    (equipped.room_theme ? ROOM_THEME_STYLES[equipped.room_theme] : undefined) ??
    DEFAULT_THEME_STYLE;

  const equippedOutfit = findItemById(equipped.outfit);
  const equippedHat = findItemById(equipped.hat);
  const equippedGlasses = findItemById(equipped.glasses);
  const equippedFurniture = findItemById(equipped.furniture);
  const equippedPet = findItemById(equipped.pet);
  const equippedTheme = findItemById(equipped.room_theme);

  const handleBuy = async (item: ShopItem) => {
    if (busyItemId) return;
    if (ownedIds.has(item.id)) return;
    if (stars < item.priceStars) {
      setLunaMood('thinking');
      setBannerMessage(
        turkishHelp
          ? `Bu eşya için ${item.priceStars - stars} yıldız daha gerekiyor! ⭐`
          : `You need ${item.priceStars - stars} more stars for ${item.nameEn}!`,
      );
      return;
    }

    setBusyItemId(item.id);
    setBannerMessage(null);
    try {
      if (isDemo) {
        setStars((prev) => prev - item.priceStars);
        setOwnedIds((prev) => new Set(prev).add(item.id));
        setLunaMood('celebrating');
        setBannerMessage(`Yay! You unlocked ${item.nameEn}! 🎉`);
        return;
      }

      const res = await fetch('/api/student/shop/buy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: item.id }),
      });

      if (res.status === 401) {
        setIsDemo(true);
        setStars((prev) => prev - item.priceStars);
        setOwnedIds((prev) => new Set(prev).add(item.id));
        setLunaMood('celebrating');
        setBannerMessage(`Demo unlocked ${item.nameEn}! 🎉`);
        return;
      }

      if (res.status === 409) {
        setOwnedIds((prev) => new Set(prev).add(item.id));
        setBannerMessage(`${item.nameEn} is already in your room!`);
        return;
      }

      if (!res.ok) {
        setLunaMood('thinking');
        setBannerMessage('Not enough stars yet — keep learning to earn more! ⭐');
        return;
      }

      const payload = (await res.json()) as { starsBalance?: number };
      if (typeof payload.starsBalance === 'number') {
        setStars(payload.starsBalance);
      } else {
        setStars((prev) => Math.max(0, prev - item.priceStars));
      }
      setOwnedIds((prev) => new Set(prev).add(item.id));
      setLunaMood('celebrating');
      setBannerMessage(`Yay! You bought ${item.nameEn}! Tap Equip to try it on! ✨`);
    } catch {
      setBannerMessage('Could not connect right now — please try again in a moment.');
    } finally {
      setBusyItemId(null);
    }
  };

  const handleEquip = async (item: ShopItem) => {
    if (busyItemId) return;
    const isCurrentlyEquipped = equipped[item.slot] === item.id;
    const nextEquipped: EquippedConfig = {
      ...equipped,
      [item.slot]: isCurrentlyEquipped ? undefined : item.id,
    };

    setBusyItemId(item.id);
    setEquipped(nextEquipped);
    setLunaMood(isCurrentlyEquipped ? 'happy' : 'cheering');

    try {
      if (!isDemo) {
        await fetch('/api/student/room', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            avatarConfig: {
              outfit: nextEquipped.outfit ?? null,
              hat: nextEquipped.hat ?? null,
              glasses: nextEquipped.glasses ?? null,
            },
            roomConfig: {
              furniture: nextEquipped.furniture ?? null,
              pet: nextEquipped.pet ?? null,
              room_theme: nextEquipped.room_theme ?? null,
            },
          }),
        });
      }
      setBannerMessage(
        isCurrentlyEquipped
          ? `Removed ${item.nameEn}.`
          : `Luna loves ${item.nameEn}! 💜`,
      );
    } catch {
      setBannerMessage('Saved locally for now.');
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <div className="min-h-screen">
      <StudentTopBar
        studentName={studentName}
        stars={stars}
        streakDays={streakDays}
        streakFreezeAvailable={streakFreezeAvailable}
        isDemo={isDemo}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-full border border-light-outline-variant bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface hover:border-light-primary"
            >
              ← Back to Home
            </Link>
            <h1 className="mt-2 font-headline text-headline-md text-light-on-surface sm:text-headline-lg">
              🛍️ Prize Shop &amp; Luna&apos;s Cozy Room
            </h1>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              Spend your earned stars to dress up Luna and decorate her room!
            </p>
            {turkishHelp ? (
              <p className="text-sm font-semibold text-rose-700">
                Kazandığın yıldızlarla Luna&apos;ya kıyafetler ve odasına tatlı eşyalar al!
              </p>
            ) : null}
          </div>
          <SyncStatusPill />
        </div>

        {/* Live SVG Cozy Room Stage */}
        <section className="mb-8 grid gap-6 rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-md lg:grid-cols-[1.25fr_1fr]">
          <div className="relative overflow-hidden rounded-2xl border-2 border-purple-100">
            <svg
              viewBox="0 0 600 320"
              className="h-64 w-full sm:h-72"
              role="img"
              aria-label="Luna's Cozy Room live preview"
            >
              {/* Room wall */}
              <rect x="0" y="0" width="600" height="225" fill={themeStyle.bg} />
              {/* Decorative wallpaper stripe */}
              <rect x="0" y="195" width="600" height="30" fill={themeStyle.wall} opacity="0.65" />
              {/* Cozy floor */}
              <rect x="0" y="225" width="600" height="95" fill={themeStyle.floor} />
              {/* Window with moon & stars */}
              <rect
                x="48"
                y="34"
                width="124"
                height="112"
                rx="16"
                fill="#0f172a"
                stroke="#ffffff"
                strokeWidth="6"
              />
              <circle cx="92" cy="76" r="18" fill="#fef08a" />
              <circle cx="101" cy="71" r="14" fill="#0f172a" />
              <circle cx="138" cy="64" r="3" fill="#ffffff" />
              <circle cx="148" cy="92" r="2.5" fill="#fde047" />
              <circle cx="80" cy="114" r="2.5" fill="#ffffff" />
              {/* Fairy lights */}
              <path
                d="M20 26 Q180 62 320 28 T580 34"
                fill="none"
                stroke={themeStyle.accent}
                strokeWidth="3"
                strokeDasharray="6 6"
              />
              {/* Rug */}
              <ellipse cx="300" cy="268" rx="165" ry="30" fill="#ffffff" opacity="0.72" />
              {/* Furniture badge on left */}
              {equippedFurniture ? (
                <g transform="translate(86, 175)">
                  <rect
                    x="-40"
                    y="-22"
                    width="80"
                    height="68"
                    rx="18"
                    fill="#ffffff"
                    opacity="0.92"
                    stroke={themeStyle.accent}
                    strokeWidth="3"
                  />
                  <text x="0" y="24" textAnchor="middle" fontSize="38">
                    {equippedFurniture.emoji ?? '🛋️'}
                  </text>
                </g>
              ) : null}
              {/* Pet badge on right */}
              {equippedPet ? (
                <g transform="translate(495, 226)">
                  <circle
                    cx="0"
                    cy="0"
                    r="38"
                    fill="#ffffff"
                    opacity="0.92"
                    stroke={themeStyle.accent}
                    strokeWidth="3"
                  />
                  <text x="0" y="14" textAnchor="middle" fontSize="38">
                    {equippedPet.emoji ?? '🐰'}
                  </text>
                </g>
              ) : null}
            </svg>

            {/* Centered Luna Mascot + Equipped Accessory Overlays */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end pb-4">
              <div className="relative flex flex-col items-center">
                {equippedHat ? (
                  <span
                    className="-mb-5 z-10 text-4xl drop-shadow-sm"
                    aria-label={`Equipped hat: ${equippedHat.nameEn}`}
                  >
                    {equippedHat.emoji ?? '👒'}
                  </span>
                ) : null}
                <div className="relative">
                  <LunaMascot mood={lunaMood} size={132} />
                  {equippedGlasses ? (
                    <span
                      className="absolute top-[38%] left-1/2 -translate-x-1/2 text-3xl drop-shadow-xs"
                      aria-label={`Equipped glasses: ${equippedGlasses.nameEn}`}
                    >
                      {equippedGlasses.emoji ?? '👓'}
                    </span>
                  ) : null}
                  {equippedOutfit ? (
                    <span
                      className="absolute -right-2 bottom-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-purple-200 bg-white text-xl shadow-sm"
                      aria-label={`Equipped outfit: ${equippedOutfit.nameEn}`}
                    >
                      {equippedOutfit.emoji ?? '👗'}
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4">
            <div>
              <h2 className="text-xl font-black text-purple-950">
                ✨ Luna&apos;s Look &amp; Room
              </h2>
              <p className="mt-1 text-sm font-semibold text-purple-700">
                {ownedIds.size} / {SHOP_CATALOG.length} items collected
              </p>

              <dl className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                {SHOP_SLOTS.map((slot) => {
                  const activeItem = findItemById(equipped[slot]);
                  return (
                    <div
                      key={slot}
                      className="rounded-2xl border border-purple-100 bg-purple-50/60 p-2.5"
                    >
                      <dt className="font-bold text-purple-600">
                        {SLOT_META[slot].emoji} {SLOT_META[slot].labelEn}
                      </dt>
                      <dd className="mt-0.5 truncate font-extrabold text-purple-950">
                        {activeItem ? `${activeItem.emoji ?? ''} ${activeItem.nameEn}` : 'Default'}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            {bannerMessage ? (
              <div
                role="status"
                className="rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-3 text-sm font-extrabold text-amber-950"
              >
                {bannerMessage}
              </div>
            ) : equippedTheme ? (
              <div className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-xs font-bold text-violet-900">
                Current Room Theme: {equippedTheme.emoji} {equippedTheme.nameEn}
              </div>
            ) : null}
          </div>
        </section>

        {/* Slot Filter Tabs */}
        <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Shop categories">
          <button
            type="button"
            role="tab"
            aria-selected={activeSlot === 'all'}
            onClick={() => setActiveSlot('all')}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition ${
              activeSlot === 'all'
                ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                : 'border-purple-200 bg-white text-purple-900 hover:bg-purple-50'
            }`}
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>All ({SHOP_CATALOG.length})</span>
          </button>

          {SHOP_SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              role="tab"
              aria-selected={activeSlot === slot}
              onClick={() => setActiveSlot(slot)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition ${
                activeSlot === slot
                  ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                  : 'border-purple-200 bg-white text-purple-900 hover:bg-purple-50'
              }`}
            >
              <span aria-hidden="true">{SLOT_META[slot].emoji}</span>
              <span>{turkishHelp ? SLOT_META[slot].labelTr : SLOT_META[slot].labelEn}</span>
            </button>
          ))}
        </div>

        {/* Shop Item Grid */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const isOwned = ownedIds.has(item.id);
            const isEquipped = equipped[item.slot] === item.id;
            const canAfford = stars >= item.priceStars;

            return (
              <article
                key={item.id}
                className={`flex flex-col justify-between rounded-3xl border-2 p-5 transition ${
                  isEquipped
                    ? 'border-emerald-400 bg-emerald-50/60 shadow-md'
                    : isOwned
                      ? 'border-purple-300 bg-white shadow-xs'
                      : 'border-purple-100 bg-white/95 hover:border-purple-300'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-3xl"
                      aria-hidden="true"
                    >
                      {item.emoji ?? SLOT_META[item.slot].emoji}
                    </span>
                    <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-800">
                      {SLOT_META[item.slot].labelEn}
                    </span>
                  </div>

                  <h3 className="mt-3 text-lg font-black text-purple-950">{item.nameEn}</h3>
                  {turkishHelp ? (
                    <p className="text-sm font-bold text-rose-700">{item.nameTr}</p>
                  ) : null}
                  {item.descriptionTr && turkishHelp ? (
                    <p className="mt-1 text-xs font-medium text-purple-700">
                      {item.descriptionTr}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-2">
                  {isOwned ? (
                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() => void handleEquip(item)}
                      className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                        isEquipped
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                      }`}
                    >
                      {isEquipped ? (
                        <>
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Equipped ✓</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          <span>Equip</span>
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() => void handleBuy(item)}
                      className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-extrabold transition ${
                        canAfford
                          ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-amber-950 shadow-xs hover:from-amber-500 hover:to-orange-600'
                          : 'border-2 border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100'
                      }`}
                    >
                      <Star className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>Buy · {item.priceStars}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
