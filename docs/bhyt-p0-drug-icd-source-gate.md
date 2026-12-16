# P0 drug–ICD source admission gate

Source: internal Drive workbook “Cài cảnh báo thuốc và ICD 10 - Thanh toán BHYT”, tab “Thuốc CCĐ và CĐ với ICD”, inspected 2026-12-16. No patient data included.

Inventory: {"rows":198,"registration":198,"age":36,"gender":0,"requiredService":0,"sharedCodes":31}.

Existing parseRuleWorkbook flattens registration, age, sex and required-service constraints into generic code/name ICD patterns. Do not import this tab into the legacy rule table until a scoped resolver and persistence schema preserve these constraints. In particular, a code shared by multiple preparations must not imply identical contraindications. Missing clinical evidence is insufficient data, not a contraindication or payment denial. Existing QD5948 interaction module is separate.

Acceptance: exact registration plus product identity; route/form where relevant; age/sex/service conditions retained; missing inputs -> insufficient; no automatic financial penalty; clinical/legal source verified and effective period recorded. Regression cases: same code different registration, unknown registration, age boundary, missing age, missing required service, differing formulations. Existing database rows need a separate provenance audit before any cleanup. No production DB changes authorized by this document.
