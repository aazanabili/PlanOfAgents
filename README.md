# مصنع البرمجيات الذاتي لـ OpenCode v2.3.0 (قالب محلي لكل مشروع — v3.4)

هذا المستودع هو **قالب جاهز للتثبيت اليدوي** على أي مشروع (جديد أو قديم)، مصمم ليعمل مع **OpenCode v2.3.0** بإعدادات **محلية على مستوى المشروع فقط**، وبأعلى موثوقية ودقة وأمان مع **أقل استهلاك ممكن للوقت والتوكن**.

---

## 1. ماذا تنسخ إلى مشروعك؟ (3 عناصر فقط)

عند إضافة المصنع إلى أي مشروع (جديد أو قائم)، انسخ **هذه العناصر الـ 3 فقط** إلى جذر المشروع المستهدف:

```text
your-project/
├── opencode.json        <-- (1) إعدادات OpenCode v2.3.0: الصلاحيات، السياسات، الوكلاء المدمجون
├── AGENTS.md            <-- (2) الدستور الهندسي المضغوط (Three Ledgers + الأمان + المعمارية)
└── .opencode/           <-- (3) قلب المصنع الكامل:
    ├── profiles.json        <-- تحديد المزوّدات والنماذج يدوياً (2 أو 3 مستويات + لكل وكيل)
    ├── FACTORY_GUIDE.md     <-- مرجع سريع بالإنجليزية يبقى مع المشروع
    ├── agents/              <-- الوكلاء الـ 10 المتخصصون بصلاحيات دقيقة
    ├── commands/            <-- الأوامر الـ 11 الجاهزة (/new-project, /adopt, /feature, ...)
    ├── rules/               <-- السياسات المرجعية التفصيلية (تُقرأ عند التدقيق دون ضغط توكن دائم)
    ├── skills/              <-- المهارات الـ 8 المتخصصة (تُحمَّل عند الحاجة فقط)
    └── scripts/
        ├── factory-mode.mjs <-- إدارة الموديلات يدوياً + الوضع المخفي في Git + الفحص الصحي (doctor)
        └── factory-gate.mjs <-- خريطة الريبو + نطاق التأثير + التوجيه + بوابة Git + Fast-QA
```

> **تنبيه مهم:** لا تنسخ `README.md` أو `.gitignore` الخاصين بهذا القالب فوق مشروعك! ملف `README.md` هنا هو دليلك المرجعي للقالب نفسه، بينما يسافر المرجع المختصر للمشروع داخل `.opencode/FACTORY_GUIDE.md`.

---

## 2. الخريطة الكاملة: التثبيت وسير العمل

### أ) خريطة التثبيت اليدوي (مشروع جديد مقابل مشروع قديم)

```mermaid
flowchart TD
    A["انسخ 3 عناصر فقط إلى جذر المشروع\nopencode.json + AGENTS.md + .opencode/"] --> B{"نوع المشروع؟"}
    B -- "مشروع جديد (Greenfield)" --> C["1. شغّل git init في المجلد\n(يعمل حتى بدون أول commit عبر UNBORN_HEAD)"]
    B -- "مشروع قديم أو فريق (Brownfield)" --> D["1. فعّل الوضع المخفي في Git\nnode .opencode/scripts/factory-mode.mjs git-hide"]
    C --> C2["خيار شخصي: إخفاء ملفات التشغيل فقط\nnode .opencode/scripts/factory-mode.mjs git-hide --runtime-only"]
    C2 --> E
    D --> E["2. حدّد المزوّدات والنماذج في .opencode/profiles.json\nوضع 3 مستويات (strong + medium + fast)\nأو وضع مستويين (strong + medium فقط)"]
    E --> F["3. زامن وافحص صحة الإعدادات\nnode .opencode/scripts/factory-mode.mjs sync\nnode .opencode/scripts/factory-mode.mjs doctor"]
    F --> G["4. شغّل OpenCode داخل مجلد المشروع"]
    G -- "جديد" --> H["شغّل /new-project\nتفاوض التقنيات -> War-Room -> قفل المعمارية -> بناء مرحلي"]
    G -- "قديم" --> I["شغّل /adopt\nمسح الكود الحالي -> توثيق المعمارية -> قفل LOCKED (ADOPTED)"]
    H --> J["التطوير اليومي المنظم\n/feature  /fix  /ui-polish  /refactor  /migrate  /audit  /release  /resume"]
    I --> J
```

### ب) خريطة سير العمل الداخلية للوكلاء الـ 10 (OpenCode v2.3.0)

```mermaid
flowchart TD
    U["أمر المستخدم (/feature, /fix, /migrate, ...)"] --> O0["architect-orchestrator\n(المستوى: @strong القوي)"]
    O0 --> G0["الخطوة 0: تشغيل أدوات بـ 0 توكن\nfactory-gate.mjs map + impact + route"]
    G0 --> D{"هل SPECIALISTS == NONE\nوالمخاطرة Tier 0..2؟"}

    D -- "نعم (مسار سريع Direct-to-Plan)" --> PLAN["كتابة الخطة مرة واحدة\n.orchestrator/plans/name.md"]
    D -- "لا (مطلوب استشارة متخصصين)" --> S1["Round 1 بالتوازي في الخلفية (v2.3.0)\nبطاقة مهمة <= 10 أسطر لكل متخصص"]

    S1 --> SP1["core-backend-fintech (@strong)"]
    S1 --> SP2["polyglot-data-architect (@medium)"]
    S1 --> SP3["cross-platform-ui (@medium)"]
    S1 --> SP4["devops-k8s-cloudflare-sre (@medium)"]
    S1 --> SP5["mcp-seo-geo-agent (@fast)"]

    SP1 & SP2 & SP3 & SP4 & SP5 --> WAIT1["انتظار اكتمال كل رسائل subagent\nثم factory-gate.mjs verify بأسماء الوكلاء"]
    WAIT1 --> WR{"هل Tier 3-4 أو Stage 1B؟"}
    WR -- "نعم" --> WAR["war-room-council (@strong)\nمذكرة <= 350 كلمة (>= 3 اعتراضات قاتلة)"]
    WR -- "لا" --> DISP{"هل يوجد تعارض أو غموض؟"}
    WAR --> DISP
    DISP -- "نعم" --> ESC["Round 2 للمختلفين فقط أو سؤال المستخدم\n(Option A / Option B + توصية المدير)"]
    DISP -- "لا" --> PLAN
    ESC --> PLAN

    PLAN --> SNAP1["factory-gate.mjs snapshot"]
    SNAP1 --> WORK["worker-executor (@medium المتوسط)\nالمنفّذ الوحيد للكود + فحص ثابت"]
    WORK --> VER1["انتظار الاكتمال + factory-gate.mjs verify worker-executor\nتحديث .orchestrator/state/last-diff.patch"]

    VER1 --> GATES{"بوابات التحقق على last-diff.patch فقط"}
    GATES --> QA["qa-test-assurance (@medium)\nتشغيل factory-gate.mjs qa-run (ملخص <= 40 سطر)"]
    GATES -- "إذا secopsRequired أو Tier 3-4" --> SEC["secops-auditor (@strong)\nتدقيق أمني + SECURITY_EVIDENCE_MATRIX.md"]

    QA & SEC --> PASS{"النتيجة PASS؟"}
    PASS -- "فشل (حد أقصى 3 محاولات/دورة)" --> WORK
    PASS -- "نجاح" --> DONE["تعليم المراحل [x] + التقرير النهائي ذو النقاط الخمس"]
```

---

## 3. الدليل العملي خطوة بخطوة: ماذا تفعل في كل حالة؟

### الحالة الأولى: إذا كان المشروع جديدًا (Greenfield — من الصفر)

1. **أنشئ المجلد وابدأ Git:**
   ```bash
   mkdir my-new-app
   cd my-new-app
   git init
   ```
   *(ملاحظة: السكربتات تدعم مستودع Git جديدًا بدون أي commit عبر `UNBORN_HEAD`، ولكن يُفضّل عمل commit أول بعد وضع ملفاتك الأساسية متى شئت).*
2. **انسخ العناصر الـ 3 فقط** (`opencode.json` و`AGENTS.md` ومجلد `.opencode/`) إلى جذر `my-new-app/`.
3. **حدّد المزوّدات والنماذج لهذا المشروع يدويًا** (راجع القسم 5 بالأسفل) عبر `factory-mode.mjs apply` أو تعديل `.opencode/profiles.json`.
4. **(اختياري حسب رغبتك في Git):**
   - إذا كان المشروع لك وحدك وتريد حفظ `ARCHITECTURE_LOCK.md` و`DESIGN.md` في Git مع إخفاء الملفات المؤقتة فقط:
     ```bash
     node .opencode/scripts/factory-mode.mjs git-hide --runtime-only
     ```
   - إذا كنت لا تريد رفع ملفات المصنع أبدًا مع الكود:
     ```bash
     node .opencode/scripts/factory-mode.mjs git-hide
     ```
5. **شغّل الفحص الصحي للتأكد أن كل شيء متطابق:**
   ```bash
   node .opencode/scripts/factory-mode.mjs doctor
   ```
   يجب أن ترى `"status": "OK"` و`"issues": []`.
6. **افتح OpenCode داخل المجلد وابدأ بالأمر `/new-project`:**
   ```text
   /new-project <اكتب فكرة مشروعك، المنصات المطلوبة: ويب/ويندوز/لينكس/أندرويد/أبل، وأي قيود>
   ```
7. **ماذا سيحدث أمامك تلقائيًا؟**
   - **Stage 1A (تفاوض التقنيات):** المنسّق (`architect-orchestrator`) يناقشك في اللغات وقواعد البيانات والتصميم ويعد مسودات `STACK_AND_PATTERNS_MATRIX.md` و`DATA_TOPOLOGY.md` و`DESIGN.md` و`PRODUCT.md` **دون كتابة أي سطر كود إنتاجي بعد**.
   - **Stage 1B (غرفة الحرب — War-Room):** يستدعي `war-room-council` ليهاجم التصميم ويخرج لك على الأقل 3 نقاط فشل محتملة (بيانات/أمان/تكلفة) مع الحل المُلزِم. بعد موافقتك النهائية يكتب `ARCHITECTURE_LOCK.md` بحالة `STATUS: LOCKED`.
   - **Stage 2 (البناء التلقائي على مرحلتين):** ينسّق مع المتخصصين، يكتب خطة في `.orchestrator/plans/`، ويشغّل `worker-executor` لبناء **Milestone 1** (العقود + القاعدة + الباك-إند) مع فحص QA + SecOps، ثم **Milestone 2** (الواجهات + SEO/MCP + Docker/CI) مع فحص QA + SecOps.

---

### الحالة الثانية: إذا كان المشروع قديمًا / قائمًا (Brownfield — إكمال أو تطوير مشروع حالي)

1. **افحص حالة Git الحالية للمشروع أولًا** وتأكد أن عملك الحالي نظيف أو محفوظ:
   ```bash
   cd existing-project
   git status
   ```
2. **انسخ العناصر الـ 3 فقط** (`opencode.json` و`AGENTS.md` ومجلد `.opencode/`) إلى جذر المشروع. **لا تنسخ `README.md` أو `.gitignore` الخاصين بالقالب** حتى لا تستبدل ملفات المشروع القديم!
3. **فعّل الوضع المخفي الكامل في `.git/info/exclude`** (ضروري جدًا في مشاريع الفرق والعملاء حتى لا تظهر ملفات المصنع في `git status` ولا تعدّل `.gitignore` المشروع):
   ```bash
   node .opencode/scripts/factory-mode.mjs git-hide
   ```
4. **حدّد المزوّدات والنماذج لهذا المشروع يدويًا** عبر `apply` أو تعديل `.opencode/profiles.json`، ثم زامن وافحص:
   ```bash
   node .opencode/scripts/factory-mode.mjs sync
   node .opencode/scripts/factory-mode.mjs doctor
   ```
5. **افتح OpenCode داخل مجلد المشروع وشغّل `/adopt`:**
   ```text
   /adopt
   ```
6. **ماذا سيفعل `/adopt` بالضبط؟**
   - يشغّل `factory-gate.mjs map` لاكتشاف البنية الفعلية ومدير الحزم المستخدم أصلًا (`npm` أو `yarn` أو `bun` أو `pnpm` أو `uv` أو `cargo`) دون إجبارك على تغيير مدير الحزم.
   - يرسل `@explore` (بـ نموذج سريع ورخيص) لمسح `package.json` والهجرات والواجهات وCI/CD.
   - يوثّق الوضع الحالي في `STACK_AND_PATTERNS_MATRIX.md` و`DATA_TOPOLOGY.md` و`DESIGN.md` و`PRODUCT.md` ويعرضه عليك للموافقة.
   - بعد موافقتك يكتب `ARCHITECTURE_LOCK.md` بحالة `STATUS: LOCKED (ADOPTED)`.
7. **بعد القفل، استخدم الأوامر اليومية لإكمال المشروع:**
   - `/feature <وصف الميزة>` لإضافة ميزة جديدة.
   - `/fix <وصف الخطأ>` لإصلاح عطل باختبار يفشل أولًا ثم ينجح.
   - `/ui-polish <المسار>` لتحسين الواجهات وإزالة AI Slop وضمان RTL.
   - `/refactor <النطاق>` لإعادة هيكلة نظيفة مع الحفاظ على السلوك.
   - `/migrate <التعديل>` لهجرة قاعدة بيانات بدون توقف (`Expand` أولًا).

> **ماذا لو أردت إصلاحًا سريعًا أو فحصًا أمنيًا لمشروع قديم قبل `/adopt`؟**
> يمكنك تشغيل `/fix` أو `/audit` مباشرة بعد موافقتك الصريحة عندما يسألك المنسّق، لكن `/feature` و`/refactor` و`/ui-polish` و`/migrate` و`/release` تتطلب تشغيل `/adopt` أولًا حتى لا تخترق معمارية المشروع الحالي.

---

## 4. شرح `.git/info/exclude` (الوضع المخفي) مقابل `.gitignore`

كثير من المطورين يسألون: ما الفرق بينهما ولماذا يستخدم النظام `.git/info/exclude`؟

| وجه المقارنة | `.gitignore` | `.git/info/exclude` (الوضع المخفي) |
| :--- | :--- | :--- |
| **أين يُحفظ؟** | في جذر المشروع ويُرفع لـ GitHub/GitLab | داخل مجلد `.git/info/` على جهازك **فقط** |
| **هل يراه الفريق؟** | نعم، تعديله يظهر في `git diff` وPR | **لا** — لا يُرفع أبدًا ولا يغيّر أي ملف من ملفات المشروع |
| **متى نستخدمه؟** | لملفات البناء العامة (`node_modules/`, `dist/`) | لملفات OpenCode والمصنع الشخصية على مشروع قديم أو مشروع فريق |

### الأوضاع المتاحة في `factory-mode.mjs`

| الأمر | ماذا يُخفي محليًا في `.git/info/exclude`؟ | متى تستخدمه؟ |
| :--- | :--- | :--- |
| `node .opencode/scripts/factory-mode.mjs git-hide` | **إخفاء كامل:** ملفات القالب (`opencode.json`, `AGENTS.md`, `.opencode/`) + ملفات التشغيل (`.orchestrator/`, `artifacts/`, `.worktrees/`) + الوثائق المولّدة (`ARCHITECTURE_LOCK.md`, `DESIGN.md`, ...) | **الأفضل للمشاريع القديمة ومشاريع الفرق/العملاء** (يبقى Git نظيفًا 100%) |
| `node .opencode/scripts/factory-mode.mjs git-hide --keep-docs` | يخفي ملفات القالب وملفات التشغيل فقط، ويترك الوثائق المعمارية (`ARCHITECTURE_LOCK.md` وغيرها) ظاهرة لـ Git | إذا أردت مشاركة وثائق المعمارية مع الفريق دون مشاركة إعدادات OpenCode |
| `node .opencode/scripts/factory-mode.mjs git-hide --runtime-only` | يخفي ملفات التشغيل المؤقتة فقط (`.orchestrator/`, `artifacts/`, `.worktrees/`) | **الأفضل لمشاريعك الشخصية الجديدة** لتحفظ إعدادات OpenCode والوثائق في Git |
| `node .opencode/scripts/factory-mode.mjs git-unhide` | يزيل كتلة المصنع فقط من `.git/info/exclude` دون لمس قواعدك الأخرى | عند الرغبة في إلغاء الإخفاء كليًا |

---

## 5. تحديد المزوّدات والنماذج يدويًا لكل مشروع ولكل وكيل

النظام يدعم احتياجك تمامًا: **ملف واحد فقط داخل المشروع** (`.opencode/profiles.json`)، بدون أي اعتماد على إعدادات عامة للنماذج، ويدعم:
- **وضع 3 مستويات:** `@strong` (القوي) + `@medium` (المتوسط) + `@fast` (الضعيف/السريع).
- **وضع مستويين فقط:** `@strong` (القوي) + `@medium` (المتوسط)، حيث يرث أي وكيل على `@fast` قيمة `@medium` تلقائيًا!
- **تخصيص يدوي لوكيل محدد:** كتابة `provider/model` مباشر لأي وكيل بعينه.

### التوزيع الافتراضي للوكلاء على المستويات

| المستوى | الوكلاء المعيّنون افتراضيًا | لماذا؟ |
| :--- | :--- | :--- |
| **`@strong` (القوي)** | `architect-orchestrator`، `war-room-council`، `core-backend-fintech`، `secops-auditor`، `plan` | التخطيط المعماري، النقد القاسي، منطق المال والتزامن، والتدقيق الأمني |
| **`@medium` (المتوسط)** | `worker-executor`، `polyglot-data-architect`، `cross-platform-ui`، `devops-k8s-cloudflare-sre`، `qa-test-assurance`، `build` | تنفيذ الكود بدقة عالية، مخططات القواعد، واجهات 5 منصات، الاختبارات، DevOps |
| **`@fast` (السريع/الضعيف)** | `mcp-seo-geo-agent`، `explore`، `general` | الاستكشاف والبحث السريع ومهام SEO/Metadata (يرث `@medium` في وضع مستويين) |

### طرق التغيير اليدوي (اختر الطريقة التي تريحك)

#### الطريقة 1: عبر الأوامر الجاهزة (الأسرع والأضمن)

```bash
# 1) وضع 3 نماذج (قوي + متوسط + سريع/ضعيف)
node .opencode/scripts/factory-mode.mjs apply \
  --strong anthropic/claude-opus-4-5 \
  --medium anthropic/claude-sonnet-4-5 \
  --fast google/gemini-2.5-flash

# 2) وضع نموذجين فقط (قوي + متوسط — الضعيف يرث المتوسط تلقائيًا)
node .opencode/scripts/factory-mode.mjs apply \
  --strong openai/gpt-5 \
  --medium anthropic/claude-sonnet-4-5 \
  --two-tier

# 3) تخصيص وكيل واحد بموديل مختلف يدويًا (أو إعادته لمستوى مثل @strong)
node .opencode/scripts/factory-mode.mjs set worker-executor openai/gpt-5-codex
node .opencode/scripts/factory-mode.mjs set cross-platform-ui google/gemini-2.5-pro
node .opencode/scripts/factory-mode.mjs set worker-executor @medium

# 4) عرض الحالة الحالية ومطابقة كل وكيل + التحقق الشامل
node .opencode/scripts/factory-mode.mjs status
node .opencode/scripts/factory-mode.mjs doctor
```

#### الطريقة 2: التعديل اليدوي المباشر في `.opencode/profiles.json`

افتح `.opencode/profiles.json` وعدّل القيم مباشرة، ثم شغّل `sync`:

```json
{
  "schemaVersion": "2.0",
  "tiers": {
    "strong": "anthropic/claude-opus-4-5",
    "medium": "anthropic/claude-sonnet-4-5",
    "fast": ""
  },
  "agents": {
    "builtin": {
      "build": "@medium",
      "plan": "@strong",
      "general": "@fast",
      "explore": "@fast"
    },
    "factory": {
      "architect-orchestrator": "@strong",
      "war-room-council": "@strong",
      "core-backend-fintech": "@strong",
      "secops-auditor": "@strong",
      "worker-executor": "openai/gpt-5-codex",
      "polyglot-data-architect": "@medium",
      "cross-platform-ui": "@medium",
      "devops-k8s-cloudflare-sre": "@medium",
      "qa-test-assurance": "@medium",
      "mcp-seo-geo-agent": "@fast"
    }
  }
}
```

بعد الحفظ، نفّذ:
```bash
node .opencode/scripts/factory-mode.mjs sync
node .opencode/scripts/factory-mode.mjs doctor
```

### ملاحظة مهمة حول مفاتيح المزوّدات (API Keys) على مستوى المشروع
- **لا تضع أي API Key نصيًا داخل `opencode.json` أو `.opencode/profiles.json`** حتى لا يتسرب في Git.
- إذا أردت تعريف مزوّد مخصص داخل المشروع فقط، أضفه في `opencode.json` تحت `"provider"` مع الإشارة للمتغير البيئي بصيغة `"{env:MY_API_KEY}"`، أو استخدم تسجيل الدخول القياسي في OpenCode (`opencode auth login`) أو متغير بيئة محلي غير متتبع.

---

## 6. الوكلاء الـ 10 + المدمجون الـ 4 وصلاحيات OpenCode v2.3.0

في OpenCode v2.3.0 تُطبَّق الصلاحيات بترتيب **آخر قاعدة مطابقة تفوز (`permissions`)**، ثم تأتي فوقها **`policies` كحظر صلب لا يستطيع أي وكيل تجاوزه** (مثل منع قراءة `.env*` والمفاتيح، ومنع تعديل `.opencode/*` و`opencode.json` و`AGENTS.md`، ومنع `git reset --hard` و`git push --force`).

كما أن الوكلاء الفرعيين في **v2.3.0** يعملون **في الخلفية (Async)** ويرسلون إشعار `<subagent>` عند انتهائهم، لذا ينتظر المنسّق اكتمال جميع الوكلاء الفرعيين في الدفعة قبل تشغيل بوابة التحقق `factory-gate.mjs verify`.

| الوكيل | الوضع / المستوى الافتراضي | ماذا يحق له تعديله؟ | القيود الصارمة (لا يمكنه كسرها) |
| :--- | :--- | :--- | :--- |
| **`architect-orchestrator`** | `primary` افتراضي (`@strong`) | `.orchestrator/*` ووثائق المعمارية (`ARCHITECTURE_LOCK.md`, `STACK_AND_PATTERNS_MATRIX.md`, `DATA_TOPOLOGY.md`, `DESIGN.md`, `PRODUCT.md`, `docs/adr/*`, `docs/handover.md`) | ممنوع من تعديل كود الإنتاج والاختبارات و`README.md` وإعدادات `.opencode/*` |
| **`war-room-council`** | `subagent` (`@strong`) | **لا شيء** (مذكرة نقدية ≤ 350 كلمة فقط) | ممنوع من أي تعديل ملفات أو أي أمر shell |
| **`core-backend-fintech`** | `subagent` (`@strong`) | `.orchestrator/proposals/a6-*`, `backend-*`, `core-*` | قراءة فقط على الكود؛ shell محصور في أوامر قراءة آمنة (`git status/diff/log`, `factory-gate impact/route`) |
| **`polyglot-data-architect`** | `subagent` (`@medium`) | `.orchestrator/proposals/a3-*`, `a4-*`, `data-*`, `polyglot-*` | قراءة فقط على الكود؛ shell محصور في أوامر قراءة آمنة |
| **`cross-platform-ui`** | `subagent` (`@medium`) | `.orchestrator/proposals/a5-*`, `a7-*`, `ui-*`, `cross-*` | قراءة فقط على الكود؛ shell محصور في أوامر قراءة آمنة |
| **`mcp-seo-geo-agent`** | `subagent` (`@fast`) | `.orchestrator/proposals/mcp-*`, `seo-*`, `geo-*` | قراءة فقط على الكود؛ shell محصور في أوامر قراءة آمنة |
| **`devops-k8s-cloudflare-sre`** | `subagent` (`@medium`) | `.orchestrator/proposals/a10-*`, `a11-*`, `devops-*`, `sre-*` | قراءة فقط على الكود؛ shell محصور في أوامر قراءة آمنة |
| **`worker-executor`** | `subagent` (`@medium`) | **المنفّذ الوحيد** لكود الإنتاج، الهجرات، إعدادات البناء، و`.env.example`/`.template`/`.sample` | ممنوع من تعديل الاختبارات وإعدادات الاختبار (`vitest`/`playwright`/`jest`/`conftest`/`lighthouserc`) وملفات الحوكمة والأسرار. لا يستدعيه إلا `architect-orchestrator` |
| **`qa-test-assurance`** | `subagent` (`@medium`) | ملفات الاختبارات وإعدادات الاختبار (`vitest`/`playwright`/`jest`/`lighthouserc`/`conftest`) و`artifacts/qa-reports/*` | ممنوع من تعديل كود الإنتاج أو العقود أو الحوكمة |
| **`secops-auditor`** | `subagent` (`@strong`) | `SECURITY_EVIDENCE_MATRIX.md` و`artifacts/secops-reports/*` | ممنوع من تعديل كود الإنتاج أو الاختبارات |
| **`build` / `plan` / `general` / `explore`** | مدمجون (`@medium` / `@strong` / `@fast`) | `build` (عبر زر `Tab`) مخرج طوارئ يدوي؛ `plan`/`general`/`explore` للقراءة فقط | لا يستطيع أي منهم استدعاء `worker-executor` أو تجاوز `policies` |

---

## 7. دليل الأوامر الـ 11 الكامل

| الأمر | متى تستخدمه؟ | ماذا ينتج؟ | متى يطلب موافقتك؟ |
| :--- | :--- | :--- | :--- |
| **`/new-project <فكرة>`** | بدء مشروع جديد من الصفر | ملفات المعمارية + `ARCHITECTURE_LOCK.md` + خطة وبناء على مرحلتين (Milestone 1 & 2) | بعد Stage 1A/1B لقفل المعمارية، أو عند وجود غموض |
| **`/adopt`** | إدخال المصنع على مشروع قديم قائم | مسح البنية + توثيقها + `ARCHITECTURE_LOCK.md` بحالة `LOCKED (ADOPTED)` | لمراجعة الملخص قبل قفل التبنّي |
| **`/feature <وصف>`** | إضافة ميزة أو ترقية نظام قائم | خطة `.orchestrator/plans/feature-*.md` + تنفيذ + QA (+ SecOps عند اللزوم) | فقط عند وجود خيارات معمارية أو تعارض بين متخصصين |
| **`/fix <المشكلة>`** | إصلاح خطأ أو خلل | اختبار فاشل أولًا -> إصلاح جراحي واحد -> QA PASS (+ SecOps لو `secopsRequired` أو `Tier>=3`) | عند فتح مستودع غير مقفل أو غموض السلوك المتوقع |
| **`/ui-polish <الهدف>`** | تلميع واجهات الويب/الموبايل/الديسكتوب وإزالة AI Slop | فحص WCAG 2.2 AA، العربية RTL، ثبات الأرقام، وفحوص Android/Apple | عند تعارض خيارات بصرية جوهرية |
| **`/refactor <النطاق>`** | تنظيف/إعادة هيكلة دون تغيير السلوك | تأمين اختبارات التوصيف أولًا -> إعادة الهيكلة -> إثبات تطابق السلوك | فقط عند كسر عقود |
| **`/migrate <التعديل>`** | هجرة قاعدة بيانات (`Tier 4`) | تصميم المراحل الأربع (`Expand -> Migrate -> Switch -> Contract`) وتنفيذ **Expand فقط** | قبل أي backfill أو switch أو حذف أعمدة/جداول |
| **`/audit [النطاق]`** | تدقيق شامل للجودة والأمان والكود النظيف | `report.json` + `SECURITY_EVIDENCE_MATRIX.md` + خطة `fix-audit-*.md` عند وجود ثغرات | عند تدقيق مستودع غير مقفل |
| **`/release <الإصدار>`** | التحضير للإصدار عبر المنصات الـ 5 | فحص شامل + فحص التبعيات (7-Day Cooldown) + مسارات CI لمنصة Apple (`PLATFORM_REQUIRED`) | قبل رفع رقم الإصدار أو `git commit` / `git push` / `gh release` |
| **`/resume [الخطة]`** | استئناف خطة متوقفة أو مقطوعة | يقرأ `[x]` و`[ ]` ويكمل من أول خطوة غير مكتملة | عند وجود عائق جديد |
| **`/war-room <قرار>`** | استدعاء مجلس الحرب الـ 5 لنقد قرار مصيري | مذكرة مضغوطة ≤ 350 كلمة (≥ 3 اعتراضات قاتلة + حكم المايسترو) في جلسة فرعية | لا يغيّر الجلسة الحالية |

---

## 8. كيف يوفّر النظام الوقت والتوكن مع ضمان أعلى دقة وأمان؟ (Three Ledgers)

1. **الدفتر الأول — Context Ledger (لا نسخ للنصوص الضخمة):**
   - `opencode.json` يضبط `"instructions": []` حتى لا يدفع كل وكيل ضريبة ~66 KB في كل رسالة.
   - المنسّق يرسل لكل وكيل **بطاقة مهمة ≤ 10 أسطر** تشير لمسارات الملفات على القرص، والوكيل يكتب تقريره على القرص ويرجع **إيصالًا ≤ 8 أسطر** فقط.
   - `factory-gate.mjs map` و`impact` يحددان الملفات والاختبارات المتأثرة بـ **0 توكن** بدون مسح المستودع كاملًا.
2. **الدفتر الثاني — Decision Ledger (التوجيه الميكانيكي بـ 0 توكن):**
   - `factory-gate.mjs route` يفحص المسارات والمحتوى برمجيًا ويحدد مستوى المخاطرة (`Tier 0–4`) والمتخصصين المطلوبين فقط:
     - مهام `Tier 0–1` أو `Tier 2` البسيطة (`SPECIALISTS: NONE`) تذهب **مباشرة للخطة ثم المنفّذ** دون استيقاظ أي متخصص استشاري.
     - أسماء واجهات عرض مثل `InvoiceBadge.tsx` لا ترفع إنذار FinTech كاذب، ومسارات `apps/api/src/routes/...` أو التوثيق/الاختبارات أو الميتاداتا الأساسية لا ترفع إنذار SEO كاذب؛ كما يمرّر المنسّق `ACTIVE_DOMAINS` لـ `mcp-seo-geo-agent` مع قواعد مدمجة لتسريع التنفيذ دون فقدان أي معيار.
   - إذا اتفق الجميع في Round 1 (`APPROVED` + `CONFLICTS: NONE`) يُمنع Round 2 تمامًا.
3. **الدفتر الثالث — Verification Ledger (بوابة Git الصارمة + Fast-QA):**
   - قبل استدعاء أي وكيل: `factory-gate.mjs snapshot` (يحفظ بصمة SHA-256 لكل تغيير حالي).
   - بعد انتهاء الوكيل: `factory-gate.mjs verify <agent-id> [--strict-scope]` يكتشف أي تعديل خارج ملكية الوكيل (`OWNERSHIP_VIOLATION`) أو أي commit خفي (`SILENT_COMMIT_DETECTED`) أو تسريب أسرار / محارف Unicode خفية / اختصارات كسولة (`DIFF_HYGIENE_VIOLATION`) أو تمدد نطاق (`SCOPE_CREEP_VIOLATION`)، ويحفظ التغييرات المعتمدة في `.orchestrator/state/last-diff.patch`.
   - `qa-test-assurance` (من العقود ومعايير القبول أولًا ثم `last-diff.patch`) و`secops-auditor` يعملان بدقة عالية، وأمر `qa-run` يمنع إخفاء كود الخروج (`|| true` / `| head`) ويضغط المخرجات في ملخص **≤ 40 سطرًا** مع حفظ `raw.log`، بينما يتحقق `check-deps` برمجيًا من قاعدة الـ **7 أيام** ومخاطر **Slopsquatting**.
   - **قواطع الدائرة الحتمية (`factory-gate.mjs attempt`):** تحفظ عدّاد المحاولات على القرص (`.orchestrator/state/lineage-*.json`) بحد أقصى **3 محاولات لكل دورة** و**6 للسلسلة** وتكتشف تكرار نفس المحاولة حتى بعد ضغط المحادثة (Compaction).

---

## 9. الأسئلة الشائعة وحل المشاكل (Troubleshooting)

- **س: المنسّق توقف وسألني `Option A` مقابل `Option B`، ماذا أفعل؟**
  اختر الخيار المناسب (أو عدّله)، فالمصنع مبرمج ألّا يخمن في قرارات العمل الحرجة أو التنازلات المعمارية، ويعرض عليك توصية المدير لتقرر بثوانٍ.
- **س: ظهر خطأ `OWNERSHIP_VIOLATION` في `factory-gate.mjs`، ما معناه؟**
  معناه أن وكيلًا حاول تعديل ملف خارج صلاحيته (مثل محاولة `worker-executor` تعديل ملف اختبار أو `lighthouserc.json`، أو محاولة متخصص تعديل كود إنتاجي). البوابة ترفض التحقق تلقائيًا؛ المنسّق ينقل تعديل الاختبارات إلى `qa-test-assurance` ويحافظ على فصل السلطات.
- **س: ظهر خطأ `SILENT_COMMIT_DETECTED`؟**
  أحد الوكلاء نفّذ `git commit` أثناء مهمته دون إذنك. تراجع من `git log` أو أصلح الحالة يدويًا قبل المتابعة.
- **س: ظهر `STALE` في تقرير QA؟**
  معناه أن الملفات تغيرت أثناء تشغيل الاختبار نفسه (مثل تداخل عمليتين). أعد تشغيل خطوة QA على حالة هادئة.
- **س: ظهر `PLATFORM_REQUIRED` عند اختبار تطبيق iOS/macOS من Windows أو Linux؟**
  هذا سلوك صادق متعمّد: لا يمكن بناء أو اختبار Xcode/iOS محليًا على Windows/Linux. المهمة تتوقف بأمان وتُجهَّز خطوة التحقق داخل GitHub Actions (`macos-latest`).
- **س: أريد تعديل ملف يدويًا أو بسرعة خارج نظام المصنع؟**
  اضغط **`Tab`** داخل OpenCode للتبديل إلى الوكيل المدمج `build` (مسار الطوارئ)، وسيظل محميًا بقيود منع قراءة الأسرار وحماية `.opencode/*` و`opencode.json` و`AGENTS.md`.
- **س: انقطعت الجلسة في منتصف خطة كبيرة، كيف أكمل دون ضياع؟**
  افتح OpenCode وشغّل `/resume`؛ سيقرأ آخر خطة من `.orchestrator/plans/` ويكمل من أول خطوة غير معلمة بـ `[x]`.
