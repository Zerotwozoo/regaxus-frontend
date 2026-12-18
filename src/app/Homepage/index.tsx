'use client';

import Image, { type StaticImageData } from 'next/image';
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  CircleHelp,
  Crown,
  Dices,
  Flame,
  Gamepad2,
  Gift,
  Heart,
  Home,
  Search,
  ShieldCheck,
  Sparkles,
  Spade,
  Star,
  X,
  Wallet,
} from 'lucide-react';

import {
  featured,
  hotGames,
  liveGames,
  newReleases,
} from './SearchNShowcase/seedData';
import Banner1 from '@/assets/images/banners/banner1.png';
import Banner2 from '@/assets/images/banners/banner2.png';
import Banner3 from '@/assets/images/banners/banner3.png';
import Banner4 from '@/assets/images/banners/banner4.png';
import Banner5 from '@/assets/images/banners/banner5.png';

type Game = {
  id: string;
  name: string;
  image: StaticImageData | string;
  group: string;
  collectionLabel: string;
  source: 'preview' | 'codejackpot';
  gameId?: string;
  slug?: string;
  provider?: string;
  launchable?: boolean;
  releaseDate?: string;
  rtp?: number;
  freeRounds?: boolean;
  badge?: string;
};

const collections = [
  {
    id: 'featured',
    title: 'Pilihan untukmu',
    eyebrow: 'DIPILIH KHUSUS',
    icon: Star,
    games: featured.data,
    names: ['Dragon Age', 'Grand Baron', 'Wolf Mania', 'Luck Magic', 'Wild 8', 'Hottest 666', 'Lucky Wild Cat', 'Wild Flames'],
    badge: 'Pilihan',
  },
  {
    id: 'new',
    title: 'Game terbaru',
    eyebrow: 'BARU DI REGA88',
    icon: Sparkles,
    games: newReleases.data,
    names: ['Ways of the Gauls', 'First of Olympians', 'Jackpot Lab', 'Cinderella', 'Ultra Disco', 'Great Ocean', 'Piedra del Sol', "Pirate's Legacy"],
    badge: 'Baru',
  },
  {
    id: 'hot',
    title: 'Lagi ramai dimainkan',
    eyebrow: 'FAVORIT MEMBER',
    icon: Flame,
    games: hotGames.data,
    names: ['Ice Number One', 'Wood Luck', 'The Incredible Xu Fu Hero', 'Across the Universe Keno', 'Hot Fruit X15', 'Reel El Dorado', 'Fruit Madness', 'Riot 3 Ultimate'],
    badge: 'Populer',
  },
  {
    id: 'other',
    title: 'Pilihan game lainnya',
    eyebrow: 'JELAJAHI LEBIH BANYAK',
    icon: Dices,
    games: liveGames.data,
    names: ['Keep the Vault', 'Coin of Ra', 'Rise of Triton', 'Super Golden Dragon', 'Hot Shot', 'Rage of the Witcher', 'Incas of Wealth', 'Kensei Blades'],
    badge: 'Pilihan',
  },
] as const;

const games: Game[] = collections.flatMap(collection =>
  collection.games.slice(0, 8).map((image, index) => ({
    id: `${collection.id}-${index}`,
    name: collection.names[index],
    image,
    group: collection.id,
    collectionLabel: collection.title,
    source: 'preview',
    badge: collection.badge,
  })),
);

function parseCodejackpotGames(payload: unknown): Game[] {
  if (!Array.isArray(payload)) {
    throw new Error('Format katalog Codejackpot tidak sesuai dokumentasi.');
  }

  return payload.flatMap((item): Game[] => {
    if (
      typeof item !== 'object' ||
      item === null ||
      !('gameId' in item) ||
      typeof item.gameId !== 'string' ||
      !('slug' in item) ||
      typeof item.slug !== 'string' ||
      !('name' in item) ||
      typeof item.name !== 'string' ||
      !('provider' in item) ||
      typeof item.provider !== 'string' ||
      !('providerName' in item) ||
      typeof item.providerName !== 'string' ||
      !('image' in item) ||
      typeof item.image !== 'string' ||
      !('enabled' in item) ||
      typeof item.enabled !== 'boolean'
    ) {
      throw new Error('Data game Codejackpot tidak lengkap atau formatnya tidak sesuai.');
    }

    if (!item.enabled) return [];

    let imageUrl: URL;
    try {
      imageUrl = new URL(item.image);
    } catch {
      throw new Error(`URL gambar game "${item.name}" tidak valid.`);
    }

    if (imageUrl.protocol !== 'https:' && imageUrl.protocol !== 'http:') {
      throw new Error(`URL gambar game "${item.name}" harus menggunakan HTTP atau HTTPS.`);
    }

    return [{
      id: `codejackpot-${item.gameId}`,
      gameId: item.gameId,
      slug: item.slug,
      name: item.name,
      image: item.image,
      provider: item.provider,
      group: item.provider === 'pplive' ? 'live' : 'other',
      collectionLabel: item.providerName,
      source: 'codejackpot',
      launchable: true,
      ...(typeof item.releaseDate === 'string' ? { releaseDate: item.releaseDate } : {}),
      ...(typeof item.rtp === 'number' ? { rtp: item.rtp } : {}),
      ...(typeof item.freeRounds === 'boolean' && item.freeRounds ? { badge: 'Free rounds' } : {}),
      ...(item.provider === 'pplive' ? { badge: 'Live · standar' } : {}),
    }];
  });
}

const slides = [
  { image: Banner1, eyebrow: 'SETIAP HARI ADA KEJUTAN', title: 'Putaran baru, peluang baru', text: 'Temukan game favoritmu dan nikmati pengalaman bermain yang seru.', cta: 'Jelajahi game', target: 'games' },
  { image: Banner2, eyebrow: 'PILIHAN MEMBER', title: 'Saatnya coba yang berbeda', text: 'Banyak pilihan permainan, satu tempat untuk bersenang-senang.', cta: 'Lihat pilihan', target: 'games' },
  { image: Banner3, eyebrow: 'TEMUKAN FAVORITMU', title: 'Ada game untuk setiap suasana', text: 'Jelajahi berbagai koleksi dan temukan pilihan yang cocok untukmu.', cta: 'Lihat semua', target: 'games' },
  { image: Banner4, eyebrow: 'PENGALAMAN REGA88', title: 'Main nyaman, kapan saja', text: 'Jelajahi koleksi game dengan tampilan yang nyaman di berbagai perangkat.', cta: 'Mulai jelajah', target: 'games' },
  { image: Banner5, eyebrow: 'SELALU ADA YANG BARU', title: 'Buka dunia permainanmu', text: 'Ikuti rilisan terbaru dan temukan keseruan berikutnya.', cta: 'Game terbaru', target: 'games' },
];

function getGuestPlayerId(): string {
  const storageKey = 'rega88-codejackpot-player-id';
  const savedId = window.localStorage.getItem(storageKey);
  if (savedId) return `rega88-${savedId}`;

  const playerId = window.crypto.randomUUID();
  window.localStorage.setItem(storageKey, playerId);
  return `rega88-${playerId}`;
}

function getLaunchUrl(payload: unknown): string {
  if (typeof payload !== 'object' || payload === null || !('code' in payload)) {
    throw new Error('Respons launch Codejackpot tidak sesuai format.');
  }

  if (payload.code !== 0) {
    const code = typeof payload.code === 'number' ? payload.code : 'unknown';
    throw new Error(`Codejackpot menolak peluncuran game (kode ${code}).`);
  }

  if (
    !('data' in payload) ||
    typeof payload.data !== 'object' ||
    payload.data === null ||
    !('Url' in payload.data) ||
    typeof payload.data.Url !== 'string'
  ) {
    throw new Error('Respons launch Codejackpot tidak menyertakan URL game.');
  }

  let url: URL;
  try {
    url = new URL(payload.data.Url);
  } catch {
    throw new Error('URL game dari Codejackpot tidak valid.');
  }

  if (url.protocol !== 'https:') {
    throw new Error('URL game Codejackpot harus menggunakan HTTPS.');
  }

  return url.href;
}

function getApiError(payload: unknown, status: number): string {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'error' in payload &&
    typeof payload.error === 'string'
  ) {
    return payload.error;
  }

  return `Permintaan Codejackpot gagal (HTTP ${status}).`;
}

const categories = [
  { id: 'all', label: 'Semua game', icon: Gamepad2 },
  { id: 'featured', label: 'Unggulan', icon: Star },
  { id: 'new', label: 'Game baru', icon: Sparkles },
  { id: 'hot', label: 'Populer', icon: Flame },
  { id: 'other', label: 'Lainnya', icon: Dices },
  { id: 'live', label: 'Live casino', icon: Spade },
  { id: 'favorites', label: 'Favoritku', icon: Heart },
] as const;

type CategoryId = (typeof categories)[number]['id'];
type Modal = 'login' | 'register' | 'deposit' | 'responsible' | 'notifications' | null;
type PlayerSession = { id: string; email?: string };
type WalletBalance = { balance: number; currency: string };

function Logo({ small = false }: { small?: boolean }) {
  return (
    <a href="#" className={`group flex items-center gap-2.5 ${small ? '' : 'min-w-fit'}`} aria-label="rega88 beranda">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-amber-600 text-[#201606] shadow-[0_8px_24px_rgba(239,179,73,.18)]">
        <Crown size={22} strokeWidth={2.5} />
      </span>
      <span className="text-[22px] font-black tracking-[-1.2px] text-white">
        rega<span className="text-amber-400">88</span>
      </span>
    </a>
  );
}

function GameCard({
  game,
  isFavorite,
  onFavorite,
  onPlay,
}: {
  game: Game;
  isFavorite: boolean;
  onFavorite: () => void;
  onPlay: () => void;
}) {
  return (
    <article className="group min-w-0">
      <div className="relative aspect-[1.08/1] overflow-hidden rounded-2xl border border-white/[.07] bg-[#17191d]">
        <Image
          src={game.image}
          alt={game.name}
          fill
          unoptimized={typeof game.image === 'string'}
          sizes="(max-width: 640px) 42vw, (max-width: 1024px) 25vw, 190px"
          className="object-cover transition duration-500 group-hover:scale-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20 opacity-70 transition group-hover:opacity-100" />
        {game.badge && (
          <span className="absolute top-2.5 left-2.5 rounded-md bg-black/55 px-2 py-1 text-[9px] font-extrabold tracking-[.12em] text-amber-200 backdrop-blur-md">
            {game.badge.toUpperCase()}
          </span>
        )}
        <button
          type="button"
          onClick={onFavorite}
          aria-label={isFavorite ? `Hapus ${game.name} dari favorit` : `Tambah ${game.name} ke favorit`}
          aria-pressed={isFavorite}
          className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/45 text-white/75 backdrop-blur transition hover:scale-105 hover:text-rose-300"
        >
          <Heart size={15} fill={isFavorite ? 'currentColor' : 'none'} className={isFavorite ? 'text-rose-400' : ''} />
        </button>
        <button
          type="button"
          onClick={onPlay}
          className="absolute inset-x-2.5 bottom-2.5 translate-y-2 rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-[#17120a] opacity-0 shadow-lg transition duration-200 hover:bg-amber-300 group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100"
        >
          Lihat game
        </button>
      </div>
      <div className="px-0.5 pt-2.5">
        <h3 className="truncate text-[12px] font-bold text-white/90">{game.name}</h3>
        <p className="mt-0.5 truncate text-[10px] text-white/40">{game.collectionLabel}</p>
      </div>
    </article>
  );
}

function Overlay({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-[440px] rounded-3xl border border-white/10 bg-[#17191d] p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-4 right-4 rounded-full p-2 text-white/55 transition hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>
        {children}
      </section>
    </div>
  );
}

const Homepage = () => {
  const [activeCategory, setActiveCategory] = useState<CategoryId>('all');
  const [catalogGames, setCatalogGames] = useState<Game[]>(games);
  const [catalogMode, setCatalogMode] = useState<'loading' | 'preview' | 'api'>('loading');
  const [catalogCredential, setCatalogCredential] = useState<'sandbox' | 'standard' | null>(null);
  const [catalogLaunchMode, setCatalogLaunchMode] = useState<'demo' | 'real' | 'locked' | null>(null);
  const [catalogError, setCatalogError] = useState('');
  const [search, setSearch] = useState('');
  const [slide, setSlide] = useState(0);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoritesReady, setFavoritesReady] = useState(false);
  const [modal, setModal] = useState<Modal>(null);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [toast, setToast] = useState('');
  const [player, setPlayer] = useState<PlayerSession | null>(null);
  const [walletBalance, setWalletBalance] = useState<WalletBalance | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [launching, setLaunching] = useState(false);
  const [launchError, setLaunchError] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('rega88-favorites');
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setFavorites(parsed.filter((id): id is string => typeof id === 'string'));
        }
      }
    } catch {
      setFavorites([]);
    } finally {
      setFavoritesReady(true);
    }
  }, []);

  useEffect(() => {
    if (favoritesReady) {
      window.localStorage.setItem('rega88-favorites', JSON.stringify(favorites));
    }
  }, [favorites, favoritesReady]);

  useEffect(() => {
    const timer = window.setInterval(() => setSlide(current => (current + 1) % slides.length), 7000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return null;
        const result: unknown = await response.json();
        return typeof result === 'object' && result !== null && 'player' in result
          ? (result.player as PlayerSession)
          : null;
      })
      .then(async session => {
        if (!active || !session) return;
        setPlayer(session);
        const response = await fetch('/api/wallet', { cache: 'no-store' });
        if (response.ok) {
          setWalletBalance((await response.json()) as WalletBalance);
        }
      })
      .catch(() => {
        if (active) setPlayer(null);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadCatalog = async () => {
      try {
        const response = await fetch('/api/codejackpot/games', { cache: 'no-store' });
        const payload: unknown = await response.json();

        if (!response.ok) {
          throw new Error(getApiError(payload, response.status));
        }

        const liveGames = parseCodejackpotGames(payload);
        if (active) {
          setCatalogGames(liveGames);
          setCatalogMode('api');
          const credential = response.headers.get('X-Codejackpot-Credential');
          setCatalogCredential(credential === 'sandbox' ? 'sandbox' : 'standard');
          const launchMode = response.headers.get('X-Codejackpot-Launch-Mode');
          setCatalogLaunchMode(
            launchMode === 'demo' || launchMode === 'real' ? launchMode : 'locked',
          );
          setCatalogError('');
          setActiveCategory('all');
        }
      } catch (error) {
        if (active) {
          setCatalogMode('preview');
          setCatalogCredential(null);
          setCatalogLaunchMode(null);
          setCatalogError(
            error instanceof Error ? error.message : 'Katalog Codejackpot tidak dapat dimuat.',
          );
        }
      }
    };

    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const categoryOptions = catalogMode === 'api'
    ? categories.filter(({ id }) =>
        id === 'all' ||
        id === 'other' ||
        id === 'favorites' ||
        (id === 'live' && catalogGames.some(game => game.group === 'live')),
      )
    : categories.filter(({ id }) => id !== 'live');

  const matchingGames = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('id');
    return catalogGames.filter(game => {
      const categoryMatches =
        activeCategory === 'all' ||
        (activeCategory === 'favorites' ? favorites.includes(game.id) : game.group === activeCategory);
      const searchMatches =
        !term ||
        game.name.toLocaleLowerCase('id').includes(term) ||
        game.provider?.toLocaleLowerCase('id').includes(term) ||
        game.slug?.toLocaleLowerCase('id').includes(term);
      return categoryMatches && searchMatches;
    });
  }, [activeCategory, catalogGames, favorites, search]);

  const visibleCollections = useMemo(() => {
    if (catalogMode !== 'preview' || activeCategory !== 'all') return [];
    return collections
      .map(collection => ({
        ...collection,
        games: matchingGames.filter(game => game.group === collection.id),
      }))
      .filter(collection => collection.games.length > 0);
  }, [activeCategory, catalogMode, matchingGames]);

  const chooseCategory = (category: CategoryId) => {
    setActiveCategory(category);
    document.getElementById('games')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const toggleFavorite = (gameId: string) => {
    setFavorites(current => {
      const updated = current.includes(gameId)
        ? current.filter(id => id !== gameId)
        : [...current, gameId];
      window.localStorage.setItem('rega88-favorites', JSON.stringify(updated));
      return updated;
    });
  };

  const notify = (message: string) => setToast(message);

  const submitAccountForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (modal !== 'login' && modal !== 'register') return;

    setAuthLoading(true);
    setAuthError('');
    const form = new FormData(event.currentTarget);
    const isRegistration = modal === 'register';

    try {
      const response = await fetch(`/api/auth/${isRegistration ? 'register' : 'login'}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
          ...(isRegistration ? { username: form.get('username') } : {}),
        }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) throw new Error(getApiError(payload, response.status));

      if (
        isRegistration &&
        typeof payload === 'object' &&
        payload !== null &&
        'requiresEmailConfirmation' in payload &&
        payload.requiresEmailConfirmation === true
      ) {
        setModal(null);
        notify('Akun dibuat. Periksa email untuk verifikasi sebelum masuk.');
        return;
      }

      const sessionResponse = await fetch('/api/auth/me', { cache: 'no-store' });
      const sessionPayload: unknown = await sessionResponse.json();
      if (
        !sessionResponse.ok ||
        typeof sessionPayload !== 'object' ||
        sessionPayload === null ||
        !('player' in sessionPayload) ||
        typeof sessionPayload.player !== 'object' ||
        sessionPayload.player === null ||
        !('id' in sessionPayload.player) ||
        typeof sessionPayload.player.id !== 'string'
      ) {
        throw new Error('Sesi akun belum aktif. Periksa verifikasi email lalu masuk kembali.');
      }

      const currentPlayer: PlayerSession = {
        id: sessionPayload.player.id,
        ...('email' in sessionPayload.player && typeof sessionPayload.player.email === 'string'
          ? { email: sessionPayload.player.email }
          : {}),
      };
      setPlayer(currentPlayer);
      setModal(null);

      const walletResponse = await fetch('/api/wallet', { cache: 'no-store' });
      if (walletResponse.ok) {
        setWalletBalance((await walletResponse.json()) as WalletBalance);
      } else {
        setWalletBalance(null);
      }
      notify(isRegistration ? 'Akun berhasil dibuat.' : 'Berhasil masuk.');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Akun tidak dapat diproses.');
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    const response = await fetch('/api/auth/logout', { method: 'POST' });
    if (!response.ok) {
      notify('Tidak dapat keluar dari akun.');
      return;
    }
    setPlayer(null);
    setWalletBalance(null);
    notify('Berhasil keluar.');
  };

  const launchSelectedGame = async () => {
    if (!selectedGame || selectedGame.source !== 'codejackpot' || !selectedGame.gameId || launching) {
      return;
    }

    if (!selectedGame.launchable) {
      setLaunchError('Game live hanya bisa diluncurkan dengan credential standard.');
      return;
    }

    const gameWindow = window.open('about:blank', '_blank');
    if (!gameWindow) {
      setLaunchError('Izinkan pop-up untuk membuka game di tab baru.');
      return;
    }

    gameWindow.opener = null;
    setLaunching(true);
    setLaunchError('');

    try {
      const response = await fetch('/api/codejackpot/launch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameId: selectedGame.gameId,
          ...(catalogCredential === 'sandbox' ? { userId: getGuestPlayerId() } : {}),
          platform: window.matchMedia('(max-width: 767px)').matches ? 'mobile' : 'desktop',
          language: 'en',
        }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getApiError(payload, response.status));
      }

      gameWindow.location.replace(getLaunchUrl(payload));
      setSelectedGame(null);
    } catch (error) {
      gameWindow.close();
      setLaunchError(error instanceof Error ? error.message : 'Game tidak dapat diluncurkan.');
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101114] text-white selection:bg-amber-300/30">
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-56 left-[42%] h-[460px] w-[660px] rounded-full bg-amber-500/[.055] blur-[120px]" />
        <div className="absolute top-[980px] -right-52 h-[420px] w-[420px] rounded-full bg-emerald-500/[.035] blur-[120px]" />
      </div>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[238px] flex-col border-r border-white/[.06] bg-[#131417] px-5 pt-7 md:flex">
        <Logo />
        <div className="mt-10">
          <p className="mb-3 px-3 text-[10px] font-bold tracking-[.18em] text-white/30">MENU UTAMA</p>
          <nav aria-label="Navigasi utama" className="space-y-1">
            {categoryOptions.map(({ id, label, icon: Icon }) => (
              <button
                type="button"
                key={id}
                onClick={() => chooseCategory(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-[13px] font-semibold transition ${
                  activeCategory === id
                    ? 'bg-amber-400/[.12] text-amber-300'
                    : 'text-white/55 hover:bg-white/[.045] hover:text-white'
                }`}
              >
                <Icon size={17} strokeWidth={1.8} />
                {label}
                {id === 'favorites' && favorites.length > 0 && (
                  <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px]">{favorites.length}</span>
                )}
              </button>
            ))}
          </nav>
        </div>
        <div className="mt-8 rounded-2xl border border-amber-300/10 bg-gradient-to-br from-amber-300/[.12] to-amber-900/[.07] p-4">
          <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-300/15 text-amber-300">
            <Gift size={18} />
          </div>
          <p className="text-sm font-bold">Jelajahi promo</p>
          <p className="mt-1 text-[11px] leading-5 text-white/45">Temukan kabar dan penawaran terbaru dari rega88.</p>
          <button
            type="button"
            onClick={() => setModal('register')}
            className="mt-3 flex items-center gap-1 text-[11px] font-bold text-amber-300 hover:text-amber-200"
          >
            Lihat selengkapnya <ChevronRight size={14} />
          </button>
        </div>
        <div className="mt-auto pb-6">
          <button
            type="button"
            onClick={() => setModal('responsible')}
            className="flex items-center gap-2 px-3 py-2 text-[11px] text-white/40 transition hover:text-white/80"
          >
            <ShieldCheck size={15} /> Bermain dengan bijak
          </button>
          <p className="px-3 pt-2 text-[10px] text-white/25">rega88 · 18+</p>
        </div>
      </aside>

      <div className="relative z-10 md:ml-[238px]">
        <header className="sticky top-0 z-30 border-b border-white/[.06] bg-[#101114]/90 backdrop-blur-xl">
          <div className="mx-auto flex h-[76px] max-w-[1460px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
            <div className="flex items-center gap-3 md:hidden">
              <Logo small />
            </div>
            <div className="hidden text-[12px] font-medium text-white/45 md:block">Temukan keseruanmu di rega88</div>
            <div className="ml-auto flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setModal('deposit')}
                className="hidden items-center gap-2 rounded-xl border border-white/[.08] px-3 py-2.5 text-xs font-bold text-white/65 transition hover:border-amber-300/30 hover:text-amber-200 sm:flex"
              >
                <Wallet size={15} /> Deposit
              </button>
              <button
                type="button"
                onClick={() => setModal('notifications')}
                aria-label="Notifikasi"
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-white/[.07] text-white/60 transition hover:border-white/15 hover:bg-white/[.04] hover:text-white"
              >
                <Bell size={17} />
                <span className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-amber-400" />
              </button>
              {player ? (
                <>
                  <span className="hidden max-w-[190px] truncate text-xs text-white/60 sm:block">
                    {walletBalance
                      ? `${walletBalance.currency} ${walletBalance.balance.toLocaleString('id-ID')}`
                      : player.email}
                  </span>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="rounded-xl px-3 py-2.5 text-xs font-bold text-white/65 transition hover:bg-white/[.05] hover:text-white"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setModal('login');
                    }}
                    className="rounded-xl px-3 py-2.5 text-xs font-bold text-white/65 transition hover:bg-white/[.05] hover:text-white sm:px-4"
                  >
                    Masuk
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setModal('register');
                    }}
                    className="rounded-xl bg-gradient-to-r from-amber-300 to-amber-500 px-4 py-2.5 text-xs font-extrabold text-[#1c1509] shadow-[0_4px_18px_rgba(234,177,73,.15)] transition hover:brightness-110 sm:px-5"
                  >
                    Daftar
                  </button>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1460px] px-4 pt-5 pb-24 sm:px-7 sm:pt-8 lg:px-10 lg:pb-10">
          <section aria-label="Sorotan rega88" className="relative overflow-hidden rounded-[26px] border border-white/[.07] bg-[#211d17]">
            <div className="absolute inset-0">
              <Image
                src={slides[slide].image}
                alt=""
                fill
                priority
                sizes="(max-width: 768px) 100vw, 1200px"
                className="object-cover opacity-65 transition-opacity duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#101114]/95 via-[#101114]/65 to-[#101114]/5" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101114]/40 to-transparent" />
            </div>
            <div className="relative flex min-h-[310px] items-center px-6 py-10 sm:min-h-[365px] sm:px-10 lg:min-h-[400px] lg:px-14">
              <div className="max-w-[510px]">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/20 bg-black/25 px-3 py-1.5 text-[9px] font-extrabold tracking-[.18em] text-amber-200 backdrop-blur">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300" />
                  {slides[slide].eyebrow}
                </div>
                <h1 className="max-w-[470px] text-[34px] leading-[1.1] font-black tracking-[-1.8px] text-white sm:text-[44px] lg:text-[54px]">
                  {slides[slide].title}
                </h1>
                <p className="mt-4 max-w-[390px] text-[13px] leading-6 text-white/65 sm:text-sm">
                  {slides[slide].text}
                </p>
                <button
                  type="button"
                  onClick={() => document.getElementById(slides[slide].target)?.scrollIntoView({ behavior: 'smooth' })}
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-xs font-extrabold text-[#18130b] transition hover:gap-3 hover:bg-amber-300"
                >
                  {slides[slide].cta} <ArrowRight size={15} />
                </button>
              </div>
              <div className="absolute right-5 bottom-5 flex items-center gap-2 sm:right-8 sm:bottom-8">
                <button
                  type="button"
                  onClick={() => setSlide(current => (current - 1 + slides.length) % slides.length)}
                  aria-label="Banner sebelumnya"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur transition hover:bg-white/15"
                >
                  <ArrowLeft size={15} />
                </button>
                {slides.map((item, index) => (
                  <button
                    type="button"
                    key={item.eyebrow}
                    onClick={() => setSlide(index)}
                    aria-label={`Buka banner ${index + 1}`}
                    aria-current={slide === index}
                    className={`h-1.5 rounded-full transition-all ${slide === index ? 'w-7 bg-amber-300' : 'w-1.5 bg-white/45 hover:bg-white/75'}`}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => setSlide(current => (current + 1) % slides.length)}
                  aria-label="Banner berikutnya"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white backdrop-blur transition hover:bg-white/15"
                >
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </section>

          <section aria-label="Keunggulan rega88" className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              { icon: ShieldCheck, title: 'Bermain lebih nyaman', copy: 'Kontrol dan informasi yang jelas' },
              { icon: Sparkles, title: 'Banyak pilihan', copy: 'Temukan koleksi game favoritmu' },
              { icon: Gamepad2, title: 'Tampilan responsif', copy: 'Nyaman dibuka di berbagai perangkat' },
              { icon: CircleHelp, title: 'Butuh bantuan?', copy: 'Pusat bantuan selalu mudah dijangkau' },
            ].map(({ icon: Icon, title, copy }) => (
              <div key={title} className="flex items-center gap-3 rounded-2xl border border-white/[.055] bg-white/[.025] px-3 py-3.5 sm:px-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-300/[.09] text-amber-300">
                  <Icon size={17} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold text-white/85 sm:text-xs">{title}</p>
                  <p className="mt-1 truncate text-[9px] text-white/40 sm:text-[10px]">{copy}</p>
                </div>
              </div>
            ))}
          </section>

          <section id="games" className="scroll-mt-24 pt-10">
            <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-1.5 text-[9px] font-extrabold tracking-[.2em] text-amber-300/80">PILIHAN PERMAINAN</p>
                <h2 className="text-2xl font-extrabold tracking-[-.7px] text-white sm:text-[28px]">Temukan keseruanmu</h2>
                <p className="mt-1.5 text-xs text-white/40">Jelajahi koleksi game dan pilih yang paling kamu suka.</p>
                <p role="status" aria-live="polite" className="mt-2 text-[10px] text-white/35">
                  {catalogMode === 'loading'
                    ? 'Menghubungkan katalog Codejackpot…'
                    : catalogMode === 'api'
                      ? `${catalogGames.length} game aktif dari Codejackpot · credential ${catalogCredential ?? 'akun'}`
                      : `Mode pratinjau lokal · katalog Codejackpot belum terhubung${catalogError ? `: ${catalogError}` : ''}`}
                </p>
              </div>
              <label className="flex h-11 w-full items-center gap-2.5 rounded-xl border border-white/[.08] bg-white/[.03] px-3.5 transition focus-within:border-amber-300/40 sm:max-w-[270px]">
                <Search size={16} className="shrink-0 text-white/40" />
                <input
                  ref={searchRef}
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Cari game..."
                  aria-label="Cari game"
                  className="w-full bg-transparent text-xs text-white outline-none placeholder:text-white/35"
                />
                {search && (
                  <button type="button" aria-label="Hapus pencarian" onClick={() => setSearch('')} className="text-white/40 hover:text-white">
                    <X size={14} />
                  </button>
                )}
              </label>
            </div>

            <div className="no-scrollbar mb-7 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Kategori game">
              {categoryOptions.map(({ id, label, icon: Icon }) => (
                <button
                  type="button"
                  key={id}
                  role="tab"
                  aria-selected={activeCategory === id}
                  onClick={() => setActiveCategory(id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[11px] font-bold transition sm:px-4 ${
                    activeCategory === id
                      ? 'border-amber-300/25 bg-amber-300/[.12] text-amber-200'
                      : 'border-white/[.07] bg-white/[.025] text-white/55 hover:border-white/15 hover:text-white/90'
                  }`}
                >
                  <Icon size={14} /> {label}
                  {id === 'favorites' && favorites.length > 0 && <span className="text-[9px] text-amber-200">{favorites.length}</span>}
                </button>
              ))}
            </div>

            {catalogMode === 'preview' && activeCategory === 'all' && !search.trim() ? (
              <div className="space-y-9">
                {visibleCollections.map(collection => {
                  const SectionIcon = collection.icon;
                  return (
                    <section key={collection.id} aria-labelledby={`${collection.id}-heading`}>
                      <div className="mb-4 flex items-end justify-between">
                        <div>
                          <p className="mb-1 text-[9px] font-bold tracking-[.16em] text-white/35">{collection.eyebrow}</p>
                          <h3 id={`${collection.id}-heading`} className="flex items-center gap-2 text-[16px] font-extrabold text-white sm:text-lg">
                            <SectionIcon size={17} className="text-amber-300" /> {collection.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => chooseCategory(collection.id)}
                          className="flex items-center gap-1 text-[10px] font-bold text-white/45 transition hover:text-amber-300"
                        >
                          Lihat semua <ChevronRight size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8">
                        {collection.games.map(game => (
                          <GameCard
                            key={game.id}
                            game={game}
                            isFavorite={favorites.includes(game.id)}
                            onFavorite={() => toggleFavorite(game.id)}
                            onPlay={() => setSelectedGame(game)}
                          />
                        ))}
                      </div>
                    </section>
                  );
                })}
              </div>
            ) : matchingGames.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8">
                {matchingGames.map(game => (
                  <GameCard
                    key={game.id}
                    game={game}
                    isFavorite={favorites.includes(game.id)}
                    onFavorite={() => toggleFavorite(game.id)}
                    onPlay={() => setSelectedGame(game)}
                  />
                ))}
              </div>
            ) : (
              <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[.02] px-5 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[.05] text-white/40">
                  {activeCategory === 'favorites' ? <Heart size={20} /> : <Search size={20} />}
                </div>
                <h3 className="text-sm font-bold text-white/80">
                  {activeCategory === 'favorites' ? 'Belum ada game favorit' : 'Game tidak ditemukan'}
                </h3>
                <p className="mt-2 max-w-[290px] text-xs leading-5 text-white/40">
                  {activeCategory === 'favorites'
                    ? 'Tekan ikon hati pada game untuk menyimpannya di sini.'
                    : 'Coba kata kunci lain atau pilih kategori yang berbeda.'}
                </p>
                {(search || activeCategory === 'favorites') && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setActiveCategory('all');
                    }}
                    className="mt-4 text-xs font-bold text-amber-300 hover:text-amber-200"
                  >
                    Jelajahi semua game
                  </button>
                )}
              </div>
            )}
          </section>

          <section className="mt-12 overflow-hidden rounded-3xl border border-white/[.07] bg-gradient-to-br from-[#1b1b19] to-[#17181a] p-6 sm:flex sm:items-center sm:justify-between sm:px-8 sm:py-7">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-300/[.12] text-amber-300">
                <ShieldCheck size={21} />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-white sm:text-base">Bermain dengan bijak</h2>
                <p className="mt-1.5 max-w-[540px] text-[11px] leading-5 text-white/45 sm:text-xs">
                  Permainan hanya untuk hiburan dan pengguna berusia 18 tahun ke atas. Tetapkan batas dan jangan bermain melebihi kemampuan.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setModal('responsible')}
              className="ml-[60px] mt-4 flex shrink-0 items-center gap-1 text-[11px] font-bold text-amber-300 transition hover:gap-2 sm:ml-5 sm:mt-0"
            >
              Pelajari selengkapnya <ChevronRight size={14} />
            </button>
          </section>
          <footer className="flex flex-col gap-3 border-t border-white/[.06] pt-6 pb-3 text-[10px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
            <p>rega88. Hiburan untuk pengguna berusia 18+.</p>
            <div className="flex gap-4">
              <button type="button" onClick={() => setModal('responsible')} className="hover:text-white/70">Bermain bijak</button>
              <button type="button" onClick={() => setModal('responsible')} className="hover:text-white/70">Pusat bantuan</button>
            </div>
          </footer>
        </main>
      </div>

      <nav aria-label="Navigasi mobile" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-white/[.08] bg-[#141518]/95 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),8px)] backdrop-blur-xl md:hidden">
        {[
          { label: 'Beranda', icon: Home, action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
          { label: 'Cari', icon: Search, action: () => searchRef.current?.focus() },
          { label: 'Favorit', icon: Heart, action: () => chooseCategory('favorites') },
          { label: 'Akun', icon: Crown, action: () => setModal('login') },
        ].map(({ label, icon: Icon, action }) => (
          <button type="button" key={label} onClick={action} className="flex flex-1 flex-col items-center gap-1.5 py-1 text-[9px] font-semibold text-white/45 transition hover:text-amber-300">
            <Icon size={18} /> {label}
          </button>
        ))}
      </nav>

      {modal && (
        <Overlay title={modal === 'login' ? 'Masuk' : modal === 'register' ? 'Daftar' : 'Informasi'} onClose={() => setModal(null)}>
          {(modal === 'login' || modal === 'register') && (
            <>
              <div className="mb-6 flex items-center gap-3"><Logo small /></div>
              <h2 className="text-2xl font-extrabold tracking-tight">{modal === 'login' ? 'Selamat datang kembali' : 'Buat akun rega88'}</h2>
              <p className="mt-2 text-xs leading-5 text-white/45">
                {modal === 'login' ? 'Masuk untuk melanjutkan ke akunmu.' : 'Lengkapi data di bawah untuk memulai.'}
              </p>
              <form
                className="mt-6 space-y-3"
                onSubmit={submitAccountForm}
              >
                {modal === 'register' && (
                  <input
                    required
                    name="username"
                    autoComplete="name"
                    minLength={2}
                    maxLength={32}
                    placeholder="Nama pengguna"
                    className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-300/50"
                  />
                )}
                <input
                  required
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Alamat email"
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-300/50"
                />
                <input
                  required
                  name="password"
                  type="password"
                  minLength={modal === 'register' ? 8 : undefined}
                  autoComplete={modal === 'login' ? 'current-password' : 'new-password'}
                  placeholder="Kata sandi"
                  className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none transition placeholder:text-white/30 focus:border-amber-300/50"
                />
                {authError && <p role="alert" className="text-xs text-rose-300">{authError}</p>}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="mt-2 w-full rounded-xl bg-amber-400 py-3.5 text-sm font-extrabold text-[#18130b] transition hover:bg-amber-300 disabled:cursor-wait disabled:opacity-60"
                >
                  {authLoading ? 'Memproses…' : modal === 'login' ? 'Masuk' : 'Buat akun'}
                </button>
              </form>
              <p className="mt-5 text-center text-xs text-white/45">
                {modal === 'login' ? 'Belum punya akun?' : 'Sudah punya akun?'}{' '}
                <button type="button" onClick={() => setModal(modal === 'login' ? 'register' : 'login')} className="font-bold text-amber-300 hover:text-amber-200">
                  {modal === 'login' ? 'Daftar sekarang' : 'Masuk'}
                </button>
              </p>
              <p className="mt-5 rounded-xl border border-white/[.06] bg-white/[.025] p-3 text-[10px] leading-4 text-white/40">
                Pratinjau tampilan saja. Form ini belum mengirim atau menyimpan data akun.
              </p>
            </>
          )}
          {modal === 'deposit' && (
            <>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-300/[.12] text-amber-300"><ArrowDownToLine size={20} /></div>
              <h2 className="text-xl font-extrabold">Metode pembayaran</h2>
              <p className="mt-2 text-sm leading-6 text-white/50">Deposit belum aktif. Hubungkan penyedia pembayaran dan pastikan wallet Codejackpot sudah dites sebelum mengaktifkan permainan uang asli.</p>
              <button type="button" onClick={() => setModal(null)} className="mt-6 w-full rounded-xl border border-white/10 py-3 text-sm font-bold text-white/75 transition hover:bg-white/[.05]">Mengerti</button>
            </>
          )}
          {modal === 'notifications' && (
            <>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-300/[.12] text-amber-300"><Bell size={19} /></div>
              <h2 className="text-xl font-extrabold">Notifikasi</h2>
              <div className="mt-5 rounded-xl border border-white/[.07] bg-white/[.025] p-4">
                <p className="flex items-center gap-2 text-sm font-bold"><span className="h-2 w-2 rounded-full bg-amber-300" /> Selamat datang di rega88</p>
                <p className="mt-2 pl-4 text-xs leading-5 text-white/45">Jelajahi koleksi game dan simpan pilihan favoritmu.</p>
              </div>
              <button type="button" onClick={() => setModal(null)} className="mt-5 w-full rounded-xl border border-white/10 py-3 text-sm font-bold text-white/75 transition hover:bg-white/[.05]">Tutup</button>
            </>
          )}
          {modal === 'responsible' && (
            <>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-300/[.12] text-emerald-300"><ShieldCheck size={20} /></div>
              <h2 className="text-xl font-extrabold">Bermain dengan bijak</h2>
              <p className="mt-3 text-sm leading-6 text-white/55">Permainan hanya untuk hiburan dan khusus untuk pengguna berusia 18 tahun ke atas. Tetapkan batas waktu dan pengeluaran, jangan mengejar kerugian, dan berhenti jika permainan tidak lagi terasa menyenangkan.</p>
              <div className="mt-5 space-y-2.5 rounded-xl border border-white/[.07] bg-white/[.025] p-4 text-xs text-white/60">
                <p className="flex gap-2"><Check size={14} className="shrink-0 text-emerald-300" /> Jangan bermain dengan uang kebutuhan pokok.</p>
                <p className="flex gap-2"><Check size={14} className="shrink-0 text-emerald-300" /> Ambil jeda secara berkala.</p>
                <p className="flex gap-2"><Check size={14} className="shrink-0 text-emerald-300" /> Cari bantuan profesional bila dibutuhkan.</p>
              </div>
              <button type="button" onClick={() => setModal(null)} className="mt-5 w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-[#18130b] transition hover:bg-amber-300">Saya mengerti</button>
            </>
          )}
        </Overlay>
      )}

      {selectedGame && (
        <Overlay title={selectedGame.name} onClose={() => setSelectedGame(null)}>
          <div className="relative mb-5 aspect-[1.6/1] overflow-hidden rounded-2xl">
            <Image
              src={selectedGame.image}
              alt={selectedGame.name}
              fill
              sizes="400px"
              unoptimized={typeof selectedGame.image === 'string'}
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
            <span className="absolute bottom-3 left-4 text-[10px] font-bold text-amber-200">{selectedGame.collectionLabel}</span>
          </div>
          <p className="text-[9px] font-extrabold tracking-[.18em] text-amber-300">
            {selectedGame.source === 'codejackpot' ? 'CODEJACKPOT · MODE SANDBOX' : 'GAME PILIHAN REGA88'}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">{selectedGame.name}</h2>
          <p className="mt-3 text-xs leading-5 text-white/45">
            {selectedGame.source === 'codejackpot'
              ? catalogCredential === 'standard'
                ? catalogLaunchMode === 'real'
                  ? player
                    ? 'Game akan dibuka menggunakan saldo wallet uang asli akunmu.'
                    : 'Masuk ke akun terlebih dahulu untuk meluncurkan game uang asli.'
                  : 'Credential standard siap untuk katalog, tetapi game uang asli menunggu Supabase, wallet, dan tes callback.'
                : selectedGame.group === 'live'
                  ? 'Tabel live casino hanya dapat diluncurkan dengan credential standard, bukan sandbox.'
                  : 'Game akan dibuka dalam mode demo menggunakan sandbox Codejackpot.'
              : 'Ini adalah aset pratinjau lokal dan belum terhubung ke Codejackpot.'}
          </p>
          {selectedGame.rtp !== undefined && (
            <p className="mt-3 text-xs text-white/50">RTP terdaftar: {selectedGame.rtp}%</p>
          )}
          {launchError && (
            <p role="alert" className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/[.06] p-3 text-xs text-rose-200">
              {launchError}
            </p>
          )}
          <button
            type="button"
            disabled={
              launching ||
              (selectedGame.source === 'codejackpot' &&
                (!selectedGame.launchable ||
                  (catalogCredential === 'standard' && catalogLaunchMode !== 'real') ||
                  (catalogCredential === 'sandbox' && selectedGame.group === 'live')))
            }
            onClick={() => {
              if (selectedGame.source !== 'codejackpot') {
                setSelectedGame(null);
              } else if (catalogCredential === 'standard' && !player) {
                setSelectedGame(null);
                setAuthError('');
                setModal('login');
              } else {
                void launchSelectedGame();
              }
            }}
            className="mt-5 w-full rounded-xl bg-amber-400 py-3.5 text-sm font-extrabold text-[#18130b] transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
          >
            {launching
              ? 'Menyiapkan game…'
              : selectedGame.source === 'preview'
                ? 'Tutup pratinjau'
                : catalogCredential === 'standard'
                  ? catalogLaunchMode === 'real'
                    ? player
                      ? 'Mainkan dengan saldo'
                      : 'Masuk untuk bermain'
                    : 'Wallet belum disiapkan'
                  : selectedGame.group === 'live'
                    ? 'Live casino perlu credential standard'
                    : 'Mainkan demo'}
          </button>
        </Overlay>
      )}

      {toast && (
        <div role="status" className="fixed right-4 bottom-20 z-[110] flex items-center gap-2 rounded-xl border border-white/10 bg-[#242528] px-4 py-3 text-xs font-semibold text-white shadow-2xl md:right-8 md:bottom-8">
          <CircleHelp size={15} className="text-amber-300" /> {toast}
        </div>
      )}
    </div>
  );
};

export default Homepage;
