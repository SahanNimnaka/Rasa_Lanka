# Recipe Approval Workflow — Phase 2

## Record layers

1. **Source capture (immutable):** retain original workbook/file, path, capture date, SHA-256, worksheet/row locator, exact recipe and ingredient text, units, source title/URL, and any source page/section. Never edit the captured copy.
2. **Reviewed evidence:** a reviewer records source checks, contradictions, missing evidence, identity/category observations, and interpretations. Keep original fields alongside proposed fields; never replace source facts with inferred values.
3. **Approved recipe record:** only approved changes appear in the controlled approved version. Each change links to the source capture and review decision and retains a change history.

## Review and approval sequence

1. Confirm stable recipe ID, source identity, category, and whether the record is active or retained/excluded.
2. Verify each ingredient against the source. Preserve exact quantity and unit wording. Label quantity evidence as source-stated, legitimate qualitative, range, size/length descriptor, ambiguous, missing/unspecified, or disputed.
3. Verify ingredient preparation, method steps, yields, prep/cook/total time and passive time. Keep source-stated, assumed, interpreted, and derived facts separate.
4. Route specialist matters to a qualified Sri Lankan recipe expert; route age-based nutrition/portion claims to a qualified dietitian/nutritionist. Record reviewer identity, qualifications/role, evidence, date, and scope of review.
5. A recipe owner reviews proposed content decisions, category/display mapping, unresolved conflicts, and publication readiness. Assistant recommendations do not count as approval.
6. Record explicit approval or rejection with date, scope, exact before/after values, rationale, and version/hash. If any critical field is unresolved, the recipe remains under review and is not active for customer-facing use.
7. Preserve old approved versions and source captures. Corrections are append-only in the change log; do not erase source evidence.

## Minimum evidence fields for a decision

- Recipe_ID and Ingredient_ID or recipe field name
- Source workbook/file and SHA-256; sheet/row or source page/section; URL and access date when applicable
- Exact original value, exact proposed value, unit, and evidence quotation or concise paraphrase
- Status: verified source fact / legitimate qualitative / unresolved / proposed / owner-approved / expert-approved / rejected / deferred
- Reviewer and role, review date, rationale, confidence/limitation
- Owner decision and date where required; change-log entry and approved-version identifier

## Active recipe gate

An active customer-facing recipe requires verified identity and category; complete, source-supported ingredient list; preserved quantity wording and units with unresolved values explicitly handled; approved yield basis; reviewed instructions and time claims; source provenance; required recipe-expert validation; owner approval; and a traceable approved version. Any nutritional or age-based serving claim additionally requires qualified nutrition validation and explicit owner approval.

No record is imported or represented as schema-approved by completing this workflow. Database/API design, import, and implementation require separate authorization.
