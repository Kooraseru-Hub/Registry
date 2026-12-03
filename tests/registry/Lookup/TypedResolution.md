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

## Checked baseline candidate

The first implementation experiment intersects the inferred entry type with a read-only string indexer and constrains resolved keys to strings. The annotations are checked rather than asserted; no copy, per-lookup type guard or additional cache is introduced. CastFree.luau exercises the real constructor, singleton key set, dictionary and mutation behavior. The richer per-key return contract remains a separate probe until the solver proves the actual implementation satisfies it. Do not treat a runtime benchmark as evidence of static soundness.

## Second inference experiment

The intersection parameter did not reject an unknown key in the pinned analyzer. Restore the unconstrained generic signature and attempt to establish the read-only indexer through a checked, one-time table refinement instead. This adds a registration-time error for non-table inputs, not a lookup-time guard. It is experimental until the compiler accepts the checked binding and the inferred singleton-key negative test. The fixture now includes independent compiler and explicitly annotated Registry controls to distinguish missing diagnostics from failed inference. No per-key return inference is claimed.

## Third inference experiment

The second experiment correctly rejected the inferred missing key in the live analyzer (run 46951169233). It also exposed an incompatibility between the recursive Registry type instantiated with a raw key union and with the union intersected with string. Keep Resolvable as keyof, and constrain the callable path inside Registry and its checked implementation instead. This preserves the public key alias and uses the same specialization for explicitly annotated and inferred registries. The negative test now accepts sourcemap-qualified diagnostic filenames without accepting unrelated errors. The explicit unknown on the checked read-only input boundary is intentional because ModuleScript exports and heterogeneous entries cannot be safely assumed to have a single concrete value type. This does not prove per-key return inference.

## Fourth inference experiment

Run 46967092998 confirms that missing keys are rejected, but assignment of an inferred Registry to its equivalent explicitly annotated type still fails. Remove the recursive self dependency: Get ignores its receiver, so it accepts a table receiver rather than requiring an identical recursive Registry instantiation. Keep the original positive and negative tests unchanged. This is a receiver-type relaxation, not a cast; runtime lookup behavior is unchanged. Per-key return inference remains unproven.

## Fifth inference experiment

Run 47008787847 still rejects assignment to the explicitly typed Registry after removal of the recursive receiver. Restore the original public Registry signature and use a checked string refinement in the implementation rather than a type intersection. The runtime guard rejects invalid non-string paths; it adds a lookup-time check, so benchmark the new revision rather than reusing old measurements. Keep both compiler contract tests. Preserve multiline analyzer diagnostics and normalize sourcemap paths so any remaining failure is actionable.
