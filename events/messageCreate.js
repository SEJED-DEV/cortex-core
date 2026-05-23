const { Collection } = require('discord.js');
const { getOrCreateUser, updateUser } = require('../utils/dataManager');
const { addXP } = require('../utils/xpUtils');
const { sendLevelUpNotification } = require('../utils/levelUpNotifier');
// Bug 3 fix: import handleMessage so the greeting/farewell logic is actually called
const { handleMessage } = require('../utils/greetingHandler');

// Bug 4 fix: read permission constants from env with hardcoded fallbacks
const PUBLIC_COMMANDS = [
    'ping', 'leaderboard', 'rank', 'help', 'getprize', 'serverinfo', 'levels',
    'lb', 'top', 'lvl', 'level', 'info', 'prize', 'claim', 'daily'
];
const MODERATOR_ROLE_ID = process.env.MODERATOR_ROLE_ID || '1415456065440710727';
const ALLOWED_USER_IDS = process.env.ALLOWED_USER_IDS
    ? process.env.ALLOWED_USER_IDS.split(',').map(id => id.trim())
    : ['1190106004445200545', '985444871722631199'];

module.exports = {
    name: 'messageCreate',
    async execute(message, client) {
        try {
            // Ignore messages from bots and DMs
            if (message.author.bot || !message.guild) return;
            
            // Prevent duplicate processing of the same message
            if (message.__processed) return;
            message.__processed = true;
            
            // Set default prefix if not set
            const prefix = client.prefix || 'c.';
            
            // Check if message is a command
            if (message.content.startsWith(prefix)) {
                // Parse command and arguments
                const args = message.content.slice(prefix.length).trim().split(/\s+/);
                const commandName = args.shift()?.toLowerCase();
                
                if (!commandName) return;
                
                // Get the command
                const command = client.commands.get(commandName) || 
                             client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));
                
                if (!command) return;
                
                // Check if the command is not in the public commands list and user doesn't have permissions
                if (!PUBLIC_COMMANDS.includes(command.name) && 
                    !message.member.roles.cache.has(MODERATOR_ROLE_ID) && 
                    !ALLOWED_USER_IDS.includes(message.author.id)) {
                    return message.reply("You don't have permission to use this command!");
                }

                // Handle cooldowns
                if (command.cooldown) {
                    if (!client.cooldowns.has(command.name)) {
                        client.cooldowns.set(command.name, new Collection());
                    }
                    
                    const now = Date.now();
                    const timestamps = client.cooldowns.get(command.name);
                    const cooldownAmount = command.cooldown * 1000;

                    if (timestamps.has(message.author.id)) {
                        const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
                        if (now < expirationTime) {
                            const timeLeft = (expirationTime - now) / 1000;
                            return message.reply(`Please wait ${timeLeft.toFixed(1)} more second(s) before reusing the \`${command.name}\` command.`);
                        }
                    }

                    // Set cooldown
                    timestamps.set(message.author.id, now);
                    setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);
                }
                
                // Execute the command
                try {
                    console.log(`[${new Date().toISOString()}] Executing command: ${commandName} by ${message.author.tag}`);
                    // For message commands, we pass the message as the first parameter
                    await command.execute(message, client);
                } catch (error) {
                    console.error(`[${new Date().toISOString()}] Error executing command ${commandName}:`, error);
                    try {
                        await message.reply('❌ There was an error executing that command!');
                    } catch (replyError) {
                        console.error('Failed to send error message:', replyError);
                    }
                }
                return;
            }

            // ── Bug 3 fix: run greeting/farewell detection on non-command messages ──
            const greetingResponse = handleMessage(message.content, message.author);
            if (greetingResponse) {
                try {
                    await message.channel.send(greetingResponse);
                } catch (err) {
                    console.error('[Greetings] Failed to send greeting response:', err);
                }
                // Still allow XP to be earned for greeting messages – fall through
            }

            console.log(`[${new Date().toISOString()}] Processing message from ${message.author.tag}`);
            
            // Get or create user data
            const user = await getOrCreateUser(message.author.id);
            console.log(`[${new Date().toISOString()}] User data:`, JSON.stringify(user, null, 2));
            
            // Check cooldown (1 minute cooldown between XP gains)
            const now = Date.now();
            const cooldown = 60 * 1000; // 1 minute in milliseconds
            
            if (user.lastMessage && (now - user.lastMessage) < cooldown) {
                console.log(`[${new Date().toISOString()}] User ${message.author.tag} is on cooldown`);
                return; // User is still on cooldown
            }
            
            // Generate random XP between 15 and 25 (inclusive)
            const xpEarned = Math.floor(Math.random() * 11) + 15;
            console.log(`[${new Date().toISOString()}] Awarding ${xpEarned} XP to ${message.author.tag}`);
            
            // Add XP to the user
            const result = await addXP(message.author.id, xpEarned, 'system', 'Message activity');
            console.log(`[${new Date().toISOString()}] XP added:`, JSON.stringify(result, null, 2));
            
            // Update last message timestamp and save
            const updatedUser = {
                ...user,
                lastMessage: now,
                xp: result.user.xp,
                level: result.user.level
            };
            await updateUser(updatedUser);
            console.log(`[${new Date().toISOString()}] User data updated:`, JSON.stringify(updatedUser, null, 2));
            
            // If user leveled up, send a congratulatory message to the configured channel
            if (result.levelUp) {
                try {
                    // Get user's avatar URL
                    const avatarURL = message.author.displayAvatarURL({ format: 'png', dynamic: true, size: 1024 });
                    
                    // Send level up notification
                    await sendLevelUpNotification({
                        userId: message.author.id,
                        level: result.user.level,
                        avatarURL: avatarURL
                    }, client);
                } catch (error) {
                    console.error('Error sending level up notification:', error);
                    // Fallback to simple message if there's an error with the notifier
                    message.channel.send(`🎉 Congratulations ${message.author}! You've reached level ${result.user.level}!`);
                }
            }
            
        } catch (error) {
            console.error(`[${new Date().toISOString()}] Error in messageCreate event:`, error);
        }
    },
};
