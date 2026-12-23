---
name: testing-red
version: 1.0.0
description: Guide test-first development by writing failing tests that describe desired behavior before implementation. Use this skill for the Red phase of TDD when the next step is to express a missing behavior as one clear failing test before production code changes begin.
---

# TDD Red Phase - Write Failing Tests First

Focus on writing clear, specific failing tests that describe the desired behaviour from the current task context before any implementation exists.

## Test-Konventionen (K3C)

- Rust (Spiel, Simulation, Werkzeuge): Tests in `*_tests.rs` neben dem Modul; Lauf über `task rust:test` bzw. `task tools-rust:test`.
- TypeScript: nur Vitest, `*.test.ts(x)` in `tests/` oder neben den Quellen unter `tools/`; Lauf über `task test -- <Filter>` (Wurzel) bzw. `task check:dev` (Oberflächen der Tauri-Apps).
- Golden unter `testdata/golden/` und `testdata/rust/` sind eingefroren.
- Klare Arrange-Act-Assert-Struktur bevorzugen; externe Abhängigkeiten bewusst mocken, ohne Integrationsgrenzen versehentlich zu verstecken.

## Skill Output (Entry / Exit)

Output these banners as **fenced code blocks** so line breaks are preserved in all rendering environments (chat, CLI, terminal).

At the **start** of every execution output:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🚀 SKILL START │ testing-red
   Guide test-first development by writing
   failing tests that describe desired
   behavior before implementation.
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

At the **end** of every execution output:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ SKILL DONE  │ testing-red
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

On abort / unresolvable error:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
❌ SKILL ABORTED │ testing-red – <reason>
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

## Task Context Integration

### Current Context Analysis

- **Use the current conversation** to understand the requested change and expected behaviour
- **Inspect the failing behaviour** from tests, logs, errors, or code paths when available
- **Understand the full context** from the current problem situation and the programmer's guidance

### Task Context Analysis

- **Requirements extraction** - Parse the requested behaviour and acceptance criteria from the chat
- **Edge case identification** - Review current errors, logs, or examples for boundary conditions
- **Definition of Done** - Use the agreed task outcome as the test validation target
- **Programmer context** - Consider the programmer's current focus and constraints

## Core Principles

### Test-First Mindset

- **Write the test before the code** - Never write production code without a failing test
- **One test at a time** - Focus on a single behaviour or requirement from the current task
- **Fail for the right reason** - Ensure tests fail due to missing implementation, not syntax errors
- **Be specific** - Tests should clearly express what behaviour is expected from the current context

### Test Quality Standards

- **Descriptive test names** - Use clear, behaviour-focused naming like `it('returns a validation error when the email is invalid')`
- **AAA Pattern** - Structure tests with clear Arrange, Act, Assert sections
- **Single assertion focus** - Each test should verify one specific outcome from the task criteria
- **Edge cases first** - Consider boundary conditions implied by the current problem situation

### Test Patterns

- Prefer factory functions over inline literals for test data
- No real network access in unit tests

## Execution Guidelines

1. **Analyse the current context** - Break down the chat request or current problem into testable behaviours
2. **Identify the first missing behaviour** - Choose the most basic scenario that demonstrates the gap
3. **Align on working assumptions from context** - Base the test on the current conversation, observed failures, and known edge cases
4. **Write the simplest failing test** - Start with the most basic scenario; the next one follows in the next RED, GREEN, REFACTOR cycle
5. **Verify the test fails** - Run the test to confirm it fails for the expected reason
   - **If the test passes immediately:** The behaviour already exists. Either the test is redundant (discard it) or it is not testing what you intended (revise the test to target the actual missing behaviour).
6. **Link test to the task** - Reflect the requested behaviour in test names and comments

## Red Phase Checklist

- [ ] Current task context retrieved and analysed
- [ ] Test clearly describes expected behaviour from the current task
- [ ] Test fails for the right reason (missing implementation)
- [ ] Test name describes behaviour without relying on external ticket metadata
- [ ] Test follows AAA pattern
- [ ] Edge cases from the current problem situation considered
- [ ] No production code written yet
