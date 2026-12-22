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
  done    = @('ok', 'ہو گیا! فون لاک کے لیے تیار ہے۔', "اب aqsaat.vercel.app/devices پر پلان منتخب کر کے 7 حروف کا کوڈ بنائیں، اور فون پر Device Lock ایپ میں وہ کوڈ ڈالیں۔`n`nآخر میں فون پر USB debugging بند کر دیں۔")
}
$m = $M[$Key]
if (-not $m) { exit 1 }
$icon = @{ error = 'Error'; info = 'Information'; ok = 'Information' }[$m[0]]
$body = $m[1] + "`n`n" + $m[2] + $(if ($Extra) { "`n`n" + $Extra } else { '' })
$rtl = [System.Windows.Forms.MessageBoxOptions]::RtlReading -bor [System.Windows.Forms.MessageBoxOptions]::RightAlign
[void][System.Windows.Forms.MessageBox]::Show($body, 'وڑائچ کارپوریشن — فون لاک', 'OK', $icon, 'Button1', $rtl)
