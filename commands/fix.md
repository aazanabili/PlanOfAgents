---
description: إصلاح مشكلة أو عطل برمجي عبر المسار الجراحي السريع المعزول (Mode C: 4-Stage Isolated Triage & TDD Loop)
agent: architect-orchestrator
---

قم بتفعيل **المسار الثالث (Mode C: 4-Stage Isolated Bug Fix — `reproduce -> diagnose -> fix -> verify`)** لحل المشكلة التالية:

$ARGUMENTS

التزم بالخطوات الحتمية التالية:
1. **إعادة الإنتاج والتشخيص المعزول (`reproduce & diagnose`):** افحص السجلات والكود الفعلي لتحديد السبب الجذري بدقة. ضع أي ملفات أو سكربتات تشخيص مؤقتة في مجلد عزل خارج شجرة المشروع (`<os-temp>/triage-<task-id>`) حتى لا تتسخ شجرة Git.
2. **اختبار يفشل أولاً (`qa-test-assurance`):** كلف `qa-test-assurance` بكتابة أو تشغيل **اختبار يعيد إنتاج المشكلة ويفشل أولاً (Failing Reproduction Test)** يثبت وجود الخلل.
3. **الإصلاح الجراحي النظيف (`fix`):** كلف الوكيل المختص بإصلاح الكود بأصغر تعديل نظيف ومكتمل يحترم المعمارية السداسية (`Hexagonal Architecture`).
4. **التحقق والتنظيف (`verify`):** أعد تشغيل `qa-test-assurance` للتأكد من تحول الاختبار إلى `PASS`، ودقق التعديل عبر `secops-auditor`، ثم امسح أي ملفات تشخيص مؤقتة.
