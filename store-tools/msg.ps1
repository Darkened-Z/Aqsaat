# Shows the LockPhone.bat messages in Urdu. A Windows pop-up draws Urdu properly;
# the black command window does not.
param([string]$Key, [string]$Extra = '')
Add-Type -AssemblyName System.Windows.Forms
$M = @{
  notools = @('error', 'ٹولز ڈاؤن لوڈ نہیں ہو سکے۔', 'کمپیوٹر کا انٹرنیٹ چیک کریں اور دوبارہ چلائیں۔')
  noapk   = @('error', 'لاک ایپ ڈاؤن لوڈ نہیں ہو سکی۔', 'کمپیوٹر کو انٹرنیٹ سے جوڑیں اور دوبارہ چلائیں۔')
  start   = @('info', 'شروع کرنے سے پہلے فون:', "1۔ Factory Reset ہو، اور سیٹ اپ میں کوئی اکاؤنٹ (Google وغیرہ) شامل نہ کیا ہو۔`n2۔ USB debugging آن ہو۔`n3۔ USB کیبل سے کمپیوٹر سے جڑا ہو۔`n4۔ فون پر ""Allow"" آئے تو Allow دبائیں۔`n`nفون جڑ جائے تو OK دبائیں۔")
  stop    = @('error', 'رک جائیں — اس فون میں اکاؤنٹ موجود ہے۔', "فون پر کچھ بھی انسٹال نہیں ہوا۔`n`nفون کو دوبارہ Factory Reset کریں۔ سیٹ اپ میں ہر اکاؤنٹ والی اسکرین (Google، Tecno، Xiaomi، Vivo وغیرہ) Skip کریں، پھر دوبارہ چلائیں۔")
  fail    = @('error', 'کام نہیں ہوا۔', "لاک ایپ فون سے ہٹا دی گئی ہے۔`n`nاس فون کا انرولمنٹ کوڈ نہ بنائیں اور نہ ڈالیں — ورنہ یہ فون Devices میں تو نظر آئے گا لیکن کبھی لاک نہیں ہو سکے گا۔`n`nعام وجہ: فون پر کوئی اکاؤنٹ ہے یا فون پہلے سے استعمال ہو رہا ہے۔ دوبارہ Factory Reset کریں، کوئی اکاؤنٹ شامل نہ کریں، پھر دوبارہ چلائیں۔`nپھر بھی نہ چلے تو اس اسکرین کی تصویر مالک کو بھیجیں۔")
  allow   = @('info', 'فون مل گیا، لیکن اجازت نہیں ملی۔', "فون کی اسکرین کھولیں اور Allow دبائیں۔`n`nAllow کا پیغام نظر نہ آئے تو کیبل نکال کر دوبارہ لگائیں۔")
  debugoff = @('info', 'کیبل ٹھیک ہے، لیکن USB debugging بند ہے۔', "فون پر:`n1۔ Settings > About phone میں Build number پر 7 بار ٹیپ کریں۔`n2۔ Developer options میں USB debugging آن کریں۔`n3۔ فون پر Allow آئے تو Allow دبائیں۔")
  nousb   = @('info', 'کمپیوٹر کو فون نظر نہیں آ رہا۔', "1۔ دوسری کیبل لگائیں (کئی کیبلیں صرف چارج کرتی ہیں)۔`n2۔ کمپیوٹر کے دوسرے USB پورٹ میں لگائیں۔`n3۔ فون پر USB debugging آن ہو۔`n4۔ فون کے USB نوٹیفکیشن میں File transfer منتخب کریں۔")
  replug  = @('info', 'فون جواب نہیں دے رہا۔', 'کیبل نکالیں، فون کی اسکرین کھولیں، اور کیبل دوبارہ لگائیں۔')
  many    = @('info', 'ایک سے زیادہ فون جڑے ہوئے ہیں۔', 'صرف وہ فون لگا رہنے دیں جسے لاک کرنا ہے۔')
  done    = @('ok', 'ہو گیا! فون لاک کے لیے تیار ہے۔', "اب aqsaat.vercel.app/devices پر پلان منتخب کر کے 7 حروف کا کوڈ بنائیں، اور فون پر Device Lock ایپ میں وہ کوڈ ڈالیں۔`n`nآخر میں فون پر USB debugging بند کر دیں۔")
}
$m = $M[$Key]
if (-not $m) { exit 1 }
$icon = @{ error = 'Error'; info = 'Information'; ok = 'Information' }[$m[0]]
$body = $m[1] + "`n`n" + $m[2] + $(if ($Extra) { "`n`n" + $Extra } else { '' })
$rtl = [System.Windows.Forms.MessageBoxOptions]::RtlReading -bor [System.Windows.Forms.MessageBoxOptions]::RightAlign
# An always-on-top owner keeps the message from opening behind the black window.
$top = New-Object System.Windows.Forms.Form -Property @{ TopMost = $true }
[void][System.Windows.Forms.MessageBox]::Show($top, $body, 'وڑائچ کارپوریشن — فون لاک', 'OK', $icon, 'Button1', $rtl)
