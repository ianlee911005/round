# Privacy Policy — Ward Round Helper (read-only HIS capture)

Last updated: 2026-12-30

(繁體中文版在下方 / Traditional Chinese version below.)

## What this extension does
"Ward Round Helper (read-only HIS capture)" runs only on the hospital HIS chart pages (`web9.vghtpe.gov.tw/emr/qemr/` and `rkeprd.vghtpe.gov.tw`), after the user has signed in. It reads, **read-only**, the patient information that is already visible on the page and builds, on the user's own computer, a de-identified text summary and an optional "patient card". It never clicks or submits any control that edits, deletes, or orders anything.

## Where the data is stored
- Captured data, settings and temporary data are stored only in the browser's extension storage on this computer (`chrome.storage.local`). The developer has **no** server that receives this data and **cannot** see it.
- The summary text is placed on the clipboard only when the user clicks "Copy"; the user decides where to paste it. The summary uses only a bed alias — no name, medical record number, or date of birth.

## Optional feature: send to my phone
The user may set their own password and create **their own** Google Sheet (an Apps Script web app). When enabled:
- The card is encrypted on this computer with a key derived from the password (AES-GCM; PBKDF2 with 200,000 iterations) and only the **encrypted** card is uploaded to the user's own Google Sheet. The password and key never leave the user's device.
- The extension connects only to `script.google.com` and `script.googleusercontent.com`.
- Cards are deleted automatically after 12 hours by default.

## Optional feature: phone directory (restore settings with just a password)
So that a new computer or phone can restore its settings with only the password, the developer operates a "directory" Google Apps Script. When the user presses "Save", two things are sent:
1. An ID derived from the password (a hash; the password cannot be recovered from it);
2. The URL of the user's own Google Sheet, encrypted with the password.

The directory also records the creation and last-lookup times. Records not looked up for more than 400 days are deleted automatically. The developer cannot see the password, the URL, or any patient data. The user can delete their own record at any time with "註銷帳號" (deregister).

## Optional permission: pop-up setting for the hospital site
The extension declares the browser permission `contentSettings` as an **optional** permission. It is not requested at install. It is requested only when the user clicks the "Allow HIS pop-ups" button (in the extension's own page, shown as a small floating window on the hospital page or in the toolbar popup) and the user approves the browser's prompt. When granted, the extension sets the browser's pop-up setting to "Allow" for `*.vghtpe.gov.tw` only, so that the hospital system's own windows (for example medication administration records and nursing I/O charts) are not blocked during collection. This setting does not read, collect or transmit any data. The user can revoke it at any time with the "Cancel allow" button in the toolbar popup, or in the browser's site settings.

## What we do not do
We do not collect personally identifying information, run analytics or tracking, show ads, sell or transfer data, or load or execute remote code (all code is bundled inside the extension package).

## User responsibility
Patient information is confidential. Users must comply with the information-security and privacy rules of their hospital and school, and are responsible for deciding whether this tool may be used on hospital computers.

## Contact
https://github.com/ianlee911005/round/issues

---

# 查房小幫手 隱私權政策（繁體中文）

最後更新：2026-12-30

## 這個擴充功能做什麼
「查房小幫手（HIS 唯讀擷取）」只在醫院 HIS 病歷頁面（`web9.vghtpe.gov.tw/emr/qemr/`、`rkeprd.vghtpe.gov.tw`）執行。使用者本人登入後，它以**唯讀**方式整理畫面上已經能看到的病人資料，在使用者自己的電腦上產生去識別化的文字資料包，也可以做成「查房卡」。它不會點擊或送出任何會修改、刪除、開立醫囑的按鈕。

## 資料存放在哪裡
- 擷取的資料、設定、暫存只存在這台電腦的瀏覽器擴充功能儲存區（`chrome.storage.local`）。開發者**沒有**伺服器，也**無法**看到這些資料。
- 資料包只有使用者按「複製」時才會進入剪貼簿；要貼到哪裡由使用者決定。資料包只使用床位代號，不含姓名、病歷號、出生日期。

## 選擇性功能：傳到自己的手機
使用者可以自己設定密碼，並建立**自己的** Google 試算表（Apps Script 網頁應用程式）。啟用後：
- 卡片在這台電腦先用密碼衍生的金鑰加密（AES-GCM；PBKDF2 200,000 次），**加密後**才傳到使用者自己的 Google Sheet。密碼與金鑰不會離開使用者的裝置。
- 擴充功能只會連線到 `script.google.com` 與 `script.googleusercontent.com`。
- 卡片預設 12 小時後自動刪除。

## 選擇性功能：電話簿（只輸入密碼就帶回設定）
為了讓新電腦或手機只輸入密碼就能找回設定，開發者維護一個「電話簿」Google Apps Script，使用者按「儲存」時會傳送兩樣東西：
1. 由密碼推出的代號（雜湊值，無法反推密碼）；
2. 用密碼加密後的「使用者自己的 Google Sheet 網址」。

電話簿另外記錄建立與最後查詢時間，超過 400 天沒有查詢的紀錄會自動刪除。開發者看不到密碼、網址或任何病人資料。使用者按「註銷帳號」即可刪除自己的紀錄。

## 選用權限：允許醫院網站彈出視窗
擴充功能把瀏覽器權限 `contentSettings` 宣告為**選用**權限，安裝時不會要求。只有使用者在擴充功能自己的畫面（醫院頁面上浮出的小視窗，或工具列圖示的彈窗）按下「允許 HIS 開彈出視窗」，並同意瀏覽器的詢問後才會取得。取得後，擴充功能只會把 `*.vghtpe.gov.tw` 的彈出視窗設定改成「允許」，讓收集時醫院系統自己開的視窗（例如給藥紀錄、護理輸入輸出量表）不被擋住。這項設定不讀取、不蒐集、不傳送任何資料。使用者可以隨時在工具列圖示按「取消允許」，或在瀏覽器的網站設定中撤銷。

## 我們不做的事
不收集個人身分資料、不做數據分析或追蹤、不放廣告、不出售或轉讓資料、不載入或執行遠端程式碼（所有程式碼都包在套件內）。

## 使用者責任
病人資料屬機密。使用者應遵守所屬醫院與學校的資訊安全及個資規範，並自行負責是否允許在院內電腦使用本工具。

## 聯絡
https://github.com/ianlee911005/round/issues
