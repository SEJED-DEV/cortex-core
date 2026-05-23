# Contributing to Cortex Core

Thank you for your interest in contributing to **Cortex Core**! Contributions from the open-source community help improve and optimize the bot for everyone.

Here are the guidelines to ensure a smooth contribution process.

---

## 🤝 How Can I Contribute?

### 1. Reporting Bugs 🐛
If you encounter a bug, crash, or unexpected behavior:
1. Search the **Issues** tab to see if the bug has already been reported.
2. If it is new, open a new Issue and use a descriptive title.
3. Provide details on how to reproduce the bug:
   * System environment (Node.js version, OS).
   * Steps to trigger the bug.
   * Log outputs or error stack traces.

### 2. Requesting Features 💡
Have an idea for a new command, utility, or leveling mechanic?
1. Open an Issue and describe the feature.
2. Explain why this feature is valuable and how it fits into the core purpose of Cortex Core.
3. Suggest a command structure or behavior workflow (prefix/slash commands, options, default settings).

### 3. Submitting Pull Requests 🚀
To submit your code changes:
1. **Fork** the repository and create a new branch from `main`:
   ```bash
   git checkout -b feature/my-awesome-feature
   ```
2. Write clean, structured, and well-commented code following the existing structure.
3. Avoid committing `.env` configurations or cache/data files.
4. Verify your changes do not break any existing commands or startup routines:
   ```bash
   node --check index.js
   ```
5. Commit your changes with descriptive messages:
   ```bash
   git commit -m "feat: add user-toggleable levels announcement command"
   ```
6. Push to your branch:
   ```bash
   git push origin feature/my-awesome-feature
   ```
7. Open a **Pull Request** explaining what changes you made, what issue they resolve, and how to manually verify them.

---

## 💻 Style Guide

*   **Formatting**: Use standard 4-space indentation for consistency across files.
*   **Variable Naming**: Use camelCase for variables and functions, and UPPER_SNAKE_CASE for configurations/constants.
*   **Discord.js Practices**: Leverage raw embeds or `EmbedBuilder` where appropriate. Ensure all asynchronous command handling catches and logs exceptions cleanly.
*   **Error Logging**: Print clear, formatted diagnostic logs to the console using `console.log` or `console.error` to help administrators troubleshoot issues.
