# BHYT V2 — Release gate checkpoint 14/12/2026

Scope: PR #839, reviewed head b2e8101c6c4aa0a4194c8a302e491c8e85722c40. This checkpoint does not authorize a merge or migration.

## Verified CI
- GitHub Actions [Quality gate 2796](https://github.com/qarica/QARICA/actions/runs/49214141400), validate job 151400511422: completed successfully, including npm install, lint, test and build. Exact test count and standalone tsc not established by job-step metadata.
- [Vercel Preview](https://vercel.com/qarica/qarica/8j2moN2vJGU1Mk5D8BnzK2BCLeH8): READY for same SHA. Authenticated UI/HTTP acceptance is not established by build success.
- Recheck CI on any new head. PR remains draft.

## P0 security acceptance
The new migration 20261214000001 checks organization and bhyt_review.view for direct SELECT. It does not itself check department scope or sent_at. The API uses additional department filters. Therefore test whether any department-limited role can hold view (including mixed roles); if yes direct PostgREST SELECT may bypass those filters. Do not mark resolved from static tests alone.
- Verify direct browser/client dependencies on bhyt_* before deciding whether to revoke direct SELECT entirely or implement equivalent row predicates.
- Test two organizations with synthetic data: anonymous, same-org no view, same-org department-only, mixed view/respond, full-org view, other-org view, authorized service route. Include unsent findings, other department findings, batches and write denial. Test through PostgREST and HTTP API, not only SQL.
- Verify actual schema and grants read-only; stage migrations and test backup/restore before production. No production mutation in this checkpoint.

## Semantic coverage baseline
Source: topic-semantic-matrix.md. 796 source rows, 352 duplicates, 444 unique entries: 5 COVERED, 198 IMPLEMENTED_UNVERIFIED, 55 PARTIAL, 51 MISSING_RULE, 115 MISSING_DATA, 9 NO_LEGAL_BASIS, 11 OUT_OF_SCOPE. Coverage is not the same as number of rules (297 in matrix). Do not treat keyword matches or missing clinical evidence as violations.

## Next implementation queue (candidate topics, not approved payment rules)
1. 3.6/3.7/3.101 PHCN limits: reuse LIMIT_EXCEEDED; obtain exact current service codes, units, time window, exceptions and applicable source. Include missing quantity/date/config and boundary tests.
2. 3.18/3.43 ventilation/oxygen: establish billing units and eligible time window; distinguish hourly vs daily vs volume, partial days, missing timestamps and multiple admissions. No blanket quantity comparison.
3. 3.37/3.44 chemotherapy: establish matched drug/service codes, administration dates, visit type, effective price source and legitimate exceptions. Never infer outpatient tariff solely from name.
4. 7.70 contrast medication: separate-payment reference by DVKT and date, distinguish missing reference from absence of eligible procedure. No amount until verified.
5. 6.57–6.59 BRAF/EGFR/KRAS: obtain exact indications and alternatives; ICD alone cannot establish clinical ineligibility.

For each: record original source, effective period, positive/negative/missing-data/boundary cases, evidence counters, independent monetary expectations where relevant; regenerate manifests after engine changes. Review high-value topics first, but do not hardcode unsupported legal conclusions.

## Remaining release decision
CI and preview build pass for reviewed head. Security acceptance, authenticated preview acceptance, migration compatibility and independent monetary/clinical acceptance remain open. Separate independently releasable changes only after dependency review; no partial cherry-pick or merge executed here.
