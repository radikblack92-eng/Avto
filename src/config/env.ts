type RuntimeProcess = {
  env?: Record<string, string | undefined>;
};

const runtime = globalThis as typeof globalThis & {
  process?: RuntimeProcess;
};

export const LOGDRIVE_AI_PROXY_URL =
  runtime.process?.env?.EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL?.trim() ?? "";

export const LOGDRIVE_PROXY_API_KEY =
  runtime.process?.env?.EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY?.trim() ?? "";
