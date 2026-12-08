---
status: accepted
---

# Ordered recipe layers at the adapter interface

Use one normalized design for all adapters and give each adapter a capability-checked target context. Resolve token values at build time and preserve ordered recipe predicates for variant selection, responsive width and interaction states. The Core uses the same layers when resolving individual components, keeping precedence consistent without materializing every possible combination. [Compiler and adapter contract](../compiler.md)
