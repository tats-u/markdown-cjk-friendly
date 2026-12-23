import markdownItCjkFriendlyPlugin from "markdown-it-cjk-friendly";
import markedCjkFriendly from "marked-cjk-friendly";
import { cjkFriendlyExtension } from "micromark-extension-cjk-friendly";
import { gfmStrikethroughCjkFriendly } from "micromark-extension-cjk-friendly-gfm-strikethrough";

export type MarkdownEngineFamily = "marked" | "micromark" | "markdown-it";

export const strikethroughPackageName =
  "micromark-extension-cjk-friendly-gfm-strikethrough";

export interface PluginVersions {
  version: string;
  // null keeps standard GFM strikethrough when the CJK version is unavailable.
  strikeVersion?: string | null;
  bundledVersionName: string;
}

type MicromarkExtension = ReturnType<typeof cjkFriendlyExtension>;
type MarkdownItPlugin = typeof markdownItCjkFriendlyPlugin;
type MarkedPlugin = typeof markedCjkFriendly;

export type MarkedPlugins = {
  type: "marked";
  plugin: MarkedPlugin;
};

export type MarkdownItPlugins = {
  type: "markdown-it";
  plugin: MarkdownItPlugin;
};

export type MicromarkPlugins = {
  type: "micromark";
  cjkFriendlyExt: MicromarkExtension;
  gfmStrikethroughCjkFriendlyExt: (() => MicromarkExtension) | null;
};

export type LoadedPlugins =
  | MarkedPlugins
  | MarkdownItPlugins
  | MicromarkPlugins;

export function shouldLoadVersionedPlugins({
  version,
  strikeVersion,
  bundledVersionName,
}: PluginVersions) {
  return (
    (version !== "" && version !== bundledVersionName) ||
    (strikeVersion !== undefined && strikeVersion !== bundledVersionName)
  );
}

export function getPluginErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Failed to load plugin";
}

const moduleCache = new Map<string, unknown>();

function resolveExport(mod: unknown, key: string): unknown {
  if (mod && typeof mod === "object") {
    const record = mod as Record<string, unknown>;
    if (key in record) return record[key];
    const nestedDefault = record.default as Record<string, unknown> | undefined;
    if (nestedDefault && key in nestedDefault) return nestedDefault[key];
  }
  return undefined;
}

function resolveDefault(mod: unknown): unknown {
  if (mod && typeof mod === "object" && "default" in mod) {
    return (mod as { default?: unknown }).default;
  }
  return undefined;
}

function normalizeMarkdownItPlugin(mod: unknown): MarkdownItPlugin {
  const candidate = resolveDefault(mod) ?? mod;
  if (typeof candidate === "function") return candidate as MarkdownItPlugin;
  const nestedDefault = resolveDefault(candidate);
  if (typeof nestedDefault === "function") {
    return nestedDefault as MarkdownItPlugin;
  }
  throw new Error("Invalid markdown-it plugin module");
}

function normalizeMarkedPlugin(mod: unknown): MarkedPlugin {
  const candidate = resolveDefault(mod) ?? mod;
  if (typeof candidate === "function") return candidate as MarkedPlugin;
  const nestedDefault = resolveDefault(candidate);
  if (typeof nestedDefault === "function") {
    return nestedDefault as MarkedPlugin;
  }
  throw new Error("Invalid marked plugin module");
}

function normalizeMicromarkExtension(
  mod: unknown,
  exportName: string,
): () => MicromarkExtension {
  const candidate = resolveExport(mod, exportName);
  if (typeof candidate === "function") {
    return candidate as () => MicromarkExtension;
  }
  throw new Error(`Invalid micromark extension module: ${exportName}`);
}

async function importFromEsmRun<T>(
  packageName: string,
  version: string,
): Promise<T> {
  const key = `${packageName}@${version}`;
  const cached = moduleCache.get(key);
  if (cached) return cached as T;
  const mod = await import(
    /* @vite-ignore */ `https://esm.run/${packageName}@${version}`
  );
  moduleCache.set(key, mod);
  return mod as T;
}

async function loadMarkdownItPlugin(
  version: string,
  bundledVersionName: string,
): Promise<MarkdownItPlugin> {
  if (version === bundledVersionName) {
    return markdownItCjkFriendlyPlugin;
  }
  const mod = await importFromEsmRun<unknown>(
    "markdown-it-cjk-friendly",
    version,
  );
  return normalizeMarkdownItPlugin(mod);
}

async function loadMarkedPlugin(
  version: string,
  bundledVersionName: string,
): Promise<MarkedPlugin> {
  if (version === bundledVersionName) {
    return markedCjkFriendly;
  }
  const mod = await importFromEsmRun<unknown>("marked-cjk-friendly", version);
  return normalizeMarkedPlugin(mod);
}

async function loadMicromarkExtension(
  packageName: string,
  exportName: string,
  bundledFactory: () => MicromarkExtension,
  version: string,
  bundledVersionName: string,
) {
  if (version === bundledVersionName || version === "") {
    return bundledFactory;
  }
  const mod = await importFromEsmRun<unknown>(packageName, version);
  return normalizeMicromarkExtension(mod, exportName);
}

export async function loadPlugins(
  engineFamily: MarkdownEngineFamily,
  { version, strikeVersion, bundledVersionName }: PluginVersions,
): Promise<LoadedPlugins> {
  if (engineFamily === "marked") {
    const plugin = await loadMarkedPlugin(version, bundledVersionName);
    return { type: "marked", plugin };
  }
  if (engineFamily === "markdown-it") {
    const plugin = await loadMarkdownItPlugin(version, bundledVersionName);
    return { type: "markdown-it", plugin };
  }
  const [cjkFriendlyFactory, gfmStrikethroughCjkFriendlyExt] =
    await Promise.all([
      loadMicromarkExtension(
        "micromark-extension-cjk-friendly",
        "cjkFriendlyExtension",
        cjkFriendlyExtension,
        version,
        bundledVersionName,
      ),
      strikeVersion
        ? loadMicromarkExtension(
            strikethroughPackageName,
            "gfmStrikethroughCjkFriendly",
            gfmStrikethroughCjkFriendly,
            strikeVersion,
            bundledVersionName,
          )
        : null,
    ]);
  return {
    type: "micromark",
    cjkFriendlyExt: cjkFriendlyFactory(),
    gfmStrikethroughCjkFriendlyExt,
  };
}
