import { FileCollection, VizId } from "@vizhub/viz-types";
import { generateRequestId } from "./generateRequestId";
import { BuildWorkerMessage } from "./types";
import {
  BuildResult,
  RuntimeProxyRoute,
} from "../build/types";

export const setupBuild =
  ({
    worker,
    setBuildErrorMessage,
  }: {
    worker: Worker;
    setBuildErrorMessage?: (error: string | null) => void;
  }) =>
  ({
    files,
    enableSourcemap,
    vizId,
    proxyRoutes,
  }: {
    files: FileCollection;
    enableSourcemap: boolean;
    vizId?: VizId;
    proxyRoutes?: RuntimeProxyRoute[];
  }): Promise<BuildResult | undefined> => {
    const requestId = generateRequestId();
    return new Promise<BuildResult | undefined>(
      (resolve) => {
        const buildListener = (e: MessageEvent) => {
          const data: BuildWorkerMessage = e.data;
          if (
            data.type === "buildResponse" &&
            data.requestId === requestId
          ) {
            worker.removeEventListener(
              "message",
              buildListener,
            );

            const buildResult: BuildResult | undefined =
              data.buildResult;
            const error: string | undefined = data.error;

            if (error) {
              setBuildErrorMessage?.(error);
            } else {
              setBuildErrorMessage?.(null);
            }

            resolve(buildResult);
          }
        };

        worker.addEventListener("message", buildListener);

        const message: BuildWorkerMessage = {
          type: "buildRequest",
          files,
          enableSourcemap,
          requestId,
          vizId,
          ...(proxyRoutes?.length ? { proxyRoutes } : {}),
        };
        worker.postMessage(message);
      },
    );
  };
