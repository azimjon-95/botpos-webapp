# BOT·POS WebApp

Telegram Mini App — Dashboard va Mijoz panel.

## O'rnatish
```bash
npm install
cp .env.example .env
npm start
```

## URL
- `?shop=<shopId>` — SaaS rejimida majburiy
- `?shop=abc123` → localStorage ga saqladi, keyingi sahifalardan ham o'qiydi

## Sahifalar
- `/` — Admin Dashboard (Telegram initData + shopId)
- `/customer` — Mijoz panel (cashback, katalog, QR)
- `/receipt` — Chek
- `/print` — Print Station
