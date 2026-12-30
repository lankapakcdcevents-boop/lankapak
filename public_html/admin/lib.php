<?php
declare(strict_types=1);
require __DIR__ . '/config.php';
define('SITE', dirname(__DIR__));
define('DATA', SITE . '/data');
define('UPLOADS', SITE . '/uploads');
const GUARD = "<?php http_response_code(404); exit; ?>\n";   // data files show nothing if opened in a browser

const STATUSES = ['prominent', 'tentative', 'confirmed', 'sponsor', 'hidden'];
const FOCUS = ['top', 'center', 'bottom'];
const SLOTS = ['home-congress', 'mat-paper', 'mat-plastic', 'mat-printing', 'mat-processing', 'mat-packaging',
  'visit-head', 'visit-body', 'exhibit-head', 'exhibit-body', 'congress-head', 'sponsors-head', 'gallery-head', 'contact-head'];
const TIERS = ['show' => ['Principal', 'Platinum', 'Gold', 'Silver', 'Bronze', 'Partner'], 'congress' => ['Diamond', 'Platinum', 'Gold', 'Silver', 'Partner']];

/* ---------- storage ---------- */
function read_store(string $name): ?array {
  $f = DATA . "/$name.php";
  if (!is_file($f)) return null;
  $d = json_decode(substr((string)file_get_contents($f), strlen(GUARD)), true);
  return is_array($d) ? $d : null;
}
function put_file(string $file, string $text): void {
  $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (@file_put_contents($tmp, $text) === false || !@rename($tmp, $file)) { @unlink($tmp); throw new RuntimeException('The server could not save. Make the "' . basename(dirname($file)) . '" folder writable (permission 755 or 775).'); }
  if (function_exists('opcache_invalidate')) @opcache_invalidate($file, true);
}
function write_store(string $name, array $d): void {
  put_file(DATA . "/$name.php", GUARD . json_encode($d, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_THROW_ON_ERROR));
}
/** Change something under a lock, so two people saving together do not overwrite each other. */
function change(string $name, callable $fn): array {
  $lock = @fopen(DATA . '/lock.txt', 'c');
  if (!$lock) throw new RuntimeException('The server could not save. Make the "data" folder writable (permission 755 or 775).');
  flock($lock, LOCK_EX);
  try { $old = read_store($name) ?? []; $new = $fn($old); if ($name === 'content') { backup(); } write_store($name, $new); if ($name === 'content') publish($new); return $new; }
  finally { flock($lock, LOCK_UN); fclose($lock); }
}
function backup(): void {
  $dir = DATA . '/backups'; if (!is_dir($dir)) @mkdir($dir, 0755, true);
  if (is_file(DATA . '/content.php')) @copy(DATA . '/content.php', $dir . '/content-' . date('Ymd-His') . '-' . bin2hex(random_bytes(2)) . '.php');
  $all = glob($dir . '/content-*.php') ?: []; sort($all);
  foreach (array_slice($all, 0, max(0, count($all) - 60)) as $f) @unlink($f);
}
/** Write the public copy that the website pages read. Private notes never go in it. */
function publish(array $c): void {
  $e = $c['event'];
  $stalls = [];
  foreach ($c['stalls'] as $id => $s) {
    if ($s['status'] === '') continue;
    $row = ['status' => $s['status']];
    if (!empty($e['showNames']) && in_array($s['status'], ['confirmed', 'sponsor'], true) && $s['name'] !== '') $row['name'] = $s['name'];
    $stalls[$id] = $row;
  }
  $site = ['dates' => $e['dates'], 'venue' => $e['venue'], 'email' => $e['email'], 'formHandler' => 'send.php',
    'photos' => (object)$c['photos'], 'gallery' => array_values($c['gallery']), 'sponsors' => $c['sponsors']];
  $flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_THROW_ON_ERROR;
  put_file(SITE . '/assets/js/content.js', "/* Written by the admin area. Change it there, not here. */\nwindow.LANKAPAK=" . json_encode($site, $flags) . ";\nwindow.STALLS_2027=" . json_encode((object)$stalls, $flags) . ";\n");
}

/* ---------- login ---------- */
function start_session(): void {
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
  ini_set('session.use_strict_mode', '1'); ini_set('session.gc_maxlifetime', (string)(SESSION_HOURS * 3600));
  session_name('lkp_admin');
  session_set_cookie_params(['lifetime' => 0, 'path' => rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/admin/x'), '/') . '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
  session_start();
  header('X-Frame-Options: DENY'); header('X-Content-Type-Options: nosniff'); header('Referrer-Policy: same-origin'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex, nofollow');
  header("Content-Security-Policy: default-src 'self'; img-src 'self' https://lankapak.com blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
}
function signed_in(): bool {
  $l = read_store('login');
  if (!$l || ($_SESSION['v'] ?? '') !== $l['v'] || time() - ($_SESSION['at'] ?? 0) > SESSION_HOURS * 3600) return false;
  $_SESSION['at'] = time(); return true;
}
function sign_in(array $l): void { session_regenerate_id(true); $_SESSION = ['v' => $l['v'], 'at' => time(), 'csrf' => bin2hex(random_bytes(24))]; }
function csrf(): string { return $_SESSION['csrf'] ??= bin2hex(random_bytes(24)); }
function csrf_ok(?string $t): bool { return is_string($t) && isset($_SESSION['csrf']) && hash_equals($_SESSION['csrf'], $t); }
/** Five wrong tries from one address means a 15 minute wait. */
function who(): string { return hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . SETUP_CODE); }
function locked_out(): bool { $t = read_store('tries')[who()] ?? null; return $t && $t[0] >= 5 && time() - $t[1] < 900; }
function count_try(bool $ok): void {
  change('tries', function (array $t) use ($ok) {
    $t = array_filter($t, fn($x) => time() - $x[1] < 900);
    if ($ok) unset($t[who()]); else $t[who()] = [($t[who()][0] ?? 0) + 1, time()];
    return $t;
  });
}
function password_problem(string $p): string { return strlen($p) < 10 ? 'Use at least 10 characters.' : ''; }

/* ---------- photos ---------- */
/** Re-draws the picture, so nothing but a clean image ever reaches the uploads folder. */
function save_image(string $file, bool $logo = false): array {
  if (!function_exists('imagecreatefromstring')) throw new RuntimeException('This server is missing the PHP image tools (GD). Ask your host to switch on "gd".');
  $i = @getimagesize($file);
  if (!$i || !in_array($i[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF], true)) throw new RuntimeException('Use a JPG, PNG or WebP picture.');
  if ($i[0] * $i[1] > 40000000) throw new RuntimeException('That picture is too large. Use one under 40 megapixels.');
  @ini_set('memory_limit', '512M');
  $im = @imagecreatefromstring((string)file_get_contents($file));
  if (!$im) throw new RuntimeException('That picture could not be opened. Save it again as a JPG and retry.');
  if ($i[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
    $turn = [3 => 180, 6 => -90, 8 => 90][(int)((@exif_read_data($file) ?: [])['Orientation'] ?? 1)] ?? 0;
    if ($turn) $im = imagerotate($im, $turn, 0);
  }
  if (!is_dir(UPLOADS)) @mkdir(UPLOADS, 0755, true);
  $name = date('Ymd') . '-' . bin2hex(random_bytes(6)); $out = [];
  foreach ($logo ? ['' => 900] : ['' => 2000, '-s' => 800] as $suffix => $max) {
    $w = imagesx($im); $h = imagesy($im); $k = min(1, $max / max($w, $h)); $nw = max(1, (int)round($w * $k)); $nh = max(1, (int)round($h * $k));
    $c = imagecreatetruecolor($nw, $nh); imagealphablending($c, false); imagesavealpha($c, true);
    imagefill($c, 0, 0, imagecolorallocatealpha($c, 255, 255, 255, 127));
    imagecopyresampled($c, $im, 0, 0, 0, 0, $nw, $nh, $w, $h);
    if (function_exists('imagewebp')) { $f = "$name$suffix.webp"; $ok = @imagewebp($c, UPLOADS . "/$f", $logo ? 92 : 82); }
    else { $f = "$name$suffix.png"; $ok = @imagepng($c, UPLOADS . "/$f"); }
    if (!$ok) throw new RuntimeException('The server could not save the picture. Make the "uploads" folder writable (permission 755 or 775).');
    $out[] = "uploads/$f";
  }
  return ['src' => $out[0], 'thumb' => $out[1] ?? $out[0]];
}
function photo_url(string $u): string {      // only our own uploads or the old site
  if ($u === '') return '';
  if (preg_match('~^uploads/[a-z0-9-]+\.(webp|png)$~', $u)) return $u;
  if (strpos($u, OLD_UPLOADS) === 0 && !preg_match('~\.\./|[\s"\'<>]~', $u)) return $u;
  throw new RuntimeException('That picture address is not allowed.');
}
/** Uploaded files that nothing uses are deleted 30 days after they were taken off the site. */
function tidy(array $c): void {
  $used = json_encode($c, JSON_UNESCAPED_SLASHES);
  change('unused', function (array $seen) use ($used) {
    $now = [];
    foreach (glob(UPLOADS . '/*') ?: [] as $f) {
      $n = basename($f); if (!preg_match('/^(\d{8}-[a-f0-9]{12})(-s)?\.(webp|png)$/', $n, $m) || strpos($used, $m[1]) !== false) continue;
      $at = $seen[$n] ?? time(); if (time() - $at > 86400 * 30) @unlink($f); else $now[$n] = $at;
    }
    return $now;
  });
}
/** The largest upload this hosting accepts, with a little room to spare. */
function upload_limit(): int {
  $b = fn($v) => (int)$v * ([ 'k' => 1024, 'm' => 1048576, 'g' => 1073741824 ][strtolower(substr(trim((string)$v), -1))] ?? 1);
  $l = array_filter([$b(ini_get('upload_max_filesize')), $b(ini_get('post_max_size'))]);
  return (int)(($l ? min($l) : 2097152) * .9);
}
function text($v, int $max = 160): string {
  $v = is_string($v) ? trim(preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v) ?? '') : '';
  return function_exists('mb_substr') ? mb_substr($v, 0, $max) : substr($v, 0, $max);
}
