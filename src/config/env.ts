import Constants from "expo-constants";

type RuntimeProcess = {
  env?: Record<string, string | undefined>;
};

const runtime = globalThis as typeof globalThis & {
  process?: RuntimeProcess;
};

const extra = Constants.expoConfig?.extra as
  | {
      logdriveAiProxyUrl?: string;
      logdriveProxyApiKey?: string;
      logdriveSentryDsn?: string;
    }
  | undefined;

// Native builds bake proxy settings into expo.extra; Metro dev may inject stale .env values.
export const LOGDRIVE_AI_PROXY_URL =
  extra?.logdriveAiProxyUrl?.trim() ||
  runtime.process?.env?.EXPO_PUBLIC_LOGDRIVE_AI_PROXY_URL?.trim() ||
  "";

export const LOGDRIVE_PROXY_API_KEY =
  extra?.logdriveProxyApiKey?.trim() ||
  runtime.process?.env?.EXPO_PUBLIC_LOGDRIVE_PROXY_API_KEY?.trim() ||
  "";

export const LOGDRIVE_SENTRY_DSN =
  runtime.process?.env?.EXPO_PUBLIC_SENTRY_DSN?.trim() ||
  extra?.logdriveSentryDsn?.trim() ||
  "";
