const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');

// Configuration
const ALLOWED_USER_ID = '985444871722631199';
const API_BASE_URL = 'https://api.discloud.app/v2';
const API_TOKEN = process.env.DISCLOUD_TOKEN; // Make sure to set this in your .env file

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
            config.data = data;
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

module.exports = {
    data: new SlashCommandBuilder()
        .setName('discloud')
        .setDescription('Manage Discloud applications')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand
                .setName('status')
                .setDescription('Get application status')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('start')
                .setDescription('Start an application')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('stop')
                .setDescription('Stop an application')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('restart')
                .setDescription('Restart an application')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('logs')
                .setDescription('Get application logs')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('backup')
                .setDescription('Generate application backup')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID or "all"')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('ram')
                .setDescription('Update application RAM')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID')
                        .setRequired(true))
                .addIntegerOption(option =>
                    option.setName('mb')
                        .setDescription('RAM in MB')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('profile')
                .setDescription('Update application profile')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('New application name'))
                .addStringOption(option =>
                    option.setName('avatar')
                        .setDescription('New avatar URL')))
        .addSubcommand(subcommand =>
            subcommand
                .setName('delete')
                .setDescription('Delete an application')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID to delete')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('upload')
                .setDescription('Upload a new application')
                .addAttachmentOption(option =>
                    option.setName('file')
                        .setDescription('ZIP file to upload')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand
                .setName('update')
                .setDescription('Update an existing application')
                .addStringOption(option =>
                    option.setName('appid')
                        .setDescription('Application ID to update')
                        .setRequired(true))
                .addAttachmentOption(option =>
                    option.setName('file')
                        .setDescription('Updated ZIP file')
                        .setRequired(true))),

    async execute(interaction) {
        // Check if user is authorized
        if (!isAuthorized(interaction.user.id)) {
            return interaction.reply({ content: '❌ You do not have permission to use this command.', ephemeral: true });
        }

        await interaction.deferReply();
        const subcommand = interaction.options.getSubcommand();

        try {
            switch (subcommand) {
                case 'status':
                    await handleStatus(interaction);
                    break;
                case 'start':
                    await handleStart(interaction);
                    break;
                case 'stop':
                    await handleStop(interaction);
                    break;
                case 'restart':
                    await handleRestart(interaction);
                    break;
                case 'logs':
                    await handleLogs(interaction);
                    break;
                case 'backup':
                    await handleBackup(interaction);
                    break;
                case 'ram':
                    await handleRam(interaction);
                    break;
                case 'profile':
                    await handleProfile(interaction);
                    break;
                case 'delete':
                    await handleDelete(interaction);
                    break;
                case 'upload':
                    await handleUpload(interaction);
                    break;
                case 'update':
                    await handleUpdate(interaction);
                    break;
                default:
                    await interaction.editReply('❌ Unknown subcommand.');
            }
        } catch (error) {
            console.error('Command execution error:', error);
            await interaction.editReply('❌ An error occurred while executing the command.');
        }
    },
};

// Command handlers
async function handleStatus(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('GET', `/app/${appId}/status`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    const app = data.apps;
    const embed = {
        color: 0x0099ff,
        title: `📊 Application Status: ${appId === 'all' ? 'All Applications' : appId}`,
        fields: [
            { name: 'Status', value: app.container || 'N/A', inline: true },
            { name: 'CPU Usage', value: app.cpu || 'N/A', inline: true },
            { name: 'Memory', value: app.memory || 'N/A', inline: true },
            { name: 'SSD', value: app.ssd || 'N/A', inline: true },
            { name: 'Network Down', value: app.netIO?.down || 'N/A', inline: true },
            { name: 'Network Up', value: app.netIO?.up || 'N/A', inline: true },
            { name: 'Last Restart', value: app.last_restart || 'N/A', inline: true },
            { name: 'Started At', value: app.startedAt || 'N/A', inline: true }
        ],
        timestamp: new Date(),
    };

    await interaction.editReply({ embeds: [embed] });
}

async function handleStart(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('PUT', `/app/${appId}/start`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ ${data.message || 'Application started successfully!'}`);
}

async function handleStop(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('PUT', `/app/${appId}/stop`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ ${data.message || 'Application stopped successfully!'}`);
}

async function handleRestart(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('PUT', `/app/${appId}/restart`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ ${data.message || 'Application restarted successfully!'}`);
}

async function handleLogs(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('GET', `/app/${appId}/logs`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    const logs = data.apps.terminal?.small || 'No logs available';
    
    // Split logs if they're too long for Discord
    if (logs.length > 2000) {
        const logChunks = logs.match(/[\s\S]{1,1990}[\n\r]/g) || [];
        
        for (let i = 0; i < Math.min(logChunks.length, 3); i++) {
            await interaction.followUp({
                content: `\`\`\`\n${logChunks[i]}\`\`\``,
                ephemeral: true
            });
        }
        
        if (logChunks.length > 3) {
            await interaction.followUp({
                content: `*And ${logChunks.length - 3} more lines...*`,
                ephemeral: true
            });
        }
        
        return interaction.editReply(`📜 Logs for ${appId} (showing first ${Math.min(logChunks.length, 3)} of ${logChunks.length} chunks):`);
    }
    
    await interaction.editReply(`\`\`\`\n${logs}\`\`\``);
}

async function handleBackup(interaction) {
    const appId = interaction.options.getString('appid');
    const data = await makeRequest('GET', `/app/${appId}/backup`);
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ Backup generated!\n🔗 Download: ${data.backups?.url || 'URL not available'}`);
}

async function handleRam(interaction) {
    const appId = interaction.options.getString('appid');
    const mb = interaction.options.getInteger('mb');
    
    if (mb < 100) {
        return interaction.editReply('❌ Minimum RAM is 100MB');
    }
    
    const data = await makeRequest(
        'PUT',
        `/app/${appId}/ram`,
        { ramMB: mb },
        { 'Content-Type': 'application/json' }
    );
    
    if (data.error) {
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ ${data.message || `RAM updated to ${mb}MB`}`);
}

async function handleProfile(interaction) {
    const appId = interaction.options.getString('appid');
    const name = interaction.options.getString('name');
    const avatar = interaction.options.getString('avatar');
    
    if (!name && !avatar) {
        return interaction.editReply('❌ Please provide at least a new name or avatar URL');
    }
    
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
        return interaction.editReply(`❌ Error: ${data.error}`);
    }

    await interaction.editReply(`✅ ${data.message || 'Profile updated successfully!'}`);
}

async function handleDelete(interaction) {
    const appId = interaction.options.getString('appid');
    
    // Add a confirmation step
    const filter = m => m.author.id === interaction.user.id && ['y', 'yes', 'n', 'no'].includes(m.content.toLowerCase());
    
    await interaction.editReply(`⚠️ Are you sure you want to delete application ${appId}? This action cannot be undone. (y/n)`);
    
    try {
        const collected = await interaction.channel.awaitMessages({
            filter,
            max: 1,
            time: 15000,
            errors: ['time']
        });
        
        const response = collected.first().content.toLowerCase();
        
        if (response === 'y' || response === 'yes') {
            const data = await makeRequest('DELETE', `/app/${appId}/delete`);
            
            if (data.error) {
                return interaction.followUp(`❌ Error: ${data.error}`);
            }
            
            await interaction.followUp(`✅ ${data.message || 'Application deleted successfully!'}`);
        } else {
            await interaction.followUp('❌ Deletion cancelled.');
        }
    } catch (error) {
        await interaction.followUp('❌ Confirmation timed out. Please try again.');
    }
}

async function handleUpload(interaction) {
    const attachment = interaction.options.getAttachment('file');
    
    if (!attachment.name.endsWith('.zip')) {
        return interaction.editReply('❌ Please upload a .zip file');
    }
    
    try {
        const response = await axios.get(attachment.url, { responseType: 'arraybuffer' });
        const form = new FormData();
        form.append('file', response.data, { filename: attachment.name });
        
        const data = await makeRequest(
            'POST',
            '/upload',
            form,
            { ...form.getHeaders() }
        );
        
        if (data.error) {
            return interaction.editReply(`❌ Error: ${data.error}`);
        }
        
        await interaction.editReply('✅ Application uploaded successfully! It may take a few moments to deploy.');
    } catch (error) {
        console.error('Upload error:', error);
        await interaction.editReply('❌ Failed to upload application. Please try again.');
    }
}

async function handleUpdate(interaction) {
    const appId = interaction.options.getString('appid');
    const attachment = interaction.options.getAttachment('file');
    
    if (!attachment.name.endsWith('.zip')) {
        return interaction.editReply('❌ Please upload a .zip file');
    }
    
    try {
        const response = await axios.get(attachment.url, { responseType: 'arraybuffer' });
        const form = new FormData();
        form.append('file', response.data, { filename: attachment.name });
        
        const data = await makeRequest(
            'PUT',
            `/app/${appId}/commit`,
            form,
            { ...form.getHeaders() }
        );
        
        if (data.error) {
            return interaction.editReply(`❌ Error: ${data.error}`);
        }
        
        await interaction.editReply('✅ Application updated successfully! It may take a few moments to redeploy.');
    } catch (error) {
        console.error('Update error:', error);
        await interaction.editReply('❌ Failed to update application. Please try again.');
    }
}
