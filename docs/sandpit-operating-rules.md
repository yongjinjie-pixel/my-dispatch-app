# Current sandpit operating rules

Confirmed by operator, 2026-12-15.

- Customer fulfilment comes first. GSL coverage is a soft preference: normally one GSL trip per sand-working truck, with ML preferred for remaining compatible trips when worthwhile. For one or two sand trips, prefer GSL-only when compatible to avoid buying an ML daily permit; this is not a hard threshold. More GSL trips are allowed. Permit cost and travel/loading efficiency are optimization factors, not feasibility constraints. Do not force GSL or ML against customer requirements.
- Respect customer-specific material and source requirements; report infeasible GSL coverage rather than inventing or changing demand.
- GSL: one shared fleet-access permit purchased for two weeks, currently registered to JSN4460. Registration does not restrict other fleet trucks from entering GSL under the current operating arrangement.
- ML: daily permits counted by distinct trucks entering ML, not trips. JSN4460 may hold both its GSL period permit and an ML daily permit on the same date.
- Allocate deliveries first, derive permit counts afterward. Retire legacy permit-driven grouping (4 Near, 2 Near + 1 Far), vehicle binding for GSL and demand inflation to fill permit groups from the daily workflow. Preserve historical records.
- Local deterministic JavaScript only; no AI or cloud dependency.
- Implementation and historical replay pending. Do not interpret this specification as a completed allocator change.

Historical source-of-truth correction: use evening published Masuk ML / Masuk GSL records (sandpitEntries where they represent the published plan) for historical sandpit allocation and planned permit counts. Trip-log customer material source is not reliable evidence of actual pit entry. Use trip logs for actual delivery/workload fairness, not to infer pit choice. Do not treat planned entry as verified actual entry or permit purchase.

Current default: for one or two sand deliveries per truck, prefer GSL only and avoid an ML permit, subject to customer requirements. This is a soft cost preference.


## Comfortable utilisation and operational reserve (2026-12-15)
- Do not minimise sandpit truck count or ML permits at the expense of operational resilience.
- When demand and quarry coverage allow, prefer three sand loads per truck rather than four; retain spare capacity among trucks already entering sandpits for breakdown recovery and late customer orders.
- Four sand loads represent full utilisation for a suitable short-haul profile, not the normal target. Older trucks should normally receive three sand loads; use a fourth only when necessary and within their verified capability.
- Treat three loads as a soft preference, not a universal capacity or a hard constraint. Near/far route profiles, saved daily plans, customer requirements and vehicle availability remain authoritative. Do not infer vehicle age from registration number.
- Permit savings remain secondary to customer coverage, practical workload and operational reserve. Validate this against historical dispatch before release.

### New versus old trucks and route synergy
- New trucks can handle 3 Near + 1 Far sand loads; old trucks cannot normally handle that combination. Budget one fewer load for old trucks relative to comparable new-truck routes (e.g. 2 Near + 1 Far as a planning reference, subject to verified profiles).
- When a quarry delivery destination is close to the sandpit and the route is operationally compatible, the dispatcher may use a five-load combination described as 4 Near sand + 1 Far. Do not assume every quarry order qualifies or infer the fifth load's material without confirming the route definition.
- Use verified vehicle profiles and explicit route compatibility, not plate numbers or generic zone alone. Retain comfortable utilisation preference when demand is low; do not automatically target maximum capacity.

### New versus older truck route profiles
- New trucks can handle 3 Near sand + 1 Far sand. Older trucks cannot handle that combination; budget one fewer trip than the equivalent new-truck profile.
- If the stone delivery destination is close to the sandpit, a suitable new truck can handle 4 Near sand + 1 Stone. This is NOT 4 Near + 1 Far. Older trucks should budget one fewer trip, e.g. 3 Near sand + 1 Stone under equivalent conditions.
- The mixed stone profile requires verified route compatibility, not merely a Stone order. Preserve existing explicit vehicle and daily capacity restrictions. These are capability ceilings, not routine utilisation targets.

### Three-load grouping and stone route compatibility
- Prefer groups of three sand deliveries when demand and feasible route profiles allow. For residual demand, consider a two-load older truck, especially the truck registered on the current GSL period permit; prefer GSL-only when customer rules allow. The GSL permit remains shared, not a truck eligibility restriction.
- Never inflate customer demand to reach a multiple of three. Compare feasible remainder arrangements with quarry coverage and spare capacity; four loads are acceptable when necessary.
- During stone order entry, offer a compact 'Near sandpit?' field. Remember the customer/delivery-site preference for future orders, allow an order-specific override, and treat unknown as not verified for the special mixed route profile. Do not ask repeatedly when a saved answer exists.

### GSL permit compliance clarification (supersedes earlier shared-permit assumptions)
The operator reports PTG enforcement risk when a vehicle other than the registered vehicle uses the GSL period permit. Prefer the registered vehicle (currently JSN4460) for GSL-only residual work. Do not automatically treat another truck as authorised by that permit or recommend unverified permit sharing. Verify lawful vehicle-specific coverage before recommending GSL entry for other trucks; otherwise flag for review and consider compliant alternatives. Read the current permit registration rather than hard-coding 4460. Compliance precedes permit savings. Earlier references to shared access describe operational practice, not verified legal authorisation.

### Current fleet and permit practice (operator clarification)
- Current operating older-truck cohort: JSN4460 and 6307; the operator alternates GSL period permit registration between them every two weeks. Read live registration and availability, not a fixed plate or automatic renewal assumption.
- Prefer the registered older truck for GSL-only residual sand work. The operator reports that other trucks with a same-day ML permit have adequate coverage for ML + GSL under current practice. This coverage is operator-reported, not independently verified legal authorisation; confirm applicable permit terms before treating it as compliant. Do not recommend unverified GSL-only access for other trucks.
- Keep breakdown exclusions and customer material requirements authoritative.

### Opportunity-adjusted fairness
- Equal sandpit-day counts are not the objective. Compare comparable feasible work opportunities and distinguish permit-driven residual assignments from ordinary rotation.
- Prefer the registered older truck for feasible two-load GSL-only residual work rather than underutilising a newer truck. Extra sandpit days arising from this role are legitimate; do not automatically penalise the truck or force inefficient compensating assignments.
- Keep raw Masuk history intact; report ordinary rotation and permit-driven exceptions separately when supported by recorded evidence. Never retrospectively invent reasons for historical assignments. Use actual delivery logs for workload fairness. Historical permit registration must be date-specific.

### Customer unloading compatibility — Yong Seng
- Yong Seng requires a front tipping body that discharges to the left. Current newer trucks discharge left; older trucks JSN4460 and 6307 discharge right and cannot unload at Yong Seng.
- Treat unloading compatibility as a hard dispatch constraint, before fairness, permit optimisation or utilisation. Store vehicle discharge direction and customer/site required direction as reusable master-data attributes rather than relying solely on truck age or plate numbers. Unknown compatibility requires review. Manual planning and automatic recommendations must both respect this physical restriction.

### GSL road burden and normal rotation (latest clarification)
- Registered older truck: prefer GSL-only for one or two sand loads; for three sand loads prefer normal ML + GSL, subject to customer requirements and verified permit coverage. Avoid repeatedly assigning the harder GSL route solely because a period permit exists.
- Three-load ML days count with the same ordinary sandpit rotation weight as other trucks, regardless of GSL registration. Permit-driven one/two-load GSL-only exceptions must remain distinguishable; do not invent historical reasons or assume a numerical discount not yet agreed.
