---
description: إضافة ميزة جديدة أو تطوير نظام قائم عبر مسار العقود التطويري (Mode B: Contract-Delta Pipeline)
agent: architect-orchestrator
---

قم بتفعيل **المسار الثاني (Mode B: Feature Evolution / Upgrade)** لتنفيذ التطوير التالي:

$ARGUMENTS

التزم بالخطوات الحتمية التالية:
1. حلل أثر الميزة عبر المنصات الخمس (Web, Windows, Linux, Android, Apple) وحدد تصنيف المخاطر (`Tier 0` إلى `Tier 4`).
2. إذا كانت الميزة من الفئة الحساسة (`Tier 3` أو `Tier 4`)، استدعِ `war-room-council` أولاً لنقد التصميم.
3. كلف `polyglot-data-architect` بتحديث العقود المشتركة (`packages/shared-contracts`) وترقيات قواعد البيانات (`Expand -> Migrate -> Switch -> Contract`) وأنماط Redis أولاً.
4. وزع التنفيذ على الوكلاء المختصين مع الالتزام الصارم بالمعمارية السداسية النظيفة، ثم مرر الكود عبر بوابتي `qa-test-assurance` و `secops-auditor`.

