import { type BenchResult, runBench } from "./bench";
import type { MarkdownProcessorName } from "./markdownRenderer";
import {
  getPluginErrorMessage,
  loadPlugins,
  type MarkdownEngineFamily,
  type PluginVersions,
  shouldLoadVersionedPlugins,
} from "./pluginLoader";

export interface MarkdownBenchSettings extends PluginVersions {
  engine: MarkdownProcessorName;
  gfm: boolean;
}

export type MarkdownBenchWorkerResult =
  | BenchResult
  | {
      success: false;
      error: string;
    };

self.addEventListener(
  "message",
  async (e: MessageEvent<[string, MarkdownBenchSettings]>) => {
    try {
      const [source, { gfm, engine, ...versions }] = e.data;
      const sanitizedGfm = Boolean(gfm);
      if (shouldLoadVersionedPlugins(versions)) {
        const engineFamily: MarkdownEngineFamily =
          engine === "markdown-exit" ? "markdown-it" : engine;
        const plugins = await loadPlugins(engineFamily, versions);
        self.postMessage(
          (await runBench(
            source,
            sanitizedGfm,
            engine,
            plugins,
          )) satisfies MarkdownBenchWorkerResult,
        );
        return;
      }
      self.postMessage(
        (await runBench(
          source,
          sanitizedGfm,
          engine,
        )) satisfies MarkdownBenchWorkerResult,
      );
    } catch (error) {
      self.postMessage({
        success: false,
        error: getPluginErrorMessage(error),
      } satisfies MarkdownBenchWorkerResult);
    }
  },
);

export default {};
