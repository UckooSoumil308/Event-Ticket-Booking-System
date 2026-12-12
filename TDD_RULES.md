# TDD & Architecture Rules

These rules are strict and MUST be followed for the entire Event Ticket Booking System project:

1. **Strict Red-Green-Refactor TDD**:
   - During a **RED** phase, ONLY write tests and verify they fail. NEVER write implementation code during a RED phase.
2. **Minimal Green Implementation**:
   - During a **GREEN** phase, write the minimal clean layered code required to make all failing tests pass.
3. **Real Database Only (No In-Memory DB)**:
   - Do NOT use in-memory databases (e.g., `mongodb-memory-server`). All tests must run against a real MongoDB Atlas test database (`MONGODB_TEST_URI`).
4. **SOLID & Layered Architecture**:
   - Follow SOLID principles and the layered flow: `routes -> controllers -> services -> repositories -> models`.
   - Use **Zod** for request validation.
