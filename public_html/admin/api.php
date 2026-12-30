<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
start_session();
header('Content-Type: application/json; charset=utf-8');
function out(array $d, int $code = 200): void { http_response_code($code); echo json_encode($d, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); exit; }
if (!signed_in()) out(['ok' => false, 'signin' => true, 'message' => 'You were signed out. Sign in again.'], 401);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') out(['ok' => false, 'message' => 'Not allowed.'], 405);
if (!csrf_ok($_SERVER['HTTP_X_CSRF'] ?? null)) out(['ok' => false, 'message' => 'This page is out of date. Reload it and try again.'], 403);

$do = $_GET['do'] ?? '';
$in = isset($_FILES['photo']) || $do === 'upload' ? $_POST : (json_decode((string)file_get_contents('php://input'), true) ?: []);
session_write_close();
try {
  switch ($do) {
    case 'stalls':
      $ids = array_values(array_unique(array_filter((array)($in['ids'] ?? []), fn($i) => is_string($i) && preg_match('/^[ABF]\d{1,3}$/', $i))));
      if (!$ids) throw new RuntimeException('Pick a stall first.');
      $st = $in['status'] ?? ''; if ($st !== '' && !in_array($st, STATUSES, true)) throw new RuntimeException('Choose a status.');
      $name = text($in['name'] ?? '', 120); $note = text($in['note'] ?? '', 600);
      $c = change('content', function (array $c) use ($ids, $st, $name, $note) {
        foreach ($ids as $id) { if ($st === '' && $name === '' && $note === '') unset($c['stalls'][$id]); else $c['stalls'][$id] = ['status' => $st, 'name' => $name, 'note' => $note]; }
        return $c;
      });
      out(['ok' => true, 'stalls' => (object)$c['stalls']]);

    case 'upload':
      $f = $_FILES['photo'] ?? null;
      if (!$f || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) {
        $big = $f && in_array($f['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true);
        throw new RuntimeException($big || !$f ? 'That picture is larger than your hosting allows (' . ini_get('upload_max_filesize') . ').' : 'The picture did not arrive. Try again.');
      }
      out(['ok' => true] + save_image($f['tmp_name'], ($in['kind'] ?? '') === 'logo'));

    case 'photo':
      $slot = $in['slot'] ?? ''; if (!in_array($slot, SLOTS, true)) throw new RuntimeException('Unknown photo.');
      $p = ['src' => photo_url((string)($in['src'] ?? '')), 'focus' => in_array($in['focus'] ?? '', FOCUS, true) ? $in['focus'] : 'center', 'alt' => text($in['alt'] ?? '')];
      $c = change('content', function (array $c) use ($slot, $p) { $c['photos'][$slot] = $p; return $c; }); tidy($c);
      out(['ok' => true, 'photo' => $p]);

    case 'gallery':
      $g = [];
      foreach (array_slice((array)($in['gallery'] ?? []), 0, 600) as $x) {
        $src = photo_url((string)($x['src'] ?? '')); if ($src === '') continue;
        $g[] = ['src' => $src, 'thumb' => photo_url((string)($x['thumb'] ?? '')) ?: $src, 'caption' => text($x['caption'] ?? ''), 'album' => text($x['album'] ?? '', 60), 'focus' => in_array($x['focus'] ?? '', FOCUS, true) ? $x['focus'] : 'center'];
      }
      $c = change('content', function (array $c) use ($g) { $c['gallery'] = $g; return $c; }); tidy($c);
      out(['ok' => true, 'gallery' => $g]);

    case 'sponsors':
      $s = ['heading' => text($in['heading'] ?? '', 80), 'congressHeading' => text($in['congressHeading'] ?? '', 80), 'items' => []];
      foreach (array_slice((array)($in['items'] ?? []), 0, 120) as $x) {
        $name = text($x['name'] ?? '', 120); if ($name === '') throw new RuntimeException('Every sponsor needs a name.');
        $grp = ($x['group'] ?? '') === 'congress' ? 'congress' : 'show'; $tier = $x['tier'] ?? '';
        if (!in_array($tier, TIERS[$grp], true)) throw new RuntimeException('Choose a level for ' . $name . '.');
        $url = text($x['url'] ?? '', 300); if ($url !== '' && !preg_match('~^https?://[^\s"\'<>]+$~i', $url)) throw new RuntimeException('The web address for ' . $name . ' should start with https://');
        $s['items'][] = ['group' => $grp, 'tier' => $tier, 'name' => $name, 'logo' => photo_url((string)($x['logo'] ?? '')), 'url' => $url];
      }
      $c = change('content', function (array $c) use ($s) { $c['sponsors'] = $s; return $c; }); tidy($c);
      out(['ok' => true, 'sponsors' => $s]);

    case 'event':
      foreach (['email' => 'The contact email', 'formTo' => 'The email for form entries'] as $k => $l) if (!filter_var($in[$k] ?? '', FILTER_VALIDATE_EMAIL)) throw new RuntimeException($l . ' is not valid.');
      $e = ['dates' => text($in['dates'] ?? '', 80), 'venue' => text($in['venue'] ?? '', 120), 'email' => $in['email'], 'formTo' => $in['formTo'], 'showNames' => !empty($in['showNames'])];
      change('content', function (array $c) use ($e) { $c['event'] = $e; return $c; });
      out(['ok' => true, 'event' => $e]);

    case 'import':      // copy one old WordPress picture into the new site
      $u = photo_url((string)($in['src'] ?? '')); if (strpos($u, OLD_UPLOADS) !== 0) throw new RuntimeException('That picture is already in the new site.');
      $rel = rawurldecode(substr($u, strlen(OLD_UPLOADS))); if (strpos($rel, '..') !== false) throw new RuntimeException('Not allowed.');
      $tmp = tempnam(sys_get_temp_dir(), 'lkp'); $got = false;
      foreach ([SITE, dirname(SITE), rtrim((string)($_SERVER['DOCUMENT_ROOT'] ?? ''), '/')] as $root) if ($root !== '' && @is_file("$root/wp-content/uploads/$rel")) { $got = @copy("$root/wp-content/uploads/$rel", $tmp); break; }
      if (!$got && function_exists('curl_init')) {
        $h = fopen($tmp, 'w'); $q = curl_init($u);
        curl_setopt_array($q, [CURLOPT_FILE => $h, CURLOPT_TIMEOUT => 25, CURLOPT_FAILONERROR => true, CURLOPT_FOLLOWLOCATION => false, CURLOPT_NOPROGRESS => false, CURLOPT_PROGRESSFUNCTION => fn($r, $t, $n) => $n > 25000000 ? 1 : 0]);
        $got = curl_exec($q) === true; curl_close($q); fclose($h);
      }
      if (!$got) { @unlink($tmp); throw new RuntimeException('Could not find ' . basename($rel) . ' on the old site.'); }
      try { $new = save_image($tmp, !empty($in['logo'])); } finally { @unlink($tmp); }
      $c = change('content', function (array $c) use ($u, $new) {
        foreach ($c['photos'] as &$p) if ($p['src'] === $u) $p['src'] = $new['src']; unset($p);
        foreach ($c['gallery'] as &$g) if ($g['src'] === $u) { $g['src'] = $new['src']; $g['thumb'] = $new['thumb']; } unset($g);
        foreach ($c['sponsors']['items'] as &$s) if ($s['logo'] === $u) $s['logo'] = $new['src']; unset($s);
        return $c;
      });
      out(['ok' => true]);

    case 'password':
      if (locked_out()) throw new RuntimeException('Too many wrong tries. Wait 15 minutes.');
      $l = read_store('login'); $ok = password_verify((string)($in['old'] ?? ''), $l['hash']); count_try($ok);
      if (!$ok) throw new RuntimeException('The current password is wrong.');
      if ($p = password_problem((string)($in['new'] ?? ''))) throw new RuntimeException($p);
      $l['hash'] = password_hash((string)$in['new'], PASSWORD_DEFAULT); $l['v'] = bin2hex(random_bytes(8)); write_store('login', $l);
      session_start(); $_SESSION['v'] = $l['v']; $_SESSION['at'] = time();
      out(['ok' => true]);
  }
  out(['ok' => false, 'message' => 'Unknown request.'], 400);
} catch (RuntimeException $e) { out(['ok' => false, 'message' => $e->getMessage()], 422); }
catch (Throwable $e) { error_log('Lankapak admin: ' . $e->getMessage()); out(['ok' => false, 'message' => 'Something went wrong on the server. Nothing was changed.'], 500); }
