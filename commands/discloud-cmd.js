// Removed MessageEmbed import as we're using raw embed objects
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

// Configuration
const ALLOWED_USER_ID = '985444871722631199';
const API_BASE_URL = 'https://api.discloud.app/v2';
const API_TOKEN = process.env.DISCLOUD_TOKEN;
const PREFIX = 'v.';

// Helper function to make API requests
async function makeRequest(method, endpoint, data = null, headers = {}) {
    try {
        const config = {
            method,
            url: `${API_BASE_URL}${endpoint}`,
            headers: {
                'api-token': API_TOKEN,
                'accept': 'application/json',
                ...headers
            }
        };

        if (data) {
            if (data instanceof FormData) {
                config.data = data;
                Object.assign(config.headers, data.getHeaders());
            } else {
                config.data = data;
            }
        }

        const response = await axios(config);
        return response.data;
    } catch (error) {
        console.error('Discloud API Error:', error.response?.data || error.message);
        return { error: error.response?.data?.message || 'An error occurred' };
    }
}

// Format bytes to human-readable format
function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

// Check if the user is authorized
function isAuthorized(userId) {
    return userId === ALLOWED_USER_ID;
}

// Parse command arguments
function parseArgs(args) {
    const params = {};
    for (let i = 0; i < args.length; i += 2) {
        if (args[i].startsWith('--')) {
            const key = args[i].substring(2);
            params[key] = args[i + 1] || '';
        }
    }
    return params;
}

// Show help message
function showHelp(message) {
    const helpEmbed = {
        color: 0x0099ff,
        title: '📚 Discloud Commands',
        description: 'Manage your Discloud applications with these commands:',
        fields: [
            { name: `${PREFIX}discloud status --appid <id>`, value: 'Get application status' },
            { name: `${PREFIX}discloud start --appid <id>`, value: 'Start an application' },
            { name: `${PREFIX}discloud stop --appid <id>`, value: 'Stop an application' },
            { name: `${PREFIX}discloud restart --appid <id>`, value: 'Restart an application' },
            { name: `${PREFIX}discloud logs --appid <id>`, value: 'View application logs' },
            { name: `${PREFIX}discloud backup --appid <id>`, value: 'Generate a backup' },
            { name: `${PREFIX}discloud ram --appid <id> --mb <amount>`, value: 'Update RAM allocation' },
            { name: `${PREFIX}discloud profile --appid <id> --name <name> --avatar <url>`, value: 'Update profile' },
            { name: `${PREFIX}discloud delete --appid <id>`, value: 'Delete an application' },
            { name: `${PREFIX}discloud help`, value: 'Show this help message' }
        ]
    };

    return message.channel.send({ embeds: [helpEmbed] });
}

// Command handler
module.exports = {
    name: 'discloud',
    description: 'Manage Discloud applications',
    aliases: ['dc'],
    usage: '[command] [--options]',
    cooldown: 3,
    async execute(message, client) {
        // Get the command and arguments
        const args = message.content.slice(client.prefix.length).trim().split(/\s+/);
        args.shift(); // Remove the command name
        
        // If no subcommand is provided, show help
        if (args.length === 0) {
            return showHelp(message);
        }
        // Check if user is authorized
        if (!isAuthorized(message.author.id)) {
            return message.reply('❌ You do not have permission to use this command.');
        }

        // Check if help is requested
        if (args[0].toLowerCase() === 'help') {
            return showHelp(message);
        }

        const command = args[0].toLowerCase();
        const params = parseArgs(args.slice(1));
        const appId = params.appid;

        if (!appId && command !== 'help') {
            return message.reply('❌ Please provide an application ID with `--appid <id>`');
        }

        try {
            switch (command) {
                case 'status':
                    await handleStatus(message, appId);
                    break;
                case 'start':
                    await handleStart(message, appId);
                    break;
                case 'stop':
                    await handleStop(message, appId);
                    break;
                case 'restart':
                    await handleRestart(message, appId);
                    break;
                case 'logs':
                    await handleLogs(message, appId);
                    break;
                case 'backup':
                    await handleBackup(message, appId);
                    break;
                case 'ram':
                    if (!params.mb) {
                        return message.reply('❌ Please specify RAM amount with `--mb <amount>`');
                    }
                    await handleRam(message, appId, parseInt(params.mb));
                    break;
                case 'profile':
                    if (!params.name && !params.avatar) {
                        return message.reply('❌ Please specify at least --name or --avatar');
                    }
                    await handleProfile(message, appId, params.name, params.avatar);
                    break;
                case 'delete':
                    await handleDelete(message, appId);
                    break;
                default:
                    message.reply('❌ Unknown command. Type `v.discloud help` for a list of commands.');
            }
        } catch (error) {
            console.error('Command error:', error);
            message.reply('❌ An error occurred while executing the command.');
        }
    },
};

// Command handlers
async function handleStatus(message, appId) {
    const data = await makeRequest('GET', `/app/${appId}/status`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    const app = data.apps;
    // Use raw embed object (discord.js v14 compatible – no MessageEmbed)
    const embed = {
        color: 0x0099ff,
        title: `📊 Application Status: ${appId}`,
        fields: [
            { name: 'Status',        value: app.container         || 'N/A', inline: true },
            { name: 'CPU Usage',     value: app.cpu               || 'N/A', inline: true },
            { name: 'Memory',        value: app.memory            || 'N/A', inline: true },
            { name: 'SSD',           value: app.ssd               || 'N/A', inline: true },
            { name: 'Network Down',  value: app.netIO?.down       || 'N/A', inline: true },
            { name: 'Network Up',    value: app.netIO?.up         || 'N/A', inline: true },
            { name: 'Last Restart',  value: app.last_restart      || 'N/A', inline: true },
            { name: 'Started At',    value: app.startedAt         || 'N/A', inline: true },
        ],
        timestamp: new Date(),
    };

    message.channel.send({ embeds: [embed] });
}

async function handleStart(message, appId) {
    const data = await makeRequest('PUT', `/app/${appId}/start`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ ${data.message || 'Application started successfully!'}`);
}

async function handleStop(message, appId) {
    const data = await makeRequest('PUT', `/app/${appId}/stop`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ ${data.message || 'Application stopped successfully!'}`);
}

async function handleRestart(message, appId) {
    const data = await makeRequest('PUT', `/app/${appId}/restart`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ ${data.message || 'Application restarted successfully!'}`);
}

async function handleLogs(message, appId) {
    const data = await makeRequest('GET', `/app/${appId}/logs`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    const logs = data.apps.terminal?.small || 'No logs available';
    
    // Split logs if they're too long for Discord
    if (logs.length > 2000) {
        const logChunks = logs.match(/[\s\S]{1,1990}[\n\r]/g) || [];
        
        for (let i = 0; i < Math.min(logChunks.length, 3); i++) {
            await message.channel.send(`\`\`\`\n${logChunks[i]}\`\`\``);
        }
        
        if (logChunks.length > 3) {
            await message.channel.send(`*And ${logChunks.length - 3} more lines...*`);
        }
        
        return message.channel.send(`📜 Logs for ${appId} (showing first ${Math.min(logChunks.length, 3)} of ${logChunks.length} chunks):`);
    }
    
    message.channel.send(`\`\`\`\n${logs}\`\`\``);
}

async function handleBackup(message, appId) {
    const data = await makeRequest('GET', `/app/${appId}/backup`);
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ Backup generated!\n🔗 Download: ${data.backups?.url || 'URL not available'}`);
}

async function handleRam(message, appId, mb) {
    if (mb < 100) {
        return message.reply('❌ Minimum RAM is 100MB');
    }
    
    const data = await makeRequest(
        'PUT',
        `/app/${appId}/ram`,
        { ramMB: mb },
        { 'Content-Type': 'application/json' }
    );
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ ${data.message || `RAM updated to ${mb}MB`}`);
}

async function handleProfile(message, appId, name, avatar) {
    const profileData = {};
    if (name) profileData.name = name;
    if (avatar) profileData.avatarURL = avatar;
    
    const data = await makeRequest(
        'PUT',
        `/app/${appId}/profile`,
        profileData,
        { 'Content-Type': 'application/json' }
    );
    
    if (data.error) {
        return message.reply(`❌ Error: ${data.error}`);
    }

    message.reply(`✅ ${data.message || 'Profile updated successfully!'}`);
}

async function handleDelete(message, appId) {
    // Add a confirmation step
    const filter = m => m.author.id === message.author.id && ['y', 'yes', 'n', 'no'].includes(m.content.toLowerCase());
    
    const confirmation = await message.channel.send(`⚠️ Are you sure you want to delete application ${appId}? This action cannot be undone. (y/n)`);
    
    try {
        const collected = await message.channel.awaitMessages({
            filter,
            max: 1,
            time: 15000,
            errors: ['time']
        });
        
        const response = collected.first().content.toLowerCase();
        
        if (response === 'y' || response === 'yes') {
            const data = await makeRequest('DELETE', `/app/${appId}/delete`);
            
            if (data.error) {
                return message.reply(`❌ Error: ${data.error}`);
            }
            
            message.reply(`✅ ${data.message || 'Application deleted successfully!'}`);
        } else {
            message.reply('❌ Deletion cancelled.');
        }
    } catch (error) {
        message.reply('❌ Confirmation timed out. Please try again.');
    }
}
