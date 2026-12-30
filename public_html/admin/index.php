<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
start_session();
$h = fn($s) => htmlspecialchars((string)$s, ENT_QUOTES);
$login = read_store('login'); $err = ''; $post = $_SERVER['REQUEST_METHOD'] === 'POST';
if ($post) {
  $do = $_POST['do'] ?? '';
  try {
    if (!csrf_ok($_POST['csrf'] ?? null)) $err = 'This page is out of date. Try again.';
    elseif ($do === 'signout') { $_SESSION = []; session_destroy(); header('Location: ./'); exit; }
    elseif (locked_out()) $err = 'Too many wrong tries. Wait 15 minutes, then try again.';
    elseif ($do === 'setup' && !$login) {
      $u = text($_POST['user'] ?? '', 60); $p = (string)($_POST['pass'] ?? '');
      if (SETUP_CODE === '' || !hash_equals(SETUP_CODE, strtoupper(trim((string)($_POST['code'] ?? ''))))) { count_try(false); $err = 'That setup code is wrong. It is in the README file that came with the website.'; }
      elseif (strlen($u) < 3) $err = 'Choose a username with at least 3 characters.';
      elseif ($x = password_problem($p)) $err = $x;
      elseif ($p !== (string)($_POST['pass2'] ?? '')) $err = 'The two passwords are different.';
      else { $login = ['user' => $u, 'hash' => password_hash($p, PASSWORD_DEFAULT), 'v' => bin2hex(random_bytes(8))]; write_store('login', $login); $c = read_store('content'); if ($c) publish($c); sign_in($login); header('Location: ./'); exit; }
    } elseif ($do === 'signin' && $login) {
      $ok = password_verify((string)($_POST['pass'] ?? ''), $login['hash']) && hash_equals(strtolower($login['user']), strtolower(text($_POST['user'] ?? '', 60)));
      count_try($ok);
      if ($ok) { sign_in($login); header('Location: ./'); exit; }
      $err = 'The username or password is wrong.';
    }
  } catch (Throwable $e) { $err = $e->getMessage(); }
}
$in = signed_in(); $c = $in ? read_store('content') : null; $v = '?v=' . filemtime(__DIR__ . '/admin.js');
?><!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex">
<title>Lankapak admin</title><link rel="icon" href="../assets/img/icon-48.png"><link rel="stylesheet" href="../assets/css/site.css"><link rel="stylesheet" href="admin.css<?= $v ?>"></head>
<body class="adm">
<?php if (!$in): ?>
<main class="door"><form method="post" class="box">
  <img src="../assets/img/apple.webp" alt="" width="64" height="67">
  <h1><?= $login ? 'Sign in' : 'Create your login' ?></h1>
  <?php if (!$login): ?><p>You only do this once. The setup code is in the README file that came with the website.</p><?php endif ?>
  <?php if ($err): ?><p class="err" role="alert"><?= $h($err) ?></p><?php endif ?>
  <input type="hidden" name="csrf" value="<?= $h(csrf()) ?>"><input type="hidden" name="do" value="<?= $login ? 'signin' : 'setup' ?>">
  <?php if (!$login): ?><label>Setup code<input name="code" required autocomplete="off" value="<?= $h($_POST['code'] ?? '') ?>"></label><?php endif ?>
  <label>Username<input name="user" required autocomplete="username" value="<?= $h($_POST['user'] ?? '') ?>"></label>
  <label>Password<?= $login ? '' : ' <span class="opt">(at least 10 characters)</span>' ?><input name="pass" type="password" required autocomplete="<?= $login ? 'current-password' : 'new-password' ?>"></label>
  <?php if (!$login): ?><label>Password again<input name="pass2" type="password" required autocomplete="new-password"></label><?php endif ?>
  <button class="btn"><?= $login ? 'Sign in' : 'Create login' ?></button>
  <p class="note"><a href="../index.html">Back to the website</a></p>
</form></main>
<?php elseif (!$c): ?>
<main class="door"><div class="box"><h1>Content file missing</h1><p>Upload <code>data/content.php</code> again from the website files, or copy the newest file in <code>data/backups</code> over it.</p></div></main>
<?php else: ?>
<header class="abar"><a class="brand" href="../index.html" target="_blank" rel="noopener"><img src="../assets/img/apple.webp" alt="" width="40" height="42">Lankapak admin</a>
  <a class="see" href="../index.html" target="_blank" rel="noopener">View website</a>
  <form method="post"><input type="hidden" name="csrf" value="<?= $h(csrf()) ?>"><input type="hidden" name="do" value="signout"><button class="btn alt small">Sign out</button></form></header>
<nav class="tabs" role="tablist" aria-label="Admin sections"></nav>
<main id="app"></main>
<div class="toast" role="status" aria-live="polite"></div>
<script type="application/json" id="boot"><?= json_encode(['csrf' => csrf(), 'content' => array_merge($c, ['stalls' => (object)$c['stalls'], 'photos' => (object)$c['photos']]), 'tiers' => TIERS, 'old' => OLD_UPLOADS, 'limit' => upload_limit(), 'user' => $login['user']], JSON_HEX_TAG | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?></script>
<script src="../assets/js/stalls.js"></script><script src="../assets/js/floorplan.js<?= $v ?>"></script><script src="admin.js<?= $v ?>"></script>
<?php endif ?>
</body></html>
