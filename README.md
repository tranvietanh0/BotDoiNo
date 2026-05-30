# BotDoiNo

Bot Discord nhac nho cac khoan no bang slash commands. Bot nay chi ghi nhan va gui nhac nho lich su, co cooldown de tranh spam.

## Chuc nang

- `/debt add` them khoan no moi.
- `/debt list` xem cac khoan minh cho vay, minh dang no, hoac tat ca neu co quyen Manage Server.
- `/debt remind` gui nhac nho qua DM, hoac gui trong kenh hien tai khi bat `public:true`.
- `/debt paid` danh dau da thanh toan.
- `/debt remove` xoa khoan nhap sai.
- Tu dong nhac moi ngay voi cac khoan da den han hoac qua han.

## Cai dat

```bash
npm install
copy .env.example .env
```

Sua `.env`:

```env
DISCORD_TOKEN=token_bot_cua_ban
DISCORD_CLIENT_ID=application_client_id
DISCORD_PUBLIC_KEY=application_public_key
DISCORD_GUILD_ID=server_id_de_test
TIMEZONE=Asia/Bangkok
```

## Tao bot tren Discord

1. Tao application tai Discord Developer Portal.
2. Tao bot va copy token vao `DISCORD_TOKEN`.
3. Bat OAuth2 scope `bot` va `applications.commands`.
4. Moi bot vao server voi quyen gui tin nhan.
5. Copy Application ID vao `DISCORD_CLIENT_ID`.
6. Khi test, copy Server ID vao `DISCORD_GUILD_ID` de slash commands cap nhat nhanh.

## Dang ky slash commands

```bash
npm run deploy:commands
```

Neu co `DISCORD_GUILD_ID`, lenh se duoc dang ky rieng cho server do. Neu bo trong, lenh se dang ky global va co the mat mot luc moi hien.

## Chay bot

```bash
npm start
```

Du lieu duoc luu tai `data/debts.json`.

## Luu y van hanh

- Nhac thu cong co cooldown mac dinh 6 gio moi khoan.
- Nhac tu dong toi da 1 lan/ngay moi khoan den han.
- Mac dinh bot uu tien gui DM. Neu DM bi khoa, bot chi gui vao kenh fallback khi ban dat `REMINDER_CHANNEL_ID`.
- Nen dung noi dung ghi chu ngan gon, khong dua thong tin nhay cam len server cong khai.
