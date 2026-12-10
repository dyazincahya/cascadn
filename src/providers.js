import { CDNError } from "./errors.js";

const DEFAULT_RAW_REF_PREFIX = "refs/heads";

export const PROVIDER_JSDELIVR = "jsdelivr";
export const PROVIDER_STATICALLY = "statically";
export const PROVIDER_GITHACK = "githack";
export const PROVIDER_GITHUB_RAW = "github-raw";
export const PROVIDER_UNPKG = "unpkg";
export const PROVIDER_ESM_RUN = "esm-run";

function resolveRawRefPrefix(options) {
  const prefix =
    options.githubRawRefPrefix === undefined
      ? DEFAULT_RAW_REF_PREFIX
      : options.githubRawRefPrefix;
  if (!prefix) return "";
  return `${String(prefix).replace(/\/+$/, "")}/`;
}

/**
 * Registry provider bawaan.
 */
export const PROVIDERS = {
  [PROVIDER_JSDELIVR]: {
    id: PROVIDER_JSDELIVR,
    name: "jsDelivr",
    displayName: "cdn.jsdelivr.net",
    host: "cdn.jsdelivr.net",
    maxSize: "20MB",
    description: "Layanan CDN tercepat dan paling populer untuk proyek open source.",
    pros: ["Cepat & Stabil", "Global Edge", "Populer"],
    cons: ["Limit file 20MB"],
    supportedTypes: ["github", "npm", "wp-plugin", "wp-theme"],
    buildUrl: (source) => {
      if (source.type === "github") {
        return `https://cdn.jsdelivr.net/gh/${source.owner}/${source.repo}@${source.ref}/${source.path}`;
      }
      if (source.type === "npm") {
        return `https://cdn.jsdelivr.net/npm/${source.packageName}@${source.version}/${source.path}`;
      }
      if (source.type === "wp-plugin") {
        return `https://cdn.jsdelivr.net/wp/plugins/${source.project}/tags/${source.version}/${source.path}`;
      }
      if (source.type === "wp-theme") {
        return `https://cdn.jsdelivr.net/wp/themes/${source.project}/tags/${source.version}/${source.path}`;
      }
      return "";
    },
  },
  [PROVIDER_ESM_RUN]: {
    id: PROVIDER_ESM_RUN,
    name: "ESM.run",
    displayName: "esm.run",
    host: "esm.run",
    maxSize: "20MB",
    description: "Layanan ESM murni dari jsDelivr yang dioptimalkan untuk browser modern.",
    pros: ["Konversi ESM otomatis", "Siap untuk browser modern"],
    cons: ["Hanya untuk modul JS"],
    supportedTypes: ["npm"],
    buildUrl: (source) => {
      if (source.type === "npm") {
        return `https://esm.run/${source.packageName}@${source.version}/${source.path}`;
      }
      return "";
    },
  },
  [PROVIDER_UNPKG]: {
    id: PROVIDER_UNPKG,
    name: "unpkg",
    displayName: "unpkg.com",
    host: "unpkg.com",
    maxSize: "100MB+",
    description: "CDN cepat dan global untuk paket NPM.",
    pros: ["URL sederhana", "Global Edge", "Dukungan versi spesifik"],
    cons: ["Terbatas pada ekosistem NPM"],
    supportedTypes: ["npm"],
    buildUrl: (source) => {
      if (source.type === "npm") {
        return `https://unpkg.com/${source.packageName}@${source.version}/${source.path}`;
      }
      return "";
    },
  },
  [PROVIDER_STATICALLY]: {
    id: PROVIDER_STATICALLY,
    name: "Statically",
    displayName: "cdn.statically.io",
    host: "cdn.statically.io",
    maxSize: "50MB",
    description: "CDN yang dioptimalkan dengan fitur pemrosesan gambar dan aset otomatis.",
    pros: ["Limit file 50MB", "Optimasi aset", "Bandwidth tidak terbatas"],
    cons: ["Delay caching"],
    supportedTypes: ["github", "gitlab", "bitbucket", "gist", "npm", "wp-plugin", "wp-theme"],
    buildUrl: (source) => {
      if (source.type === "github") {
        return `https://cdn.statically.io/gh/${source.owner}/${source.repo}@${source.ref}/${source.path}`;
      }
      if (source.type === "gitlab") {
        return `https://cdn.statically.io/gl/${source.owner}/${source.repo}@${source.ref}/${source.path}`;
      }
      if (source.type === "bitbucket") {
        return `https://cdn.statically.io/bb/${source.owner}/${source.repo}@${source.ref}/${source.path}`;
      }
      if (source.type === "gist") {
        return `https://cdn.statically.io/gist/${source.owner}/${source.gistId}/raw/${source.commit}/${source.path}`;
      }
      if (source.type === "npm") {
        return source.path
          ? `https://cdn.statically.io/npm/${source.packageName}@${source.version}/${source.path}`
          : `https://cdn.statically.io/npm/${source.packageName}`;
      }
      if (source.type === "wp-plugin") {
        return `https://cdn.statically.io/wp/p/${source.project}/${source.version}/${source.path}`;
      }
      if (source.type === "wp-theme") {
        return `https://cdn.statically.io/wp/t/${source.project}/${source.version}/${source.path}`;
      }
      return "";
    },
  },
  [PROVIDER_GITHACK]: {
    id: PROVIDER_GITHACK,
    name: "GitHack",
    displayName: "githack.com",
    host: "raw.githack.com",
    maxSize: "100MB+",
    description: "Layanan CDN yang menyajikan file mentah dari GitHub, GitLab, dan Bitbucket dengan header Content-Type yang benar.",
    pros: ["Mendukung multi-provider", "Header MIME benar", "Gratis"],
    cons: ["Delay caching"],
    supportedTypes: ["github", "gitlab", "bitbucket"],
    buildUrl: (source) => {
      if (source.type === "github") {
        return `https://raw.githack.com/${source.owner}/${source.repo}/${source.ref}/${source.path}`;
      }
      if (source.type === "gitlab") {
        return `https://gl.githack.com/${source.owner}/${source.repo}/${source.ref}/${source.path}`;
      }
      if (source.type === "bitbucket") {
        return `https://bb.githack.com/${source.owner}/${source.repo}/${source.ref}/${source.path}`;
      }
      return "";
    },
  },
  [PROVIDER_GITHUB_RAW]: {
    id: PROVIDER_GITHUB_RAW,
    name: "GitHub Raw",
    displayName: "raw.githubusercontent.com",
    host: "raw.githubusercontent.com",
    maxSize: "100MB+",
    description: "Akses langsung ke file mentah GitHub. Paling up-to-date.",
    pros: ["Resmi GitHub", "Selalu sinkron"],
    cons: ["Bukan CDN murni"],
    supportedTypes: ["github"],
    buildUrl: (source, options = {}) => {
      if (source.type === "github") {
        return `https://raw.githubusercontent.com/${source.owner}/${source.repo}/${resolveRawRefPrefix(options)}${source.ref}/${source.path}`;
      }
      return "";
    },
  },
};

/** Urutan fallback default. */
export const DEFAULT_PROVIDER_ORDER = [
  PROVIDER_JSDELIVR,
  PROVIDER_STATICALLY,
  PROVIDER_GITHACK,
  PROVIDER_GITHUB_RAW,
];

/**
 * Mengubah daftar provider menjadi objek provider.
 */
export function resolveProviders(input, source) {
  const providersToResolve = input === null || input === undefined
    ? DEFAULT_PROVIDER_ORDER
    : (Array.isArray(input) ? input : [input]);

  const resolved = [];
  for (const entry of providersToResolve) {
    let provider;
    if (typeof entry === "string") {
      provider = PROVIDERS[entry];
      if (!provider) throw new CDNError(`Provider tidak dikenal: ${entry}`);
    } else if (entry && typeof entry.buildUrl === "function") {
      provider = entry;
    } else {
      throw new CDNError("Definisi provider tidak valid");
    }

    // Jika source diberikan, filter berdasarkan supportedTypes
    if (source && provider.supportedTypes) {
      if (provider.supportedTypes.includes(source.type)) {
        resolved.push(provider);
      }
    } else {
      resolved.push(provider);
    }
  }
  return resolved;
}

/**
 * Membangun daftar URL CDN dari sumber yang sudah diparse.
 */
export function buildProviderUrls(source, options = {}) {
  return resolveProviders(options.providers, source).map((provider) => ({
    id: provider.id,
    name: provider.name,
    displayName: provider.displayName,
    cdnUrl: provider.buildUrl(source, options),
    maxSize: provider.maxSize,
    description: provider.description,
    pros: provider.pros,
    cons: provider.cons,
  }));
}
