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
