---
description: فحص وتلميع الواجهات وإزالة كليشيهات الذكاء الاصطناعي (Anti-AI-Slop & Native Platform Polish) عبر الويب والديسكتوب والموبايل
agent: architect-orchestrator
---

استشر **`cross-platform-ui`** لتحميل مهارة **`ui-craft-and-anti-slop`** (مع ملفات `references/craft-floor.md` و `references/native-android-ios.md`) وإعداد خطة مراجعة وتلميع شاملة (`Critique + Polish + Harden`) في `.orchestrator/proposals/`، ثم كلف **`worker-executor` ("العامل")** بتنفيذ تعديلات التلميع على الواجهة أو المكون التالي:

$ARGUMENTS

التزم بالخطوات التالية:
1. افحص التزام الواجهة بملف `DESIGN.md`، التباين (`WCAG 2.2 AA >= 4.5:1`)، المسافات، المحاذاة الرقمية (`tabular-nums`)، ودعم العربية الكامل (`RTL Survival: full`).
2. اكتشف وأزل أي أثر لكليشيهات الذكاء الاصطناعي (**AI Slop**: البطاقات المتداخلة، التدرجات البنفسجية، النصوص الرمادية الباهتة، الشارات المكررة فوق العناوين، أو إهمال تخصيص `::selection` وشريط التمرير وحلقات التركيز).
3. إذا كانت الواجهة لتطبيق **Android** أو **Apple (iOS/macOS)**، طبق اختبار الهوية الأصلية (`Android Material 3 Slop Test` أو `Apple HIG Slop Test`) وتحقق من الوضع الليلي وتكبير الخط (`1.3x` / `Dynamic Type`).
4. نفذ جميع تعديلات الكود حصراً عبر **`worker-executor` ("العامل")** وتحقق من سلامة البناء (`Build/Typecheck`).

