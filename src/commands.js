import { PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

export const commands = [
  new SlashCommandBuilder()
    .setName('debt')
    .setDescription('Quản lý và nhắc nhở các khoản nợ.')
    .addSubcommand((subcommand) =>
      subcommand
        .setName('add')
        .setDescription('Thêm một khoản nợ mới.')
        .addUserOption((option) =>
          option
            .setName('debtor')
            .setDescription('Người cần thanh toán')
            .setRequired(true)
        )
        .addNumberOption((option) =>
          option
            .setName('amount')
            .setDescription('Số tiền')
            .setRequired(true)
            .setMinValue(0.01)
        )
        .addStringOption((option) =>
          option
            .setName('currency')
            .setDescription('Đơn vị tiền tệ, ví dụ VND, USD')
            .setMaxLength(8)
        )
        .addStringOption((option) =>
          option
            .setName('due')
            .setDescription('Hạn thanh toán theo định dạng YYYY-MM-DD')
            .setMaxLength(10)
        )
        .addStringOption((option) =>
          option
            .setName('note')
            .setDescription('Ghi chú ngắn gọn')
            .setMaxLength(160)
        )
        .addBooleanOption((option) =>
          option
            .setName('public')
            .setDescription('Hiển thị thông báo cho mọi người trong kênh')
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('list')
        .setDescription('Xem danh sách khoản nợ liên quan đến bạn.')
        .addStringOption((option) =>
          option
            .setName('scope')
            .setDescription('Phạm vi cần xem')
            .addChoices(
              { name: 'Tôi cho vay', value: 'lent' },
              { name: 'Tôi đang nợ', value: 'owed' },
              { name: 'Tất cả đang mở (quản lý server)', value: 'all' }
            )
        )
        .addBooleanOption((option) =>
          option
            .setName('public')
            .setDescription('Hiển thị danh sách cho mọi người trong kênh')
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('remind')
        .setDescription('Gửi nhắc nhở lịch sự cho một khoản nợ.')
        .addStringOption((option) =>
          option
            .setName('id')
            .setDescription('ID khoản nợ')
            .setRequired(true)
        )
        .addBooleanOption((option) =>
          option
            .setName('public')
            .setDescription('Gửi trong kênh hiện tại thay vì DM')
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('paid')
        .setDescription('Đánh dấu khoản nợ đã thanh toán.')
        .addStringOption((option) =>
          option
            .setName('id')
            .setDescription('ID khoản nợ')
            .setRequired(true)
        )
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('remove')
        .setDescription('Xóa một khoản nợ bị nhập sai.')
        .addStringOption((option) =>
          option
            .setName('id')
            .setDescription('ID khoản nợ')
            .setRequired(true)
        )
    )
].map((command) =>
  command.setDefaultMemberPermissions(PermissionFlagsBits.SendMessages).toJSON()
);
