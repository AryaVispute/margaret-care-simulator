import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
// No licence key is set, so Remotion sends no usage reports: https://www.remotion.dev/docs/telemetry
