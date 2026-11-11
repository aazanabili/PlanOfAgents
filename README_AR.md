# دليل نقل وتثبيت منظومة الوكلاء العشرة في OpenCode (تثبيت عام Global — بنية الكاتب الوحيد "العامل")

تم تجهيز جميع الملفات في هذا المجلد (`PlanOfAgents`) لتعمل **كتثبيت عام (Global Configuration)** داخل `opencode` على جهازك الثاني، بحيث يعمل مصنع البرمجيات الذاتي تلقائياً في **أي مشروع تفتحه** لبناء أو تطوير أو إصلاح تطبيقات **Web + Windows + Linux + Android + Apple (iOS/macOS)**، مع تطبيق مبدأ **الاستشارة المتوازية والكاتب الوحيد ("العامل" — `worker-executor`)** لمنع أي تضارب في تعديل الملفات نهائياً.

---

## 1. أين تنسخ هذه الملفات على الجهاز الثاني؟

انسخ **جميع الملفات والمجلدات الموجودة داخل هذا المجلد** (`opencode.json`, `AGENTS.md`, `rules/`, `agents/`, `skills/`, `commands/`) والصقها مباشرة داخل مجلد الإعدادات العام الخاص بـ OpenCode حسب نظام تشغيل الجهاز الثاني:

- **على نظام Windows:**
  ```text
  C:\Users\<اسم_المستخدم>\.config\opencode\
  ```
  *(أو اكتب في شريط مسار مجلدات ويندوز أو PowerShell: `$HOME\.config\opencode`)*

- **على نظام Linux أو macOS:**
  ```text
  ~/.config/opencode/
  ```

بحيث يصبح شكل المجلد بعد اللصق كالتالي:
```text
~/.config/opencode/
├── opencode.json                        # الإعدادات العامة، تفعيل المدير كوكيل افتراضي، وحماية ملفات .env وأوامر Git
├── AGENTS.md                            # الدستور العام وحزمة السياسات غير القابلة للضغط (Policy Packet v3.0)
├── rules/
│   ├── 01-clean-code-policy.md          # ميثاق الكود النظيف والمعمارية السداسية (22 قسماً)
│   ├── 02-cross-platform-security-policy.md # ميثاق الأمان الشامل عبر المنصات (Web, API, Win, Linux, Android, Apple)
│   ├── 03-functional-test-assurance-policy.md # ميثاق الاختبار الوظيفي المعزول (15 قسماً + JSON Schema 1.0 + الحالات الـ 8)
│   └── 04-universal-seo-ai-search-policy.md # ميثاق محركات البحث والـ AI Search (GEO) و MCP/WebMCP ومتاجر التطبيقات
├── agents/                              # الوكلاء العشرة (10 Agents — بنية الاستشارة المتوازية والكاتب الوحيد)
│   ├── architect-orchestrator.md        # (Primary) الوكيل المدير العام O0 + A1 + A2 + A12 (الوحيد المخول بإنشاء العامل)
│   ├── worker-executor.md               # (Subagent — Single-Writer) "العامل": الوكيل الوحيد المخول بكتابة وتعديل كود المشروع الإنتاجي
│   ├── war-room-council.md              # (Subagent) مجلس الحرب النقدي ذو الـ 5 شخصيات
│   ├── polyglot-data-architect.md       # (Subagent — Read-Only Planner) معماري البيانات والعقود A3 + A4 (SQL + Redis/BullMQ + Sync)
│   ├── core-backend-fintech.md          # (Subagent — Read-Only Planner) مهندس الباك-إند والسعة والـ Ledger المالي A6
│   ├── cross-platform-ui.md             # (Subagent — Read-Only Planner) مهندس المنصات الخمس والواجهات A5 + A7
│   ├── mcp-seo-geo-agent.md             # (Subagent — Read-Only Planner) مختص بروتوكولات الذكاء الاصطناعي والـ SEO/GEO/ASO
│   ├── devops-k8s-cloudflare-sre.md     # (Subagent — Read-Only Planner) مهندس البنية التحتية وخطوط بناء المنصات الخمس A10 + A11
│   ├── qa-test-assurance.md             # (Subagent — Test-Only) وكيل الاختبار المعزول A9 (ممنوع من تعديل الكود الإنتاجي)
│   └── secops-auditor.md                # (Subagent — Read-Only Auditor) مدقق الأمان وحارس الكود النظيف A8
├── skills/                              # المهارات التخصصية (تُحمّل تلقائياً عند الحاجة)
│   ├── stack-pattern-negotiator/SKILL.md
│   ├── war-room-debate/SKILL.md
│   ├── polyglot-db-selector/SKILL.md
│   ├── clean-hexagonal-enforcer/SKILL.md
│   ├── docker-k8s-cicd-blueprint/SKILL.md
│   ├── ui-craft-and-anti-slop/          # مهارة التصميم الاحترافي ومنع الـ AI Slop وهوية Android/iOS
│   │   ├── SKILL.md
│   │   └── references/
│   │       ├── craft-floor.md
│   │       └── native-android-ios.md
│   └── deep-security-hunting/           # مهارة الصيد الأمني العميق بمنهجية Cloudflare
│       ├── SKILL.md
│       └── references/
│           ├── desktop-mobile-ipc-attacks.md
│           └── ai-and-tenant-isolation.md
└── commands/                            # أوامر مختصرة جاهزة داخل واجهة OpenCode
    ├── new-project.md                   # /new-project
    ├── feature.md                       # /feature
    ├── fix.md                           # /fix
    ├── ui-polish.md                     # /ui-polish
    ├── war-room.md                      # /war-room
    └── audit.md                         # /audit
```

---

## 2. كيف يعمل النظام فور تشغيل `opencode`؟

1. بمجرد فتح `opencode` في أي مجلد مشروع، سيعمل **`architect-orchestrator`** تلقائياً كوكيل رئيسي (`default_agent`)، وسيقرأ الدستور والمواثيق الأربعة تلقائياً.
2. **آلية منع التضارب وإجماع الخطط (الاستشارة، سؤال المستخدم مع التوصية، الخطة التفصيلية، والكاتب الوحيد "العامل"):**
   - الوكلاء الاختصاصيون الخمسة (`polyglot-data-architect`, `core-backend-fintech`, `cross-platform-ui`, `mcp-seo-geo-agent`, `devops-k8s-cloudflare-sre`) يعملون **للقراءة والتشخيص والتخطيط فقط** (`edit: deny` على ملفات المشروع).
   - يتناقش المدير (`architect-orchestrator`) مع المختصين حتى يعطي الجميع ثقته بكمال الخطة (`CONFIDENCE: APPROVED`).
   - **عند وجود أي غموض أو جدل بين المختصين:** يتوقف المدير ويسألك مباشرة لحسم الأمر مع تقديم الخيارات و**توصية المدير المعماري (`توصية المدير`)**.
   - بعد اكتمال الثقة وحسم أي جدل، يكتب المدير الخطة كاملة مقسمة لمراحل وخطوات بالتفصيل الممل في ملف `.md` معنون باسم الخطة أو الميزة أو المشكلة داخل المجلد المخصص للخطط (`.orchestrator/plans/<name>.md`)، ثم يعطي الأمر لـ **`worker-executor` ("العامل")** — الكاتب الوحيد للمشروع — لبدء التنفيذ بتوجيه المدير مرحلة بمرحلة.
3. يرث جميع الوكلاء العشرة **النموذج النشط (Model)** الذي تختاره من داخل واجهة `opencode` دون الحاجة لتعديل أي ملف. *(إذا أردت مستقبلاً تثبيت نموذج معين لوكيل محدد، افتح ملف الوكيل في `agents/<name>.md` وأزل علامة `#` من سطر `# model: ...` في الأعلى).*
4. يمكنك التحدث مباشرة مع المدير بالعربية، أو استخدام الأوامر السريعة:
   - `/new-project <فكرة المشروع>` : لبدء مشروع جديد (تفاوض -> مجلس حرب -> قفل المعمارية -> تنفيذ شامل).
   - `/feature <الميزة المطلوبة>` : لإضافة ميزة أو تطوير عبر العقود المشتركة وترقيات `Expand -> Migrate -> Switch -> Contract`.
   - `/fix <وصف المشكلة أو العطل>` : لتشغيل المسار الجراحي السريع المعزول (`reproduce -> diagnose -> fix -> verify`).
   - `/ui-polish <اسم الشاشة أو المكون>` : لفحص وتلميع الواجهات وإزالة كليشيهات الذكاء الاصطناعي (`Anti-AI-Slop`) والتحقق من هوية أندرويد وأبل.
   - `/war-room <أي فكرة أو قرار تقني>` : لإدخال أي فكرة إلى قاعة العمليات المغلقة (5 شخصيات + المايسترو).
   - `/audit` : لتشغيل فحص الجودة والأمان والكود النظيف الشامل.

