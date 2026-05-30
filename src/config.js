import 'dotenv/config';

function optionalString(name) {
  const value = process.env[name]?.trim();
  return value || undefined;
}

function requiredString(name) {
  const value = optionalString(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function numberFromEnv(name, fallback) {
  const raw = optionalString(name);
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number.`);
  }
  return value;
}

export function loadBotConfig() {
  return {
    token: requiredString('DISCORD_TOKEN'),
    clientId: optionalString('DISCORD_CLIENT_ID'),
    guildId: optionalString('DISCORD_GUILD_ID'),
    reminderChannelId: optionalString('REMINDER_CHANNEL_ID'),
    timezone: optionalString('TIMEZONE') ?? 'Asia/Bangkok',
    reminderIntervalMinutes: numberFromEnv('REMINDER_INTERVAL_MINUTES', 60),
    manualReminderCooldownHours: numberFromEnv('MANUAL_REMINDER_COOLDOWN_HOURS', 6)
  };
}

export function loadDeployConfig() {
  return {
    token: requiredString('DISCORD_TOKEN'),
    clientId: requiredString('DISCORD_CLIENT_ID'),
    guildId: optionalString('DISCORD_GUILD_ID')
  };
}
