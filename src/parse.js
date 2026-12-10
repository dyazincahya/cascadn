import { ParseError } from "./errors.js";

const DEFAULT_REF = "main";

function stripQueryAndHash(value) {
  return value.split("#")[0].split("?")[0];
}

function stripGitSuffix(repo) {
  return repo.replace(/\.git$/i, "");
}

function stripSlashes(path) {
  return String(path).replace(/^\/+|\/+$/g, "");
}

/**
 * Memisahkan bagian "ref/path" menjadi { ref, path }.
 * Mendukung bentuk polos ("main/file.json") maupun bentuk lengkap
 * ("refs/heads/main/file.json", "refs/tags/v1/file.json").
 */
function splitRefAndPath(rest) {
  const refsMatch = rest.match(/^refs\/(?:heads|tags|remotes)\/(.+)$/i);
  const body = refsMatch ? refsMatch[1] : rest;
  const separator = body.indexOf("/");

  if (separator === -1) return { ref: body, path: "" };
  return { ref: body.slice(0, separator), path: body.slice(separator + 1) };
}

function finalize(data, original) {
  const { type = "github" } = data;

  if (type === "github" || type === "gitlab" || type === "bitbucket") {
    const cleanPath = stripSlashes(data.path);
    const cleanOwner = String(data.owner || data.user || "").trim();
    const cleanRepo = stripGitSuffix(String(data.repo || "").trim());

    if (!cleanOwner || !cleanRepo) {
      throw new ParseError("Owner dan repo tidak dapat ditentukan dari sumber yang diberikan", original);
    }
    if (!cleanPath) {
      throw new ParseError("Path file tidak dapat ditentukan dari sumber yang diberikan", original);
    }

    const cleanRef = String(data.ref || data.branch || DEFAULT_REF).trim() || DEFAULT_REF;

    const result = {
      type,
      owner: cleanOwner,
      repo: cleanRepo,
      ref: cleanRef,
      path: cleanPath,
    };

    if (type === "github") {
      result.githubUrl = `https://github.com/${cleanOwner}/${cleanRepo}/blob/${cleanRef}/${cleanPath}`;
    }

    return result;
  }

  if (type === "gist") {
    const cleanOwner = String(data.owner || data.user || "").trim();
    const cleanGistId = String(data.gistId || "").trim();
    const cleanPath = stripSlashes(data.path || "");
    const cleanCommit = String(data.commit || "").trim();

    if (!cleanOwner || !cleanGistId) {
      throw new ParseError("Owner dan Gist ID tidak dapat ditentukan", original);
    }

    return {
      type: "gist",
      owner: cleanOwner,
      gistId: cleanGistId,
      commit: cleanCommit || "main",
      path: cleanPath,
    };
  }

  if (type === "npm") {
    const cleanPackage = String(data.packageName || "").trim();
    const cleanVersion = String(data.version || "latest").trim() || "latest";
    const cleanPath = stripSlashes(data.path || "");

    if (!cleanPackage) {
      throw new ParseError("Nama paket NPM tidak dapat ditentukan", original);
    }

    return {
      type: "npm",
      packageName: cleanPackage,
      version: cleanVersion,
      path: cleanPath,
    };
  }

  if (type === "wp-plugin" || type === "wp-theme") {
    const cleanProject = String(data.project || "").trim();
    const cleanVersion = String(data.version || "trunk").trim() || "trunk";
    const cleanPath = stripSlashes(data.path || "");

    if (!cleanProject) {
      throw new ParseError("Nama proyek WordPress tidak dapat ditentukan", original);
    }

    return {
      type,
      project: cleanProject,
      version: cleanVersion,
      path: cleanPath,
    };
  }

  throw new ParseError(`Tipe sumber tidak dikenal: ${type}`, original);
}

function fromObject(input) {
  const type = input.type || "github";
  return finalize({ ...input, type }, null);
}

const GITHUB_PAGE = /^https?:\/\/(?:www\.)?github\.com\/([^/\s]+)\/([^/\s]+)\/(?:blob|raw)\/(.+)$/i;
const GITHUB_RAW_HOST = /^https?:\/\/raw\.githubusercontent\.com\/([^/\s]+)\/([^/\s]+)\/(.+)$/i;
const JSDELIVR_GH = /^https?:\/\/cdn\.jsdelivr\.net\/gh\/([^/\s]+)\/([^/@\s]+)(?:@([^/\s]+))?\/(.+)$/i;
const STATICALLY_GH = /^https?:\/\/cdn\.statically\.io\/gh\/([^/\s]+)\/([^/@\s]+)(?:@([^/\s]+))?\/(.+)$/i;
const GITHACK_GH = /^https?:\/\/raw\.githack\.com\/([^/\s]+)\/([^/\s]+)\/([^/\s]+)\/(.+)$/i;

const GITLAB_PAGE = /^https?:\/\/(?:www\.)?gitlab\.com\/([^/\s]+)\/([^/\s]+)\/-\/blob\/([^/\s]+)\/(.+)$/i;
const BITBUCKET_PAGE = /^https?:\/\/(?:www\.)?bitbucket\.org\/([^/\s]+)\/([^/\s]+)\/src\/([^/\s]+)\/(.+)$/i;
const GIST_PAGE = /^https?:\/\/gist\.github\.com\/([^/\s]+)\/([^/\s]+)(?:\/raw\/([^/\s]+)\/(.+))?$/i;
const NPM_PAGE = /^https?:\/\/(?:www\.)?npmjs\.com\/package\/([^/\s]+)(?:\/v\/([^/\s]+))?$/i;
const WP_PLUGIN_PAGE = /^https?:\/\/(?:www\.)?wordpress\.org\/plugins\/([^/\s]+)\/?$/i;
const WP_THEME_PAGE = /^https?:\/\/(?:www\.)?wordpress\.org\/themes\/([^/\s]+)\/?$/i;

/**
 * Menormalkan berbagai bentuk input (GitHub, GitLab, Bitbucket, NPM, dll) menjadi deskriptor sumber kanonik.
 *
 * @param {string | object} input
 * @returns {object}
 */
export function parseSource(input) {
  if (input === null || input === undefined) {
    throw new ParseError("Sumber wajib diisi");
  }
  if (typeof input === "object") return fromObject(input);

  const raw = String(input).trim();
  if (!raw) throw new ParseError("Sumber wajib diisi");

  const cleaned = stripQueryAndHash(raw);
  let match;

  // GitHub
  if ((match = cleaned.match(GITHUB_PAGE))) {
    const { ref, path } = splitRefAndPath(match[3]);
    return finalize({ type: "github", owner: match[1], repo: match[2], ref, path }, raw);
  }
  if ((match = cleaned.match(GITHUB_RAW_HOST))) {
    const { ref, path } = splitRefAndPath(match[3]);
    return finalize({ type: "github", owner: match[1], repo: match[2], ref, path }, raw);
  }
  if ((match = cleaned.match(JSDELIVR_GH))) {
    return finalize({ type: "github", owner: match[1], repo: match[2], ref: match[3], path: match[4] }, raw);
  }
  if ((match = cleaned.match(STATICALLY_GH))) {
    return finalize({ type: "github", owner: match[1], repo: match[2], ref: match[3], path: match[4] }, raw);
  }
  if ((match = cleaned.match(GITHACK_GH))) {
    return finalize({ type: "github", owner: match[1], repo: match[2], ref: match[3], path: match[4] }, raw);
  }

  // GitLab
  if ((match = cleaned.match(GITLAB_PAGE))) {
    return finalize({ type: "gitlab", owner: match[1], repo: match[2], ref: match[3], path: match[4] }, raw);
  }

  // Bitbucket
  if ((match = cleaned.match(BITBUCKET_PAGE))) {
    return finalize({ type: "bitbucket", owner: match[1], repo: match[2], ref: match[3], path: match[4] }, raw);
  }

  // Gist
  if ((match = cleaned.match(GIST_PAGE))) {
    return finalize({ type: "gist", owner: match[1], gistId: match[2], commit: match[3], path: match[4] }, raw);
  }

  // NPM
  if ((match = cleaned.match(NPM_PAGE))) {
    return finalize({ type: "npm", packageName: match[1], version: match[2] }, raw);
  }

  // WP
  if ((match = cleaned.match(WP_PLUGIN_PAGE))) {
    return finalize({ type: "wp-plugin", project: match[1] }, raw);
  }
  if ((match = cleaned.match(WP_THEME_PAGE))) {
    return finalize({ type: "wp-theme", project: match[1] }, raw);
  }

  throw new ParseError(`Sumber tidak didukung: ${raw}`, raw);
}
