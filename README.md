# Lankapak 2027 website

**Your one-time setup code: EED4-C7YQ-WPWY**

Upload what is *inside* the `public_html` folder. Keep this README off the server, because it holds the setup code.

## Put it online
1. **Back up the current WordPress site**, files and database.
2. Upload everything inside `public_html` to your web root (usually also called `public_html`). Say yes to replacing `.htaccess`. That file is hidden on some computers, so check that it was uploaded.
   Leave the old `wp-content` folder where it is for now.
3. Open `https://lankapak.com/admin/`, enter the setup code and choose your username and password. Do this straight away.
4. In the admin, open **Page photos** and press **Copy them now**. This copies the old pictures into the new site.
5. Check the site, then remove WordPress: `wp-admin`, `wp-includes`, `wp-content`, and the `wp-*.php`, `xmlrpc.php` and `index.php` files in the web root. Do not remove `admin`, `assets`, `data` or `uploads`.
6. Open `send.php` and check `SEND_FROM` (now `website@lankapak.com`). It must be a real address on your domain, or mail may go to spam. Then send yourself a test from each form.

Needs PHP 7.4 or newer with the GD image tools, which most WordPress hosting has. No database.
If saving fails, set the folders `data`, `uploads` and `assets/js` to permission 755 (or 775).

## Using the admin
- **Floor plan:** click one or more stalls, choose a status, type the company, save.
  - Available and Prominent: visitors can send an enquiry.
  - Tentative, Confirmed and Sponsor: visitors can't enquire. The company name shows for Confirmed and Sponsor only.
  - Not in use: the stall disappears from the public plan.
  - Private notes are never published.
- **Page photos:** replace or remove the photo in each spot.
- **Gallery:** add many photos at once, caption them, group them into albums, reorder and delete. The first five show on the home page.
- **Sponsors:** names, levels, logos and links.
- **Event details:** dates, venue, where form entries are sent, and your password.

## Good to know
- Stall positions come from the 2026 plan. The admin changes status, not position. A new hall layout needs new shapes in `assets/js/stalls.js`.
- Everyone shares one login.
- **Forgot the password?** Delete `data/login.php` on the server, then open `/admin/` and use the setup code again.
- **Undo a mistake:** the last 60 versions are in `data/backups`. Copy one over `data/content.php`, then save anything in the admin to publish it.
- **Updating the site files later:** never overwrite `data`, `uploads` or `assets/js/content.js`. They hold your live content.
- Form entries are emailed only. They are not saved on the server.

Fonts: Anybody and Hanken Grotesk, SIL Open Font License (copies in `assets/fonts`).
