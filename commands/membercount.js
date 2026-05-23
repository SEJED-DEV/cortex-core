const { SlashCommandBuilder } = require('discord.js');
const { getMemberCountMessage } = require('../utils/groupCounter');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('membercount')
        .setDescription('Shows the current member count of the Roblox group'),
    
    async execute(interaction) {
        const message = getMemberCountMessage();
        await interaction.reply(message);
    },
};
