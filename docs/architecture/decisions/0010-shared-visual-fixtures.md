# 0010 Shared visual fixture expectations with platform-specific checks

## Decision

Use a private framework-free workspace project for common scenario IDs and reference values. Vite, Next.js and Expo present the semantic scenarios through their respective component APIs. The Nx dependency rules allow the fixture project only in playgrounds, so the fixtures stay outside the SDK dependency graph.

Web verifies selected screenshot pixels and computed style dimensions in Chromium. The reference values are independent of compiler output, so an unintended generator change can fail the tests. The screenshot pixel checks omit the transient MUI ripple and tolerate small channel differences. Native automation uses the same values to check resolved iOS and Android slots and retains separate expectations for platform overrides.

## Consequences

An intentional design change needs a reviewed fixture update. Web screenshots support inspection of layout and type. Native screenshots and device accessibility checks require a matching runner and can use the existing fixture IDs.
