<?php
/* Emails form entries from the Lankapak site. Needs PHP 7.4+ with mail() working. */

/* ---- SETTINGS ------------------------------------------------------- */
const SEND_TO   = 'info@cdcevents.net';       // used if the address in the admin area is missing
const SEND_FROM = 'website@lankapak.com';     // must be an address on your own domain
/* --------------------------------------------------------------------- */

const SUBJECTS = [
  'interest' => 'Lankapak 2027: wants the dates',
  'visit'    => 'Lankapak 2027: visitor pre-registration',
  'exhibit'  => 'Lankapak 2027: stall enquiry',
  'contact'  => 'Lankapak 2027: website message',
];
const FIELDS = [
  'first_name' => 'First name', 'last_name' => 'Last name', 'organisation' => 'Organisation', 'country' => 'Country',
  'email' => 'Email', 'whatsapp' => 'WhatsApp', 'interest' => 'About', 'industry' => 'Industry',
  'category' => 'Category', 'stalls' => 'Stalls', 'message' => 'Message',
];
const REQUIRED = [
  'interest' => ['interest'], 'visit' => ['industry'], 'exhibit' => ['category'], 'contact' => ['interest', 'message'],
];

/** The address set in the admin area, under Event details. */
function send_to(): string {
  $f = __DIR__ . '/data/content.php'; $t = is_file($f) ? (string)file_get_contents($f) : '';
  $d = json_decode(substr($t, (int)strpos($t, "\n") + 1), true); $a = $d['event']['formTo'] ?? '';
  return filter_var($a, FILTER_VALIDATE_EMAIL) ? $a : SEND_TO;
}
function finish(bool $ok, string $message, int $code = 200): void {
  http_response_code($code);
  if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => $ok, 'message' => $message]);
  } else {
    header('Content-Type: text/html; charset=utf-8');
    echo '<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Lankapak</title>'
      . '<link rel="stylesheet" href="assets/css/site.css"><div class="wrap sec"><h2>' . htmlspecialchars($message) . '</h2><p style="margin-top:24px"><a href="index.html">Back to the site</a></p></div></html>';
  }
  exit;
}
function field(string $key): string {
  $v = $_POST[$key] ?? '';
  if (!is_string($v)) return '';
  $v = trim(str_replace("\0", '', $v));
  if ($key !== 'message') $v = preg_replace('/[\r\n]+/', ' ', $v);
  return function_exists('mb_substr') ? mb_substr($v, 0, $key === 'message' ? 4000 : 200) : substr($v, 0, $key === 'message' ? 4000 : 200);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') finish(false, 'Use the form on the website.', 405);
if (field('website') !== '') finish(true, 'Sent.');                       // filled in only by spam bots
$form = field('form');
if (!isset(SUBJECTS[$form])) finish(false, 'Your form was not sent.', 400);
foreach (array_merge(['first_name', 'last_name', 'organisation', 'country', 'email'], REQUIRED[$form]) as $key) {
  if (field($key) === '') finish(false, FIELDS[$key] . ' is missing.', 422);
}
$email = field('email');
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) finish(false, 'The email address is not valid.', 422);

$body = '';
foreach (FIELDS as $key => $label) {
  $v = field($key);
  if ($v !== '') $body .= $label . ': ' . $v . "\r\n";
}
$headers = [
  'From' => 'Lankapak website <' . SEND_FROM . '>',
  'Reply-To' => $email,
  'Content-Type' => 'text/plain; charset=utf-8',
];
if (!mail(send_to(), SUBJECTS[$form], $body, $headers)) finish(false, 'Your form was not sent.', 500);
finish(true, 'Sent.');
