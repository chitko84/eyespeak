import { AppConfig } from "@/config/AppConfig";

const IS_PROD = process.env.NODE_ENV === "production";

/**
 * Strips large objects or limits string length to keep logs clean
 */
const sanitize = (data: any) => {
  if (data === undefined) return "";
  const str = JSON.stringify(data);
  return str.length > 200 ? str.substring(0, 200) + "..." : str;
};

const getTimestamp = () => new Date().toISOString();

export const Logger = {
  logInfo: (component: string, message: string, data?: any) => {
    if (!AppConfig.features.enableLogging) return;
    
    console.log(
      `%c[${getTimestamp()}] [${component}] %c${message}`,
      "color: #6366f1; font-weight: bold;",
      "color: inherit;",
      data ? sanitize(data) : ""
    );
  },

  logGenAICall: (model: string, prompt: string, config: any, output: string) => {
    if (!AppConfig.features.enableLogging) return;

    console.groupCollapsed(
      `%c[${getTimestamp()}] [GenAI] %cCall to ${model}`,
      "color: #ec4899; font-weight: bold;",
      "color: inherit;"
    );
    console.log("Prompt:", prompt);
    console.log("Config:", config);
    console.log("Output:", sanitize(output));
    console.groupEnd();
  },

  logError: (component: string, error: any) => {
    // We usually want to log errors even in non-logging mode if it's production-breaking
    // but the request asked for a toggle. We'll respect enableLogging.
    if (!AppConfig.features.enableLogging && IS_PROD) return;

    console.error(
      `%c[${getTimestamp()}] [${component}] %cERROR:`,
      "color: #ef4444; font-weight: bold;",
      "color: inherit;",
      error
    );
  }
};
