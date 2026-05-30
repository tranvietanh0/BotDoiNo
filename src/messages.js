import { dueDateLabel } from './date-utils.js';

export function escapeDiscordMentions(value) {
  return String(value).replaceAll('@', '@\u200b');
}

export function formatAmount(amount, currency) {
  const formatted = new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 2
  }).format(amount);

  return `${formatted} ${currency}`;
}

export function formatDebtLine(debt) {
  const parts = [
    `ID ${debt.id}`,
    `${formatAmount(debt.amount, debt.currency)}`,
    `người nợ: <@${debt.debtorId}>`,
    `chủ nợ: <@${debt.creditorId}>`,
    `hạn: ${dueDateLabel(debt.dueDate)}`
  ];

  if (debt.note) {
    parts.push(`ghi chú: ${escapeDiscordMentions(debt.note)}`);
  }

  return parts.join(' | ');
}

export function reminderMessage(debt) {
  const lines = [
    `Nhắc nhẹ <@${debt.debtorId}>: bạn có một khoản cần thanh toán cho <@${debt.creditorId}>.`,
    `Số tiền: ${formatAmount(debt.amount, debt.currency)}.`,
    `Hạn: ${dueDateLabel(debt.dueDate)}.`
  ];

  if (debt.note) {
    lines.push(`Ghi chu: ${escapeDiscordMentions(debt.note)}.`);
  }

  lines.push('Nếu đã thanh toán, vui lòng báo lại để cập nhật trạng thái.');
  return lines.join('\n');
}
