---
description: تشغيل بوابة الفحص الشامل (اختبارات QA المعزولة + تدقيق الأمان عبر المنصات الخمس + فحص الكود النظيف والمعمارية السداسية)
agent: architect-orchestrator
---

قم بتشغيل **بوابة التدقيق الشامل (Full QA + SecOps + Clean Code Audit)** على النطاق التالي (أو على التعديلات الحالية في المستودع إذا لم يُحدد نطاق):

$ARGUMENTS

1. استدعِ `qa-test-assurance` لتشغيل الاختبارات المناسبة لتصنيف المخاطر وإصدار تقرير `artifacts/qa-reports/<task-id>/<run-id>/report.json`.
2. استدعِ `secops-auditor` لمراجعة الكود ضد سياسة الكود النظيف (`01-clean-code-policy.md`) وسياسة الأمان عبر المنصات (`02-cross-platform-security-policy.md`) وتحديث `SECURITY_EVIDENCE_MATRIX.md`.
3. قدم التقرير النهائي الصارم ذي الـ 5 نقاط.

