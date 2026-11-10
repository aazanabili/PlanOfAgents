# دليل نقل وتثبيت منظومة الوكلاء التسعة في OpenCode (تثبيت عام Global)

تم تجهيز جميع الملفات في هذا المجلد (`PlanOfAgents`) لتعمل **كتثبيت عام (Global Configuration)** داخل `opencode` على جهازك الثاني، بحيث يعمل مصنع البرمجيات الذاتي تلقائياً في **أي مشروع تفتحه** لبناء أو تطوير أو إصلاح تطبيقات **Web + Windows + Linux + Android + Apple (iOS/macOS)**.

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
├── agents/                              # الوكلاء التسعة (9 Agents)
│   ├── architect-orchestrator.md        # (Primary) الوكيل المدير العام O0 + A1 + A2 + A12
│   ├── war-room-council.md              # (Subagent) مجلس الحرب النقدي ذو الـ 5 شخصيات
│   ├── polyglot-data-architect.md       # (Subagent) معماري البيانات والعقود A3 + A4 (SQL + Redis 6 Patterns + Sync)
│   ├── core-backend-fintech.md          # (Subagent) مهندس الباك-إند والسعة والـ Ledger المالي A6
│   ├── cross-platform-ui.md             # (Subagent) مهندس المنصات الخمس والواجهات A5 + A7
│   ├── mcp-seo-geo-agent.md             # (Subagent) مختص بروتوكولات الذكاء الاصطناعي والـ SEO/GEO/ASO
│   ├── qa-test-assurance.md             # (Subagent) وكيل الاختبار المعزول A9 (ممنوع من تعديل الكود الإنتاجي)
│   ├── secops-auditor.md                # (Subagent) مدقق الأمان وحارس الكود النظيف A8
│   └── devops-k8s-cloudflare-sre.md     # (Subagent) مهندس البنية التحتية وخطوط بناء المنصات الخمس A10 + A11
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
2. يرث جميع الوكلاء التسعة **النموذج النشط (Model)** الذي تختاره من داخل واجهة `opencode` دون الحاجة لتعديل أي ملف. *(إذا أردت مستقبلاً تثبيت نموذج معين لوكيل محدد، افتح ملف الوكيل في `agents/<name>.md` وأزل علامة `#` من سطر `# model: ...` في الأعلى).*
3. يمكنك التحدث مباشرة مع المدير بالعربية، أو استخدام الأوامر السريعة:
   - `/new-project <فكرة المشروع>` : لبدء مشروع جديد (تفاوض -> مجلس حرب -> قفل المعمارية -> تنفيذ شامل).
   - `/feature <الميزة المطلوبة>` : لإضافة ميزة أو تطوير عبر العقود المشتركة وترقيات `Expand -> Migrate -> Switch -> Contract`.
   - `/fix <وصف المشكلة أو العطل>` : لتشغيل المسار الجراحي السريع المعزول (`reproduce -> diagnose -> fix -> verify`).
   - `/ui-polish <اسم الشاشة أو المكون>` : لفحص وتلميع الواجهات وإزالة كليشيهات الذكاء الاصطناعي (`Anti-AI-Slop`) والتحقق من هوية أندرويد وأبل.
   - `/war-room <أي فكرة أو قرار تقني>` : لإدخال أي فكرة إلى قاعة العمليات المغلقة (5 شخصيات + المايسترو).
   - `/audit` : لتشغيل فحص الجودة والأمان والكود النظيف الشامل.

