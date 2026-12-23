import { useQuery } from "@tanstack/solid-query";
import { gt } from "semver";
import { type Accessor, createMemo } from "solid-js";
import {
  type LoadedPlugins,
  loadPlugins,
  type MarkdownEngineFamily,
  type PluginVersions,
  shouldLoadVersionedPlugins,
} from "../workers/pluginLoader";

interface NPMVersionsInfo {
  tags: {
    next: string;
    latest: string;
  } & Record<string, string>;
  versions: string[];
}

export function toCjkFriendlyPackageName(engine: MarkdownEngineFamily) {
  switch (engine) {
    case "marked":
      return "marked-cjk-friendly";
    case "markdown-it":
      return "markdown-it-cjk-friendly";
    case "micromark":
      return "micromark-extension-cjk-friendly";
  }
}

function getVersionCandidates(
  packageVersionsInfo: NPMVersionsInfo,
  bundledVersionName: string,
) {
  const latestVersion = packageVersionsInfo.tags.latest;
  let nextVersion: string | null = packageVersionsInfo.tags.next ?? null;
  const candidates = [latestVersion];
  if (nextVersion && gt(nextVersion, latestVersion)) {
    candidates.push(nextVersion);
  } else {
    nextVersion = null;
  }
  candidates.push(bundledVersionName);
  candidates.push(
    ...packageVersionsInfo.versions.filter(
      (version) => version !== latestVersion && version !== nextVersion,
    ),
  );
  return candidates;
}

async function fetchPackageVersions(
  packageName: string,
): Promise<NPMVersionsInfo> {
  const response = await fetch(
    `https://data.jsdelivr.com/v1/package/npm/${packageName}`,
  );
  if (!response.ok) {
    throw new Error(`Failed to load versions (${response.status})`);
  }
  return (await response.json()) as NPMVersionsInfo;
}

export function usePlaygroundVersionList(
  packageName: Accessor<string>,
  bundledVersionName: Accessor<string>,
  enabled: Accessor<boolean> = () => true,
) {
  const query = useQuery(() => {
    const name = packageName();
    return {
      queryKey: ["playground", "versions", name],
      queryFn: () => fetchPackageVersions(name),
      enabled: enabled(),
      staleTime: 1000 * 60 * 5,
      retry: false,
    };
  });

  const candidates = createMemo(() => {
    if (query.data) {
      return getVersionCandidates(query.data, bundledVersionName());
    }
    if (query.error) {
      return [bundledVersionName()];
    }
    return [];
  });

  const preferredVersion = createMemo(
    () => query.data?.tags.latest ?? bundledVersionName(),
  );
  const isPending = createMemo(
    () => query.isPending && !query.data && !query.error,
  );

  return {
    candidates,
    isPending,
    preferredVersion,
  };
}

export function usePlaygroundPluginQuery(
  engineFamily: Accessor<MarkdownEngineFamily>,
  versions: Accessor<PluginVersions>,
  isVersionReady: Accessor<boolean>,
) {
  return useQuery(() => {
    const family = engineFamily();
    const selectedVersions = versions();
    return {
      queryKey: ["playground", "plugins", family, selectedVersions],
      enabled: isVersionReady() && shouldLoadVersionedPlugins(selectedVersions),
      queryFn: (): Promise<LoadedPlugins> =>
        loadPlugins(family, selectedVersions),
      staleTime: Number.POSITIVE_INFINITY,
      gcTime: 1000 * 60 * 30,
      retry: false,
    };
  });
}
