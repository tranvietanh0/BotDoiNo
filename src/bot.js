import { Client, Events, GatewayIntentBits, PermissionFlagsBits } from 'discord.js';
import { loadBotConfig } from './config.js';
import { todayKey, isIsoDate } from './date-utils.js';
import { createDebtId, loadDebts, saveDebts } from './storage.js';
import { formatDebtLine, reminderMessage } from './messages.js';

const config = loadBotConfig();

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

function isGuildManager(memberPermissions) {
  return memberPermissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

function canManageDebt(interaction, debt) {
  return debt.creditorId === interaction.user.id || isGuildManager(interaction.memberPermissions);
}

function activeGuildDebts(debts, guildId) {
  return debts.filter((debt) => debt.guildId === guildId && debt.status === 'open');
}

function findDebt(debts, guildId, id) {
  return debts.find((debt) => debt.guildId === guildId && debt.id === id);
}

function normalizeCurrency(value) {
  return (value || 'VND').trim().toUpperCase();
}

async function sendDebtReminder({ debt, interaction, forcePublic = false }) {
  const message = reminderMessage(debt);

  if (forcePublic) {
    await interaction.channel.send({ content: message });
    return 'kênh';
  }

  const user = await client.users.fetch(debt.debtorId);
  await user.send({ content: message });
  return 'dm';
}

async function handleAdd(interaction) {
  const debtor = interaction.options.getUser('debtor', true);
  const amount = interaction.options.getNumber('amount', true);
  const currency = normalizeCurrency(interaction.options.getString('currency'));
  const dueDate = interaction.options.getString('due');
  const note = interaction.options.getString('note')?.trim() || undefined;
  const publicReply = interaction.options.getBoolean('public') ?? false;

  if (debtor.bot) {
    await interaction.reply({ content: 'Không nên tạo khoản nợ cho bot.', ephemeral: true });
    return;
  }

  if (debtor.id === interaction.user.id) {
    await interaction.reply({ content: 'Bạn không cần tạo khoản nợ với chính mình.', ephemeral: true });
    return;
  }

  if (dueDate && !isIsoDate(dueDate)) {
    await interaction.reply({
      content: 'Hạn thanh toán phải đúng định dạng YYYY-MM-DD, ví dụ 2026-06-15.',
      ephemeral: true
    });
    return;
  }

  const debts = await loadDebts();
  const debt = {
    id: createDebtId(debts),
    guildId: interaction.guildId,
    creditorId: interaction.user.id,
    debtorId: debtor.id,
    amount,
    currency,
    dueDate: dueDate || undefined,
    note,
    status: 'open',
    createdAt: new Date().toISOString(),
    paidAt: undefined,
    reminderCount: 0,
    lastManualReminderAt: undefined,
    lastScheduledReminderDate: undefined
  };

  debts.push(debt);
  await saveDebts(debts);

  await interaction.reply({
    content: `Đã thêm khoản nợ: ${formatDebtLine(debt)}`,
    ephemeral: !publicReply
  });
}

async function handleList(interaction) {
  const scope = interaction.options.getString('scope') || 'lent';
  const publicReply = interaction.options.getBoolean('public') ?? false;
  const debts = activeGuildDebts(await loadDebts(), interaction.guildId);

  let visibleDebts;
  if (scope === 'owed') {
    visibleDebts = debts.filter((debt) => debt.debtorId === interaction.user.id);
  } else if (scope === 'all') {
    if (!isGuildManager(interaction.memberPermissions)) {
      await interaction.reply({
        content: 'Bạn cần quyền Manage Server để xem tất cả khoản nợ đang mở.',
        ephemeral: true
      });
      return;
    }
    visibleDebts = debts;
  } else {
    visibleDebts = debts.filter((debt) => debt.creditorId === interaction.user.id);
  }

  if (visibleDebts.length === 0) {
    await interaction.reply({ content: 'Không có khoản nợ nào trong phạm vi này.', ephemeral: true });
    return;
  }

  const lines = visibleDebts.slice(0, 20).map(formatDebtLine);
  const suffix = visibleDebts.length > 20 ? `\n...và ${visibleDebts.length - 20} khoản khác.` : '';

  await interaction.reply({
    content: `${lines.join('\n')}${suffix}`,
    ephemeral: !publicReply
  });
}

async function handleRemind(interaction) {
  const id = interaction.options.getString('id', true);
  const forcePublic = interaction.options.getBoolean('public') ?? false;
  const debts = await loadDebts();
  const debt = findDebt(debts, interaction.guildId, id);

  if (!debt || debt.status !== 'open') {
    await interaction.reply({ content: 'Không tìm thấy khoản nợ đang mở với ID này.', ephemeral: true });
    return;
  }

  if (!canManageDebt(interaction, debt)) {
    await interaction.reply({ content: 'Chỉ chủ nợ hoặc quản lý server mới có thể gửi nhắc nợ.', ephemeral: true });
    return;
  }

  const cooldownMs = config.manualReminderCooldownHours * 60 * 60 * 1000;
  if (debt.lastManualReminderAt) {
    const elapsedMs = Date.now() - Date.parse(debt.lastManualReminderAt);
    if (elapsedMs < cooldownMs) {
      const waitHours = Math.ceil((cooldownMs - elapsedMs) / (60 * 60 * 1000));
      await interaction.reply({
        content: `Khoản nợ này đã được nhắc gần đây. Hãy đợi khoảng ${waitHours} giờ nữa.`,
        ephemeral: true
      });
      return;
    }
  }

  try {
    const destination = await sendDebtReminder({ debt, interaction, forcePublic });
    debt.lastManualReminderAt = new Date().toISOString();
    debt.reminderCount += 1;
    await saveDebts(debts);

    await interaction.reply({
      content: destination === 'dm' ? 'Đã gửi nhắc nhở qua DM.' : 'Đã gửi nhắc nhở trong kênh này.',
      ephemeral: true
    });
  } catch {
    await interaction.reply({
      content: 'Không gửi được DM. Thử lại với tùy chọn public:true để nhắc trong kênh hiện tại.',
      ephemeral: true
    });
  }
}

async function handlePaid(interaction) {
  const id = interaction.options.getString('id', true);
  const debts = await loadDebts();
  const debt = findDebt(debts, interaction.guildId, id);

  if (!debt || debt.status !== 'open') {
    await interaction.reply({ content: 'Không tìm thấy khoản nợ đang mở với ID này.', ephemeral: true });
    return;
  }

  if (!canManageDebt(interaction, debt)) {
    await interaction.reply({
      content: 'Chỉ chủ nợ hoặc quản lý server mới có thể đánh dấu đã thanh toán.',
      ephemeral: true
    });
    return;
  }

  debt.status = 'paid';
  debt.paidAt = new Date().toISOString();
  await saveDebts(debts);

  await interaction.reply({ content: `Đã đánh dấu đã thanh toán: ID ${debt.id}.`, ephemeral: true });
}

async function handleRemove(interaction) {
  const id = interaction.options.getString('id', true);
  const debts = await loadDebts();
  const index = debts.findIndex((debt) => debt.guildId === interaction.guildId && debt.id === id);

  if (index === -1) {
    await interaction.reply({ content: 'Không tìm thấy khoản nợ với ID này.', ephemeral: true });
    return;
  }

  const debt = debts[index];
  if (!canManageDebt(interaction, debt)) {
    await interaction.reply({ content: 'Chỉ chủ nợ hoặc quản lý server mới có thể xóa khoản nợ.', ephemeral: true });
    return;
  }

  debts.splice(index, 1);
  await saveDebts(debts);

  await interaction.reply({ content: `Đã xóa khoản nợ ID ${id}.`, ephemeral: true });
}

async function handleDebtCommand(interaction) {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === 'add') return handleAdd(interaction);
  if (subcommand === 'list') return handleList(interaction);
  if (subcommand === 'remind') return handleRemind(interaction);
  if (subcommand === 'paid') return handlePaid(interaction);
  if (subcommand === 'remove') return handleRemove(interaction);

  await interaction.reply({ content: 'Lệnh không hợp lệ.', ephemeral: true });
}

async function runScheduledReminders() {
  const today = todayKey(config.timezone);
  const debts = await loadDebts();
  let changed = false;

  for (const debt of debts) {
    if (debt.status !== 'open') continue;
    if (!debt.dueDate || debt.dueDate > today) continue;
    if (debt.lastScheduledReminderDate === today) continue;

    const message = reminderMessage(debt);
    let sent = false;

    try {
      const user = await client.users.fetch(debt.debtorId);
      await user.send({ content: message });
      sent = true;
    } catch {
      if (config.reminderChannelId) {
        try {
          const channel = await client.channels.fetch(config.reminderChannelId);
          if (channel?.isTextBased()) {
            await channel.send({ content: message });
            sent = true;
          }
        } catch {
          sent = false;
        }
      }
    }

    if (sent) {
      debt.lastScheduledReminderDate = today;
      debt.reminderCount += 1;
      changed = true;
    }
  }

  if (changed) {
    await saveDebts(debts);
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}.`);

  const intervalMs = config.reminderIntervalMinutes * 60 * 1000;
  setInterval(() => {
    runScheduledReminders().catch((error) => {
      console.error('Scheduled reminder failed:', error);
    });
  }, intervalMs);

  runScheduledReminders().catch((error) => {
    console.error('Initial scheduled reminder failed:', error);
  });
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'debt') return;

  try {
    await handleDebtCommand(interaction);
  } catch (error) {
    console.error('Interaction failed:', error);

    const response = {
      content: 'Có lỗi xảy ra khi xử lý lệnh.',
      ephemeral: true
    };

    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(response);
    } else {
      await interaction.reply(response);
    }
  }
});

await client.login(config.token);
