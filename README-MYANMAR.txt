AYN QUOTATION & INVOICE — CLOUDFLARE PAGES SHARED STORAGE
========================================================

ပါဝင်သောဖိုင်များ
- index.html                         Website UI (Logo + PDF + Solar labour calculator)
- functions/api/[[path]].js          Shared Cloud API (Pages Functions)
- schema.sql / migrations/0001_initial.sql   D1 database tables
- wrangler.toml                      Cloudflare bindings config

အရေးကြီး
ဒီ ZIP ကို Pages Dashboard ရဲ့ Drag & Drop upload နည်းတစ်ခုတည်းနဲ့ တင်လျှင်
/functions API များ deploy မဖြစ်နိုင်ပါ။ Git integration သို့မဟုတ် Wrangler CLI ဖြင့် deploy လုပ်ပါ။

A. Cloudflare resources ဖန်တီးရန် (တစ်ကြိမ်သာ)
1) Node.js LTS နှင့် terminal / PowerShell ကို install လုပ်ပါ။
2) ZIP ကို extract လုပ်ပြီး folder ထဲဝင်ပါ။
3) npm install -g wrangler
4) npx wrangler login
5) npx wrangler d1 create ayn-quotation-db
   ထွက်လာသော database_id ကို wrangler.toml ထဲရှိ REPLACE_WITH_YOUR_D1_DATABASE_ID နေရာတွင် အစားထိုးပါ။
6) npx wrangler r2 bucket create ayn-quotation-files
7) npx wrangler d1 execute ayn-quotation-db --remote --file=./schema.sql

ရှိပြီးသား Pages project မှာ Dashboard ကနေ သတ်မှတ်ထားတဲ့ compatibility settings / bindings ရှိနေပါက
အရင်ဆုံး `npx wrangler pages download config YOUR_PAGES_PROJECT_NAME` ကို run လုပ်ပြီး
ထွက်လာတဲ့ config ကို မပျောက်စေဘဲ အပေါ်က D1 / R2 bindings တွေကို ပေါင်းထည့်ပါ။

B. Shared Access Key သတ်မှတ်ရန်
8) မိမိတို့အဖွဲ့အတွက် ခန့်မှန်းရခက်သော shared password တစ်ခု သတ်မှတ်ပါ။
9) npx wrangler pages secret put AYN_SHARED_KEY --project-name=YOUR_PAGES_PROJECT_NAME
   Prompt ပေါ်လာလျှင် shared password ကို ထည့်ပါ။
   ဒီ key ကို HTML ထဲမှာ မရေးပါနှင့်။ ဝန်ထမ်းများကို လုံခြုံစွာ မျှဝေပါ။

C. Deploy လုပ်ရန်
10) ရှိပြီးသား Pages project name ကို သိထားပါ။
11) npx wrangler pages deploy . --project-name=YOUR_PAGES_PROJECT_NAME

မှတ်ချက် - Pages project name သည် Cloudflare Dashboard > Workers & Pages > Pages project
တွင်ပြထားသော project name အတိအကျဖြစ်ရပါမည်။ wrangler.toml တွင် pages_build_output_dir="."
ဟုထားထားသဖြင့် လက်ရှိ folder ကို deploy လုပ်ပါမည်။

D. Website ထဲမှာ အသုံးပြုရန်
12) Deploy ပြီးလျှင် https://YOUR-PROJECT.pages.dev ကို ဖွင့်ပါ။
13) Shared Cloud Storage panel > Connect / Set Access Key ကိုနှိပ်ပါ။
14) အဆင့် B မှာ သတ်မှတ်ခဲ့တဲ့ shared password ကို ထည့်ပါ။
15) အခြားဖုန်း / ကွန်ပျူတာများတွင်လည်း အဲဒီ key တူညီစွာ ထည့်ပါ။
16) Save Document လုပ်လျှင် Local + Cloud နှစ်နေရာလုံးတွင် သိမ်းပါမည်။
17) Save as PDF လုပ်လျှင် PDF ကို device ထဲ Download လုပ်ပြီး Cloud ချိတ်ထားပါက R2 ထဲကိုပါ upload လုပ်ပါမည်။
    Cloud PDF Files မှ Download ပြန်လုပ်နိုင်ပါသည်။

Security
- R2 bucket ကို private ထားပါ။ Public access ဖွင့်ရန် မလိုပါ။
- Shared key ကို မည်သူ့ကိုမျှ မသိစေလိုပါက မျှဝေမပေးပါနှင့်။
- Shared key တစ်ခုတည်းသုံးသောပုံစံဖြစ်သောကြောင့် User တစ်ဦးချင်း audit / permissions မပါဝင်သေးပါ။
- Access key ပျောက်/ပေါက်ကြားလျှင် Dashboard မှ AYN_SHARED_KEY secret ကို ပြန်သတ်မှတ်ပြီး redeploy လုပ်ပါ။
- Cloudflare Free limits ကျော်လွန်ပါက D1/Workers request များ ယာယီရပ်နိုင်ပါသည်။
- D1 row တစ်ခုအတွက် 2 MB limit ရှိသောကြောင့် document JSON ကို 1.8 MB ထက်မကြီးစေရန် ကန့်သတ်ထားသည်။
- PDF upload တစ်ဖိုင်လျှင် 15 MB အောက်သာ လက်ခံသည်။
- Local JSON Backup ကိုလည်း ပုံမှန် export လုပ်ထားပါ။

Troubleshooting
- 401 Unauthorized: Website ထဲက key မှန်/မမှန်၊ Pages secret AYN_SHARED_KEY ရှိ/မရှိ စစ်ပါ။
- 500 D1/R2 binding missing: wrangler.toml ထဲက database_id / binding အမည်များ စစ်ပါ။
- Cloud PDF မတက်: R2 bucket ayn-quotation-files ဖန်တီးပြီး Pages project ကို wrangler.toml ဖြင့် deploy လုပ်ထားကြောင်း စစ်ပါ။
- Cloud data မပေါ်: Pages Functions ပါဝင်တဲ့ Git/Wrangler deploy ဖြစ်ကြောင်း စစ်ပါ။ Dashboard drag-and-drop static upload သာဆို API မပါပါ။

ဤစနစ်သည် Shared Access Key အသုံးပြုသောအဖွဲ့တွင်း shared storage ဖြစ်သည်။
