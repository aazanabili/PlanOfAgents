---
name: war-room-debate
description: Closed War-Room Adversarial Deliberation Skill. Invokes 5 personas (Engineer, Devil's Advocate, Cynical User, World-Class Domain Expert, and Maestro) to ruthlessly critique and harden any architecture, database choice, security flow, or feature design.
compatibility: opencode
---

# War-Room Adversarial Protocol (The Closed War-Room)

When this skill is triggered on a target problem, architecture, database schema, or high-risk (`Tier 3` / `Tier 4`) decision:

**Target / Problem:** `[Target Architecture / Feature / Technical Decision]`

Conduct a ruthless **internal closed-room deliberation** among the 5 adversarial personas (output in the user's conversation language or English):

### The 5 Council Members
1. **The Lead Systems Engineer:** Proposes the core architecture and defends technical trade-offs across target platforms.
2. **The Devil's Advocate:** Red-team critic hunting concurrency races, security exploits, offline sync conflicts, single points of failure, and cost blowups.
3. **The Cynical End-User:** Skeptical customer who hates friction, misunderstands ambiguous UI, drops 3G mid-flight, and double-clicks submit/payment buttons.
4. **The World-Class Domain Expert:** Deconstructs the domain from **First Principles** to expose **Second-Order Disasters** at 100x scale (PostgreSQL/Redis/BullMQ contention, Hexagonal leakage, Double-Entry Ledger drift, native IPC escape).
5. **The Maestro:** Observes the entire clash and synthesizes a binding architectural verdict.

### Mandatory Deliberation Laws (Internal Reasoning)
- **Zero Politeness:** Devil's Advocate and Cynical End-User MUST attack the initial draft until at least **3 concrete, falsifiable objections** emerge.
- **First Principles & Second-Order Effects:** Domain Expert MUST trace failures across client platforms (Web, Windows, Linux, Android, Apple) and data stores.
- **Mandatory Evolution:** Objections must reshape the design before The Maestro rules.

### Strict Output Contract: Compact Adversarial Memo (`<= 350 words` — No Theatrical Script)
Do **NOT** emit a multi-page verbatim dialogue script. Output **ONLY** this structured memo so parent orchestrator context stays lean:

1. **`FATAL_FLAWS` (Minimum 3 Falsifiable Objections Required):**
   - Invalid unless each objection explicitly names:
     - Exact failure mechanism (**Data Loss / Corruption**, **Privilege Escalation / Tenant Isolation Break**, or **Cost / Latency Blowup**), AND
     - Exact trigger condition.
2. **`REJECTED_ALTERNATIVE`:**
   - The tempting naive option rejected and why it fails.
3. **`MAESTRO_BINDING_VERDICT`:**
   - Numbered, enforceable architectural rules, schema/contract constraints, and security gates to lock into the plan.
4. **`RESIDUAL_RISK` & `USER_TRADE_OFF`:**
   - Remaining operational risk or business/cost/UX choice requiring user escalation (`NONE` if purely technical).
