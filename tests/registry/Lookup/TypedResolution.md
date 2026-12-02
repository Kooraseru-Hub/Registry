# Cast-free typed resolution research

The proposed key-correlated lookup contract is in TypedValues.luau. It checks the consumer-facing type in isolation; it does not certify that the runtime Registry implementation conforms to that contract. Keep this probe out of the runtime lookup suite until the actual implementation passes checked annotations.

Acceptance criteria:
- No explicit type assertions, including double assertions through unknown.
- Existing Register/Get syntax, key autocomplete, mutation and protected lazy resolution remain intact.
- A checked binding or return annotation must establish compatibility of the real implementation with the typed contract.
- Ordinary values retain their types plus the error-string possibility; module exports must remain unknown until inference is justified.
- Verify singleton keys, union keys, broad dictionaries and negative cases in the new Studio solver.
- Existing casts in the baseline implementation also need removal without changing its behavior.

The previous draft forced the runtime object into the desired generic type with a double assertion. It was withdrawn because that does not establish the contract. Do not publish the 2.1.0 release until the implementation is verified.
