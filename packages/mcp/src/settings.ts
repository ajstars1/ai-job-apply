import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

/** Where ai-job-apply reads your profile and writes resumes and the tracker. */
export interface Settings {
  readonly profile: string;
  readonly outputDir: string;
}

export type SettingKey = keyof Settings;
export const SETTING_KEYS: readonly SettingKey[] = ['profile', 'outputDir'];

type Env = Readonly<Record<string, string | undefined>>;

/** `~/.ai-job-apply`, or `~/.applypilot` for setups made before the rename. */
export const appHome = (home = os.homedir()): string => {
  const current = path.join(home, '.ai-job-apply');
  const legacy = path.join(home, '.applypilot');
  return !existsSync(current) && existsSync(legacy) ? legacy : current;
};
export const configPath = (env: Env = process.env, home = os.homedir()): string => env.AI_JOB_APPLY_CONFIG ?? env.APPLYPILOT_CONFIG ?? path.join(appHome(home), 'config.json');

const expand = (value: string, home: string): string => path.resolve(value === '~' || value.startsWith('~/') ? path.join(home, value.slice(1)) : value);

export const defaultSettings = (home = os.homedir()): Settings => ({
  profile: path.join(appHome(home), 'profile.yaml'),
  outputDir: path.join(appHome(home), 'applications'),
});

const readConfig = async (file: string): Promise<Record<string, unknown>> => {
  try {
    const data: unknown = JSON.parse(await readFile(file, 'utf8'));
    return typeof data === 'object' && data !== null && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

/** Defaults, then ~/.ai-job-apply/config.json, then AI_JOB_APPLY_PROFILE / AI_JOB_APPLY_OUTPUT_DIR. */
export const loadSettings = async (env: Env = process.env, home = os.homedir()): Promise<Settings> => {
  const file = await readConfig(configPath(env, home));
  const pick = (key: SettingKey, envValue: string | undefined): string => {
    const raw = envValue ?? file[key];
    return typeof raw === 'string' && raw ? expand(raw, home) : defaultSettings(home)[key];
  };
  return {
    profile: pick('profile', env.AI_JOB_APPLY_PROFILE ?? env.APPLYPILOT_PROFILE),
    outputDir: pick('outputDir', env.AI_JOB_APPLY_OUTPUT_DIR ?? env.APPLYPILOT_OUTPUT_DIR),
  };
};

export const saveSetting = async (key: SettingKey, value: string, env: Env = process.env, home = os.homedir()): Promise<string> => {
  const file = configPath(env, home);
  const resolved = expand(value, home);
  const current = await readConfig(file);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify({ ...current, [key]: resolved }, null, 2)}\n`, { mode: 0o600 });
  return resolved;
};
