---
description: إضافة ميزة جديدة أو تطوير نظام قائم عبر مسار العقود التطويري (Mode B: Contract-Delta Pipeline)
agent: architect-orchestrator
---

قم بتفعيل **المسار الثاني (Mode B: Feature Evolution / Upgrade)** لتنفيذ التطوير التالي:

$ARGUMENTS

التزم بالخطوات الحتمية التالية:
1. حلل أثر الميزة عبر المنصات الخمس (Web, Windows, Linux, Android, Apple) وحدد تصنيف المخاطر (`Tier 0` إلى `Tier 4`).
2. إذا كانت الميزة من الفئة الحساسة (`Tier 3` أو `Tier 4`)، استدعِ `war-room-council` أولاً لنقد التصميم.
3. تناقش مع `polyglot-data-architect` والوكلاء الاختصاصيين المتأثرين بالميزة حتى يعطي الكل ثقته بكمال الخطة (`CONFIDENCE: APPROVED`). إذا كانت هناك نقاط غير واضحة أو جدل بين المختصين، **اسألني لحسم الأمر مع تقديم توصياتك الصريحة (`توصية المدير`)**.
4. اكتب الخطة كاملة مقسمة لمراحل وخطوات بالتفصيل الممل في `.orchestrator/plans/feature-<feature-name>.md`، ثم أعطِ الأمر لـ **`worker-executor` ("العامل" — الكاتب الوحيد للمشروع)** لبدء التنفيذ بتوجيهك مرحلة بمرحلة، ومرر الكود عبر بوابتي `qa-test-assurance` و `secops-auditor`.

