# Putting Navika Nest on an Oracle Cloud server

## You need
- An Oracle Always Free VM (Ampere, Ubuntu) with a public IP
- A domain name, with an A record pointing to that IP (needed for HTTPS and Razorpay)
- Razorpay account (test keys first), a Telegram bot from @BotFather, and an SMTP login for emails

## Once
1. In the Oracle console, open ingress TCP 80 and 443 in the VM's security list.
2. On the server, open the same ports in its own firewall:
   `sudo iptables -I INPUT 6 -p tcp -m multiport --dports 80,443 -j ACCEPT && sudo netfilter-persistent save`
3. Install Docker: `curl -fsSL https://get.docker.com | sudo sh && sudo usermod -aG docker $USER` (log in again).
4. Copy this folder to the server, then `cp .env.example .env` and fill it in.
   Use `openssl rand -hex 32` for AUTH_SECRET and `openssl rand -hex 24` for POSTGRES_PASSWORD.
   SITE_URL is `https://your-domain`, DOMAIN is `your-domain`.
5. `docker compose up -d --build`

## Connect the services
After **any** change to `.env`, run `docker compose up -d`; running containers do not re-read it.

- **Telegram:** send your bot any message. It replies with your chat id. Put it in TELEGRAM_CHAT_ID, then `docker compose up -d`.
- **Razorpay:** add the API keys. Add a webhook to `https://your-domain/api/razorpay`, event `order.paid`,
  and copy its secret into RAZORPAY_WEBHOOK_SECRET. Turn on automatic payment capture.
- **Backups:** `crontab -e`, then `30 2 * * * /path/to/navika-nest/scripts/backup.sh`

## Update later
Copy the new code over, then `docker compose up -d --build`. Data and photos are kept.

## Restore a backup
`docker compose exec -T db pg_restore -U navika -d navika --clean --if-exists < backups/db-DATE.dump`

Then the product photos:
`docker compose exec -T app tar -xz -C /data < backups/uploads-DATE.tar.gz`

## Run it on your own computer
Start any Postgres, `cp .env.example .env.local`, fill it in, then `npm run setup` and `npm run dev -- -p 3100`.
`npm test` writes test orders, so point it at a throwaway database only.
