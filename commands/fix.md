---
description: إصلاح مشكلة أو عطل برمجي عبر المسار الجراحي السريع المعزول (Mode C: 4-Stage Isolated Triage & TDD Loop)
agent: architect-orchestrator
---

قم بتفعيل **المسار الثالث (Mode C: 4-Stage Isolated Bug Fix — `reproduce -> diagnose -> fix -> verify`)** لحل المشكلة التالية:

$ARGUMENTS

التزم بالخطوات الحتمية التالية:
1. **إعادة الإنتاج والتشخيص وإجماع الثقة (`reproduce, diagnose & consensus`):** افحص السجلات والكود الفعلي وتناقش مع الوكلاء الاختصاصيين المعنيين حتى يعطي الكل ثقته بكمال تشخيص السبب الجذري وخطة الحل (`CONFIDENCE: APPROVED`). إذا كان هناك غموض أو جدل بين المختصين حول الحل، **اسألني لحسم الأمر مع تقديم توصياتك (`توصية المدير`)**.
2. **كتابة خطة الإصلاح التفصيلية (`.orchestrator/plans/fix-<problem-name>.md`):** اكتب خطة حل المشكلة كاملة مقسمة لمراحل وخطوات بالتفصيل الممل في مجلد `.orchestrator/plans/`.
3. **اختبار يفشل أولاً (`qa-test-assurance`):** كلف `qa-test-assurance` بكتابة أو تشغيل **اختبار يعيد إنتاج المشكلة ويفشل أولاً (Failing Reproduction Test)** يثبت وجود الخلل.
4. **الإصلاح الجراحي النظيف عبر العامل (`fix`):** أعطِ الأمر لـ **`worker-executor` ("العامل" — الكاتب الوحيد للمشروع)** لتنفيذ خطوات `.orchestrator/plans/fix-<problem-name>.md` بتوجيهك، ثم أعد تشغيل `qa-test-assurance` للتأكد من تحول الاختبار إلى `PASS` ودقق التعديل عبر `secops-auditor`.
