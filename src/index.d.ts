/** Hasil normalisasi input menjadi deskriptor sumber CDN. */
export type CDNSource =
  | {
      type: "github" | "gitlab" | "bitbucket";
      owner: string;
      repo: string;
      ref: string;
      path: string;
      githubUrl?: string;
    }
  | {
      type: "gist";
      owner: string;
      gistId: string;
      commit: string;
      path: string;
    }
  | {
      type: "npm";
      packageName: string;
      version: string;
      path: string;
    }
  | {
      type: "wp-plugin" | "wp-theme";
      project: string;
      version: string;
      path: string;
    };

/** Input yang diterima: URL (string) atau objek deskriptor. */
export type SourceInput =
  | string
  | {
      owner?: string;
      user?: string;
      username?: string;
      repo?: string;
      repository?: string;
      name?: string;
      ref?: string;
      branch?: string;
      version?: string;
      path?: string;
      file?: string;
    };

/** Satu URL CDN hasil `buildCdnUrls`. */
export interface CdnUrl {
  /** Id provider, mis. "jsdelivr". */
  id: string;
  /** Nama tampilan provider, mis. "jsDelivr". */
  name: string;
  /** Nama host tampilan, mis. "cdn.jsdelivr.net". */
  displayName: string;
  /** URL CDN yang siap dipakai. */
  cdnUrl: string;
  /** Limit ukuran file, mis. "20MB". */
  maxSize: string;
  /** Deskripsi singkat provider. */
  description: string;
  /** Keunggulan provider. */
  pros: string[];
  /** Kekurangan provider. */
  cons: string[];
}

/** Definisi provider, dipakai untuk provider kustom. */
export interface ProviderDefinition {
  id: string;
  name: string;
  displayName: string;
  host?: string;
  maxSize: string;
  description: string;
  pros: string[];
  cons: string[];
  supportedTypes?: string[];
  buildUrl: (source: CDNSource, options?: ClientOptions) => string;
}

/** Detail satu percobaan provider (berhasil maupun gagal). */
export interface Attempt {
  provider: string;
  cdnUrl: string;
  ok: boolean;
  status: number | null;
  /** Pesan error, hanya ada saat `ok` bernilai false. */
  error?: string;
  /** true bila kegagalan disebabkan body yang bukan JSON valid. */
  invalidJson?: boolean;
  durationMs: number;
}

/** Objek hasil sukses dari `fetchJson`. */
export interface FetchResult<T = unknown> {
  /** Pembeda: selalu `true` pada hasil sukses. */
  ok: true;
  /** Id provider yang berhasil melayani. */
  provider: string;
  /** Nama tampilan provider yang berhasil. */
  providerName: string;
  /** URL CDN yang benar-benar dipakai. */
  cdnUrl: string;
  /** Isi JSON yang sudah diparse (atau teks mentah bila `parseJson: false`). */
  data: T;
  /** Sumber GitHub hasil normalisasi. */
  source: CDNSource;
  /** Riwayat percobaan tiap provider, urut sesuai eksekusi. */
  attempts: Attempt[];
  /** true bila body perlu diperbaiki dulu (BOM/komentar/trailing comma) sebelum berhasil diparse. */
  jsonRepaired: boolean;
  /** true bila hasil diambil dari cache. */
  cached: boolean;
  /** true bila request ini digabung dengan request lain yang identik dan sedang berjalan. */
  shared: boolean;
  /** Waktu pengambilan data (ISO 8601). */
  fetchedAt: string;
  /** Selalu `null` pada hasil sukses; berisi pesan hanya saat gagal. */
  message: null;
}

/**
 * Envelope kegagalan dengan bentuk yang sama seperti hasil sukses.
 * Dikembalikan (bukan dilempar) saat semua provider mengembalikan JSON
 * yang tidak valid dan tidak bisa diperbaiki.
 */
export interface FetchFailure {
  /** Pembeda: selalu `false` pada envelope kegagalan. */
  ok: false;
  provider: null;
  providerName: null;
  cdnUrl: null;
  /** Tidak ada data yang bisa diparse. */
  data: null;
  /** Sumber GitHub hasil normalisasi. */
  source: CDNSource;
  /** Riwayat percobaan tiap provider, berisi alasan dan cuplikan body. */
  attempts: Attempt[];
  jsonRepaired: boolean;
  cached: boolean;
  shared: boolean;
  fetchedAt: string;
  /** Pesan jelas dalam English. */
  message: string;
}

/** Hasil `fetchJson`: salah satu dari hasil sukses atau envelope kegagalan. */
export type FetchOutcome<T = unknown> = FetchResult<T> | FetchFailure;

/** Adapter cache kustom (mis. Redis/localStorage). Boleh sinkron maupun async. */
export interface CacheAdapter {
  get(key: string): unknown | Promise<unknown>;
  set(key: string, value: unknown, ttlMs?: number): unknown | Promise<unknown>;
  delete?(key: string): unknown | Promise<unknown>;
  clear?(): unknown | Promise<unknown>;
}

export interface ClientOptions {
  /** Daftar & urutan provider. Default: ["jsdelivr", "statically", "githack", "github-raw"]. */
  providers?: Array<string | ProviderDefinition>;
  /** Batas waktu per request (ms). Default 10000; isi 0 untuk menonaktifkan. */
  timeout?: number;
  /** Jumlah percobaan ulang per provider. Default 0. */
  retries?: number;
  /** Jeda dasar antar retry (ms). Default 300. */
  retryDelay?: number;
  /** Header request. */
  headers?: Record<string, string>;
  /** Parse body sebagai JSON. Default true; isi false untuk teks mentah. */
  parseJson?: boolean;
  /**
   * Perbaikan JSON konservatif sebelum parse: BOM, komentar (`//`, block),
   * dan trailing comma. Default true.
   */
  jsonRepair?: boolean;
  /** Aktifkan cache. Default true. */
  cache?: boolean;
  /** Umur entri cache (ms). Default 300000. */
  cacheTTL?: number;
  /** Maksimum entri cache in-memory. Default 100. */
  cacheMax?: number;
  /** Adapter cache kustom. */
  cacheAdapter?: CacheAdapter | null;
  /** Implementasi fetch kustom. Default `globalThis.fetch`. */
  fetch?: typeof globalThis.fetch;
  /** Prefix ref pada URL GitHub Raw. Default "refs/heads"; isi "" untuk bentuk polos. */
  githubRawRefPrefix?: string;
  /** Lewati cache untuk pemanggilan ini. Default false. */
  skipCache?: boolean;
  /** AbortSignal eksternal. */
  signal?: AbortSignal;
}

/** Instance yang dikembalikan `createClient`. */
export interface CDNClient {
  fetchJson<T = unknown>(input: SourceInput, options?: ClientOptions): Promise<FetchOutcome<T>>;
  fetchJsonData<T = unknown>(input: SourceInput, options?: ClientOptions): Promise<T>;
  buildCdnUrls(input: SourceInput, options?: ClientOptions): CdnUrl[];
  clearCache(): Promise<void>;
  /** Instance cache yang dipakai client (null bila cache dimatikan). */
  cache: CacheAdapter | MemoryCache | null;
}

export declare class CDNError extends Error {}
export declare class ParseError extends CDNError {
  input: string | null;
}
export declare class FetchError extends CDNError {
  attempts: Attempt[];
  source: CDNSource | null;
  /** true bila seluruh provider gagal karena JSON tidak valid, bukan karena jaringan/HTTP. */
  invalidJson: boolean;
}

/** Cache in-memory berbasis TTL dengan eviksi LRU. */
export declare class MemoryCache implements CacheAdapter {
  constructor(options?: { ttl?: number; max?: number });
  ttl: number;
  max: number;
  get(key: string): unknown;
  set(key: string, value: unknown, ttl?: number): this;
  has(key: string): boolean;
  delete(key: string): boolean;
  clear(): void;
  readonly size: number;
}

/** Registry provider bawaan, key = id provider. */
export declare const providers: Record<string, ProviderDefinition>;

/** Urutan fallback default. */
export declare const DEFAULT_PROVIDER_ORDER: string[];

export declare const PROVIDER_JSDELIVR: "jsdelivr";
export declare const PROVIDER_STATICALLY: "statically";
export declare const PROVIDER_GITHACK: "githack";
export declare const PROVIDER_GITHUB_RAW: "github-raw";
export declare const PROVIDER_UNPKG: "unpkg";
export declare const PROVIDER_ESM_RUN: "esm-run";

/** Normalisasi URL/objek menjadi deskriptor sumber CDN. */
export declare function parseSource(input: SourceInput): CDNSource;

/** Ubah daftar provider (id string / objek kustom) menjadi definisi provider. */
export declare function resolveProviders(
  input?: string | Array<string | ProviderDefinition> | null,
  source?: CDNSource,
): ProviderDefinition[];

/** Buat client dengan konfigurasi sendiri. */
export declare function createClient(options?: ClientOptions): CDNClient;

/**
 * Ambil JSON dari CDN dengan fallback otomatis.
 * Melempar `FetchError` untuk kegagalan HTTP/jaringan; mengembalikan
 * envelope `ok: false` saat JSON tidak valid dan tidak bisa diperbaiki.
 */
export declare function fetchJson<T = unknown>(
  input: SourceInput,
  options?: ClientOptions,
): Promise<FetchOutcome<T>>;

/** Ambil isi JSON saja. Melempar `FetchError` bila JSON tidak bisa diparse. */
export declare function fetchJsonData<T = unknown>(
  input: SourceInput,
  options?: ClientOptions,
): Promise<T>;

/** Susun daftar URL CDN tanpa melakukan request. */
export declare function buildCdnUrls(input: SourceInput, options?: ClientOptions): CdnUrl[];

/** Kosongkan cache client default. */
export declare function clearCache(): Promise<void>;

declare const cascadn: {
  fetchJson: typeof fetchJson;
  fetchJsonData: typeof fetchJsonData;
  buildCdnUrls: typeof buildCdnUrls;
  clearCache: typeof clearCache;
  createClient: typeof createClient;
  parseSource: typeof parseSource;
  resolveProviders: typeof resolveProviders;
  providers: typeof providers;
  DEFAULT_PROVIDER_ORDER: typeof DEFAULT_PROVIDER_ORDER;
  PROVIDER_JSDELIVR: typeof PROVIDER_JSDELIVR;
  PROVIDER_STATICALLY: typeof PROVIDER_STATICALLY;
  PROVIDER_GITHACK: typeof PROVIDER_GITHACK;
  PROVIDER_GITHUB_RAW: typeof PROVIDER_GITHUB_RAW;
  PROVIDER_UNPKG: typeof PROVIDER_UNPKG;
  PROVIDER_ESM_RUN: typeof PROVIDER_ESM_RUN;
  MemoryCache: typeof MemoryCache;
  CDNError: typeof CDNError;
  ParseError: typeof ParseError;
  FetchError: typeof FetchError;
};

export default cascadn;
