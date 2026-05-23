# 🧠 Cortex Core

[![Discord.js](https://img.shields.io/badge/discord.js-v14.14-blue.svg?logo=discord&logoColor=white)](https://discord.js.org)
[![Node.js](https://img.shields.io/badge/node.js-%3E%3D18.x-green.svg?logo=node.js&logoColor=white)](https://nodejs.org)
[![License](https://img.shields.io/badge/license-MIT%20with%20Attribution-orange.svg)](./LICENSE)
[![Creator](https://img.shields.io/badge/creator-sejed.dev-purple.svg)](https://discord.com)

**Cortex Core** is a premium, feature-rich, and modular Discord utility and moderation bot built with `discord.js` v14. It is designed to provide server administrators with robust management controls, engaging gamification elements (XP & Leveling), interactive welcome systems, and advanced Discloud deployment management directly from Discord text channels.

---

## ✨ Features

🛡️ **Robust Moderation Suite**
*   **Infractions**: Issue official warnings (`c.warn`), view history (`c.modlogs`), and remove warnings (`c.removewarn`).
*   **Access Control**: Timeout users (`c.mute`/`c.unmute`), kick offenders (`c.kick`), and ban/unban users (`c.ban`/`c.unban`).
*   **Utility**: Bulk-delete messages (`c.purge`) to keep chat clean.

📈 **Dynamic XP & Leveling System**
*   **Automatic XP**: Active chat participants receive random XP rewards on cooldown.
*   **Gamified Rewards**: Claim daily rewards (`c.daily`) and rank prizes (`c.claim`/`c.getprize`).
*   **Social Metrics**: Check current stats (`c.rank`/`c.lvl`) or see who leads the guild (`c.leaderboard`/`c.top`).
*   **Developer Actions**: Manage experience programmatically (`c.addxp`, `c.removexp`, `c.setxp`) and view debug details (`c.xplogdev`).

👋 **Custom Join/Leave Greetings**
*   Configurable greeting cards and message notifications to welcome new guild members and bid farewell.

🌌 **Discloud CLI Integration**
*   Upload, check status, restart, and delete Discloud-hosted apps directly via Discord chat prefix/slash commands (`c.discloud`).

🎮 **Interactive Systems**
*   Create and manage giveaways (`c.giveaway`) to engage your community.
*   Check server statistics (`c.serverinfo`, `c.membercount`) or have the bot speak (`c.say`).

---

## 🛠️ Installation & Setup

Follow these steps to run Cortex Core on your own system:

### 1. Prerequisites
*   [Node.js](https://nodejs.org/) v18.0.0 or higher.
*   A Discord Developer Application with a Bot User.
*   Enable **Gateway Intents** in your Discord Developer portal:
    *   `Guild Members`
    *   `Guild Messages`
    *   `Message Content`

### 2. Clone the Repository
```bash
git clone https://github.com/SEJED-DEV/cortex-core.git
cd cortex-core
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Create a file named `.env` in the root directory (based on the sample below) and populate it with your tokens and IDs:

```env
# Bot Configuration
DISCORD_TOKEN=your_discord_bot_token_here
CLIENT_ID=your_discord_client_id_here
PREFIX=c.

# Channel IDs
JOINLEAVE_CHANNEL=your_welcome_farewell_channel_id
ROBLOX_CHANNEL=your_roblox_logging_channel_id

# Moderator Configuration
MODERATOR_ROLE_ID=your_primary_mod_role_id
MODERATION_ROLE_IDS=comma_separated_moderator_role_ids
ALLOWED_USER_IDS=comma_separated_superadmin_user_ids

# Discloud Integration (Optional)
DISCLOUD_TOKEN=your_discloud_api_token_here

# Log configuration
LOG_GUILD_ID=your_guild_id_for_logs
LOG_CATEGORY_ID=your_category_id_for_logs

# Roblox Cookie (Optional, if using Roblox counter integrations)
ROBLOX_COOKIE=your_roblox_security_cookie_here
```

### 5. Deploy Application (Slash) Commands
Deploy the slash commands to Discord:
```bash
node deploy-commands.js
```

### 6. Start the Bot
Run the bot in production mode:
```bash
npm start
```
Or run the bot in development mode with hot-reloading (requires nodemon):
```bash
npm run dev
```

---

## 📂 Project Structure

```text
├── commands/            # Slash & Prefix command files
├── config/              # Custom configurations (greetings, level-up alerts)
├── data/                # Local data storage (users, mod logs, XP logs)
├── events/              # Event handlers (ready, messageCreate, etc.)
├── utils/               # Internal utility modules (data managers, calculators)
├── .env                 # Local configuration variables (gitignored)
├── discloud.config      # Discloud deployment configuration
├── deploy-commands.js   # Script to register slash commands
├── delete-commands.js   # Script to clean up registered slash commands
├── index.js             # Main entrance file
└── package.json         # Node metadata and dependencies
```

---

## ☁️ Deploying on Discloud

Cortex Core is configured out-of-the-box for [Discloud](https://discloud.app) hosting.

1. Adjust `discloud.config` parameters if needed (e.g., RAM size, Node.js version):
    ```config
    NAME="Cortex_Core"
    AVATAR=https://i.imgur.com/bWhx7OT.png
    TYPE=bot
    MAIN=index.js
    RAM=100
    AUTORESTART=false
    VERSION=18
    APT=tools
    ```
2. Compress files (excluding `node_modules` and `.env`) into a `.zip` archive.
3. Upload to Discloud via their Dashboard or the built-in Discloud console commands (`c.discloud`).

---

## 📄 License & Attribution

This project is licensed under a modified MIT License. It is **100% free** to use, copy, modify, merge, and distribute. 

**Condition of Use**:
You must attribute the original author by either:
1. Mentioning **`sejed.dev`** on Discord.
2. Including a link back to this original **GitHub repository**.

See the [LICENSE](./LICENSE) file for the full text.
