# Contributing Guide

We welcome contributions to improve the **Decentralized Voting Truffle** project. Follow these steps to get started.

## 1. Fork the Repository

- Click the **Fork** button on GitHub to create your own copy of the repo.
- Clone your fork locally:

  ```bash
  git clone https://github.com/your-username/decentralized-voting-truffle.git
  cd decentralized-voting-truffle
  ```

## 2. Create a Feature Branch

```bash
git checkout -b feature/your-feature-name
```

Use a descriptive branch name that reflects the work you are doing.

## 3. Set Up the Development Environment

- Install Node.js (v18+), Truffle, and Ganache as described in the **Setup Guide** (`docs/setup.md`).
- Install dependencies:

  ```bash
  npm install
  ```

## 4. Make Your Changes

- Follow the project's coding style:
  - JavaScript/React: use ESLint rules defined in `.eslintrc` (if present).
  - Solidity: use the Solidity style guide (indentation, naming conventions).
- Add or update tests for any new functionality.
- Update documentation files in `docs/` if you add new features or change existing behavior.

## 5. Run Tests

```bash
# Smart contract tests
truffle test
# Front‑end tests
npm run test
```

All tests must pass before submitting a pull request.

## 6. Commit Your Changes

```bash
git add .
git commit -m "feat: short description of your change"
```

Write clear commit messages following the Conventional Commits format.

## 7. Push and Open a Pull Request

```bash
git push origin feature/your-feature-name
```

Then open a PR on the original repository. Provide a concise description of what the PR does, reference any related issues, and include screenshots if UI changes are involved.

## 8. Review Process

- Maintainers will review your PR, request changes if needed, and merge it once it meets quality standards.
- Please be responsive to review comments and make any required updates.

## 9. Code of Conduct

We adhere to the Contributor Covenant Code of Conduct. Be respectful and inclusive in all communications.

## 10. License

All contributions are licensed under the project's MIT license.
