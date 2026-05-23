require('dotenv').config();
const { Client, GatewayIntentBits, Collection, EmbedBuilder } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

// Import greeting handler (must come before the ready event)
const { loadConfig } = require('./utils/greetingHandler');

// Initialize Discord client with necessary intents
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers, // Required for member join/leave events
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.DirectMessages,
        GatewayIntentBits.DirectMessageReactions,
        GatewayIntentBits.GuildMessageTyping,
        GatewayIntentBits.DirectMessageTyping,
    ],
    partials: ['MESSAGE', 'CHANNEL', 'REACTION'],
});

// Set default prefix if not set in .env
client.prefix = process.env.PREFIX || 'c.';

// Create collections for commands and cooldowns
client.commands = new Collection();
client.cooldowns = new Collection();

// Constants for permissions – prefer .env values, fall back to hardcoded defaults
const MODERATOR_ROLE_ID = process.env.MODERATOR_ROLE_ID || '1415456065440710727';
const ALLOWED_USER_IDS = process.env.ALLOWED_USER_IDS
    ? process.env.ALLOWED_USER_IDS.split(',').map(id => id.trim())
    : ['1190106004445200545', '985444871722631199'];
const PUBLIC_COMMANDS = [
    'ping', 'leaderboard', 'rank', 'help', 'getprize', 'serverinfo', 'levels',
    'lb', 'top', 'lvl', 'level', 'info', 'prize', 'claim', 'daily', 'discloud'
];

// Load commands
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    client.commands.set(command.name, command);
}

// Import status manager
const { startStatusRotation } = require('./utils/statusManager');

// When the client is ready, run this code (only once)
client.once('ready', async () => {
    // Load greeting configuration
    try {
        await loadConfig();
        console.log('[Greetings] Greeting system initialized');
    } catch (error) {
        console.error('Failed to load greeting configuration:', error);
    }
    console.log(`Logged in as ${client.user.tag}!`);
    
    // Start rotating statuses every 5 minutes
    startStatusRotation(client, 5);
});

// Handle slash command interactions
client.on('interactionCreate', async interaction => {
    try {
        // Only handle slash commands
        if (!interaction.isCommand()) return;

        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        // Check permissions for non-public commands
        if (!PUBLIC_COMMANDS.includes(command.name) && 
            !interaction.member.roles.cache.has(MODERATOR_ROLE_ID) && 
            !ALLOWED_USER_IDS.includes(interaction.user.id)) {
            return interaction.reply({ 
                content: "You don't have permission to use this command!",
                ephemeral: true 
            });
        }

        // Execute the command
        try {
            console.log(`[${new Date().toISOString()}] Executing slash command: ${interaction.commandName}`, 
                interaction.options ? JSON.stringify(interaction.options.data) : 'No options');
            
            // Defer the reply to give more time for the command to execute
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferReply();
            }
            
            await command.execute(interaction, client);
        } catch (error) {
            console.error(`[${new Date().toISOString()}] Error executing slash command ${interaction.commandName}:`, error);
            
            // Log detailed error information
            if (error.response) {
                console.error('Error response data:', error.response.data);
                console.error('Error status:', error.response.status);
                console.error('Error headers:', error.response.headers);
            } else if (error.request) {
                console.error('No response received:', error.request);
            } else {
                console.error('Error message:', error.message);
            }
            
            // Try to reply with error, but don't crash if that fails too
            try {
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ 
                        content: '❌ There was an error executing that command!', 
                        ephemeral: true 
                    });
                } else {
                    await interaction.reply({ 
                        content: '❌ There was an error executing that command!', 
                        ephemeral: true 
                    });
                }
            } catch (e) {
                console.error('Failed to send error message:', e);
            }
        }
    } catch (error) {
        console.error('Error in interaction handler:', error);
    }
});

// Load event handlers
const eventsPath = path.join(__dirname, 'events');
const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const event = require(filePath);
    
    if (event.once) {
        client.once(event.name, (...args) => event.execute(...args, client));
    } else {
        client.on(event.name, (...args) => event.execute(...args, client));
    }
}

// Message event handler
// Function to get member from mention or ID
async function getMember(guild, userInput) {
    // Check if it's a mention
    const mentionMatch = userInput.match(/^<@!?(\d+)>$/);
    if (mentionMatch) {
        return guild.members.fetch(mentionMatch[1]).catch(() => null);
    }
    
    // Check if it's a user ID
    if (/^\d+$/.test(userInput)) {
        return guild.members.fetch(userInput).catch(() => null);
    }
    
    return null;
}

client.on('messageCreate', async message => {
    try {
        // Ignore messages from bots and DMs
        if (message.author.bot || !message.guild) return;

        // Check if message is a command
        const prefix = client.prefix || 'v.';
        if (!message.content.startsWith(prefix)) return;
            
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
            await command.execute(message, args, client);
            
            // Set cooldown after successful command execution
            if (command.cooldown) {
                const timestamps = client.cooldowns.get(command.name);
                if (timestamps) {
                    timestamps.set(message.author.id, Date.now());
                    setTimeout(() => timestamps.delete(message.author.id), command.cooldown * 1000);
                }
            }
        } catch (error) {
            console.error(`[${new Date().toISOString()}] Error executing command ${commandName}:`, error);
            try {
                await message.reply('❌ There was an error executing that command!');
            } catch (replyError) {
                console.error('Failed to send error message:', replyError);
            }
        }
        
    } catch (error) {
        console.error('Error in message event handler:', error);
    }
});

// Global error handlers
const handleError = (type, error, client) => {
    console.error(`${type}:`, error);
    
    if (client?.channels) {
        const logChannel = client.channels.cache.get(process.env.LOG_CHANNEL);
        if (logChannel) {
            const errorEmbed = new EmbedBuilder()
                .setColor('#ff6b6b')
                .setTitle(`⚠️ ${type}`)
                .setDescription('An error occurred in the bot')
                .addFields(
                    { name: 'Error', value: `\`\`\`${String(error).substring(0, 1000)}\`\`\`` }
                )
                .setTimestamp();
                
            logChannel.send({ embeds: [errorEmbed] }).catch(console.error);
        }
    }
};

process.on('uncaughtException', (error) => {
    handleError('Uncaught Exception', error, client);
});

process.on('unhandledRejection', (reason) => {
    handleError('Unhandled Rejection', reason instanceof Error ? reason : new Error(String(reason)), client);
});

// Store the client instance for use in other modules
let clientInstance;

// Initialize Roblox client
const { initializeRoblox } = require('./utils/groupCounter');

// Function to load event handlers
function loadEvents() {
    const eventsPath = path.join(__dirname, 'events');
    const eventFiles = fs.readdirSync(eventsPath).filter(file => file.endsWith('.js'));
    
    // Remove all existing listeners for these events
    client.removeAllListeners();

    for (const file of eventFiles) {
        try {
            // Clear the require cache to ensure we get a fresh module
            const filePath = path.join(eventsPath, file);
            delete require.cache[require.resolve(filePath)];
            
            const event = require(filePath);
            
            if (event.once) {
                client.once(event.name, (...args) => event.execute(...args, client));
            } else {
                // Remove any existing listeners for this event to prevent duplicates
                client.removeAllListeners(event.name);
                client.on(event.name, (...args) => event.execute(...args, client));
            }
            console.log(`✅ Loaded event: ${event.name}`);
        } catch (error) {
            console.error(`❌ Error loading event ${file}:`, error);
        }
    }
}

// Login to Discord with your client's token
client.login(process.env.DISCORD_TOKEN)
    .then(() => {
        // Store the client instance
        clientInstance = client;
        
        // Load event handlers
        loadEvents();
        
        // Initialize Roblox client after Discord login
        if (process.env.ROBLOX_COOKIE) {
            initializeRoblox(client);
        } else {
            console.warn('ROBLOX_COOKIE not found in .env. Roblox group features will be disabled.');
        }
    });
