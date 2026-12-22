# Ailexity Digital Menu

Restaurants get a personalised menu that guests open by scanning a table QR code. View only: no ordering, cart or payments.

| Route | Who uses it |
| --- | --- |
| `/` | Landing page for restaurant owners |
| `/m/[slug]` | Public menu (cached, refreshed after every edit) |
| `/login` | Owner and admin sign-in |
| `/dashboard` | Owner panel. Admins open any restaurant with `?r={id}` |
| `/admin` | Super-admin panel |

Built with Next.js 14, TypeScript, Tailwind CSS and SQLite. It runs on one server with no outside services. Everything that must be kept is in one folder:

```
data/
  menu.db      accounts, restaurants, menus and scans
  uploads/     photos
  backups/     created by npm run backup
```

The database is created, with Demo Cafe in it, the first time the app is opened.

## Run it on your computer

Needs Node.js 22 or newer.

```bash
npm install
npm run admin -- you@example.com   # prints your admin password
npm run dev                        # http://localhost:3000
```

## Put it on a server

Use a **Linux** server with at least 2 GB of memory, and point your domain's DNS at it. Do not host it on Windows: Next.js 14 has a critical security hole there with no fix.

Copy the project to the server, then create the settings file:

```bash
cp .env.example .env    # set the domain and WhatsApp number
```

### Option A: Docker (simplest)

Includes a web server that sets up HTTPS by itself. Ports 80 and 443 must be free and open.

```bash
docker compose up -d --build
docker compose exec app npm run admin -- you@example.com
```

Update later by copying the new code and running `docker compose up -d --build` again. Data is kept in a Docker volume. `docker compose down -v` deletes that volume, so never use `-v`.

### Option B: Node.js, systemd and nginx

Use this if nginx already runs on the server. Commands assume the project is in `/opt/ailexity-menu`.

```bash
sudo useradd --system menu
sudo chown -R menu /opt/ailexity-menu && cd /opt/ailexity-menu
sudo -u menu env HOME=/tmp npm ci
sudo -u menu env HOME=/tmp npm run build
sudo -u menu env HOME=/tmp npm run admin -- you@example.com

sudo cp deploy/ailexity-menu.service /etc/systemd/system/
sudo systemctl enable --now ailexity-menu

sudo cp deploy/nginx.conf /etc/nginx/sites-available/ailexity-menu   # set your domain in it
sudo ln -s /etc/nginx/sites-available/ailexity-menu /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d menu.example.com
```

Update later by copying the new code over the old (keep `data/` and `.env`), repeating `npm ci` and `npm run build`, then `sudo systemctl restart ailexity-menu`.

Run only one copy of the app. Rate limits and cached menus are held by that one process.

### Settings

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Final public address, such as `menu.example.com` or `https://example.com/menu`. `https://` is optional |
| `NEXT_PUBLIC_WHATSAPP` | WhatsApp number with country code, digits only |
| `DATA_DIR` | Optional. Where to keep the data folder. With systemd, add the folder to `ReadWritePaths` too |
| `GEMINI_API_KEY` | Optional. Turns on **Scan menu card** in the owner dashboard. Free key from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | Optional. The Gemini model that reads menu photos. Defaults to `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODELS` | Optional. Models tried, in order, when that one is overloaded or out of free quota. Comma-separated. Defaults to `gemini-3.5-flash-lite`; `none` turns it off |
| `SUPER_ADMIN_EMAILS` | Optional. Admin emails, comma-separated, that can change the menu-scanning AI settings in the admin panel. Defaults to `ailexity.menu@gmail.com` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional. Both together turn on **Sign in with Google**. See below |

The two `NEXT_PUBLIC_` values are fixed at build time, so build again after changing them.

The super admin can also change the Gemini key and models under **Menu scanning** in the admin panel, with a **Test** button that tries each model. Values saved there take priority over `.env` and apply to the next scan without a restart; clearing a field goes back to `.env`. A saved key is kept in the database, so backups of `data/` contain it too.

If the address has a path, such as `/menu`, the whole app moves under it: pages, photos, QR codes and sign-in. Use Option B for this, with the `location /menu` block at the end of `deploy/nginx.conf`. The web server in Option A needs a domain to itself.

### Sign in with Google

Owners and admins can sign in with the Gmail address on their account instead of a password. It never creates an account: an address that is not in the admin panel is turned away.

1. In [Google Cloud](https://console.cloud.google.com/auth/overview), create a project and set up the consent screen. Choose **External** for the audience.
2. Under **Clients**, create an OAuth client of type **Web application**.
3. Under **Authorised redirect URIs**, add your `NEXT_PUBLIC_SITE_URL` followed by `/api/auth/google/callback`, such as `https://menu.example.com/api/auth/google/callback`. For your own computer, also add `http://localhost:3000/api/auth/google/callback`. It must match exactly.
4. Copy the client ID and secret into `.env` and restart the app. With Docker, run `docker compose up -d`.
5. Under **Audience**, press **Publish app**. Until then, only the test users listed there can sign in.

Only Gmail and Google Workspace addresses work. Owners with any other email use their password.

## Back up

Nobody else holds a copy of this data, so set this up before the first real customer.

`npm run backup` safely copies the live database into `data/backups` and keeps the newest 14. Run it every night with cron:

```cron
# Docker
0 3 * * * cd /opt/ailexity-menu && docker compose exec -T app npm run backup
# Node.js (in the menu user's crontab)
0 3 * * * cd /opt/ailexity-menu && npm run backup
```

A backup on the same server is lost if the server is lost. Also copy `data/backups` and `data/uploads` to another machine regularly. With Docker, `docker compose cp app:/data ./menu-data` copies it all out.

To restore: stop the app, replace `menu.db` with a backup file renamed to `menu.db`, delete `menu.db-wal` and `menu.db-shm` if they exist, put `uploads/` back, and start the app.

## Before you launch

- Add real owner quotes under **Testimonials** in the admin panel (super admin only), with each owner's permission. The "What owners say" section stays off the home page until at least one is shown. Changes appear on the site straight away.
- Have the privacy policy (`app/privacy/page.tsx`) and terms (`app/terms/page.tsx`) reviewed. The business name, city, email and refund rule they use are under `LEGAL` in `lib/site.ts`.
- Set your Instagram link in `lib/site.ts`. Prices are in the same file.
- Read the pricing copy in `components/landing/pricing.tsx` and the FAQ against the assumptions below.
- Scan a QR code from the dashboard with a phone before printing any.

## Everyday tasks

- **Owner forgot their password:** press **New password** next to the restaurant in the admin panel and send them the details. There is no reset email.
- **Demo Cafe owner login:** run `OWNER_PASSWORD='...' npm run demo-owner -- owner@example.com 9800000000 instagram_name` on the server. It sets the login, phone, WhatsApp and Instagram of the demo store. Run it again to change them.
- **Admin forgot their password:** run `npm run admin -- you@example.com` on the server again. The same command adds another admin.
- **Renewal paid:** press **+1 year**. It records one ₹600 renewal and moves the date. Editing the date directly records no payment.
- **Renewal not paid:** press **Suspend**. Nothing is suspended automatically.
- **Printing QR codes:** in the dashboard, open **QR code** and scroll to **Print on A4**. Pick 1, 2 or 4 codes on a page, then **Print** or **Download PDF**. Each one has the restaurant name, the code and "See our menu", with dashed lines to cut along. Set `NEXT_PUBLIC_SITE_URL` to the live domain first, because the code contains that address.
- **Adding a printed menu:** in the dashboard, press **Scan menu card** and pick a photo of each page. Gemini reads the sections, dishes, prices and veg marks, and writes a short description for each dish that has none printed (marked "Written by AI" on the review screen); the owner checks and edits the list, then adds it in one go. Sections with the same name as an existing category are added to it. Photos go to Google and are not saved here. On Google's free tier, Google may use them to improve its products and the daily number of scans is limited for the whole server; each account can scan 30 photos an hour. The key is read when the app starts, so restart after setting it.

## Changing the look

Brand colours are in `tailwind.config.ts`: black, orange, dark gray and light gray, plus a few tints. New restaurants start with `DEFAULT_THEME` in `lib/color.ts`, and owners can change their own menu colour. The font is Inter Tight, bundled in `app/fonts` under its open licence.

## Changing the database

Add a new numbered file to `db/migrations`, such as `003_add_hours.sql`. It is applied once, the next time the app starts. Never edit or remove a file that has already run on the server.

## Assumptions

**Pricing**

- Lifetime (₹6,000) includes setup and has no yearly fee.
- A new yearly restaurant gets a renewal date one year after it is created, so the first ₹600 is due then.
- Estimated revenue is ₹2,500 for each yearly restaurant with setup paid, ₹6,000 for each lifetime restaurant, and ₹600 for each recorded renewal. If a yearly restaurant moves to lifetime, its earlier setup fee is no longer counted.

**Data and access**

- `restaurants.renewals_paid` was added to the requested schema, because revenue per renewal cannot be worked out from the date alone.
- Owners cannot change their plan, status, billing fields or menu link. The server actions enforce this, not only the interface.
- Each owner account belongs to one restaurant.
- Google sign-in matches accounts by email and asks Google only for the email address.
- Sign-in lasts 30 days. Changing a password signs out other devices. Passwords are stored hashed (scrypt).
- Wi-Fi details appear on the public menu, so restaurants should use a guest network.
- Deleting a category deletes its dishes.

**Scans**

- One scan is counted per browser tab session. The landing page preview is not counted.
- "Today" and "last 7 days" use Indian time.
- Rate limits are held in memory and reset when the app restarts. Scans allow 30 a minute per IP address, because guests on restaurant Wi-Fi share one. Sign-in allows 10 tries per IP address and 5 per email every 5 minutes.

**Photos and printing**

- Photos are shrunk in the browser, then saved by the server as WebP at 1000px and 400px. JPG, PNG and WebP are accepted.
- The A5 PDF folds in half into a two-sided tent.
- Demo dish photos in `public/demo` are CC0 or CC BY. Their authors are listed in `public/demo/credits.txt`, which the footer links to. Keep that link while the photos are in use.

**Libraries and security**

- `better-sqlite3` (database), `sharp` (photos) and `zod` (validation) are used beyond the listed stack.
- Next.js 14 was requested but no longer gets security fixes, and `npm audit` lists open advisories for it. The built-in image optimizer is switched off here because two critical ones are in it. Others, mostly ways to overload the server, remain until the app moves to a supported version.
