const fs = require('fs').promises;
const path = require('path');

// Load welcome messages from JSON file
async function loadWelcomeMessages() {
    try {
        const filePath = path.join(__dirname, '..', 'config', 'welcomeMessages.json');
        const data = await fs.readFile(filePath, 'utf8');
        const { welcomeMessages } = JSON.parse(data);
        return welcomeMessages || [];
    } catch (error) {
        console.error('Error loading welcome messages:', error);
        return ["👋 Welcome {user} to the server! You're member #{count}!"];
    }
}

// Get a random welcome message
async function getWelcomeMessage(member) {
    const welcomeMessages = await loadWelcomeMessages();
    const message = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)];
    return message
        .replace('{user}', member.toString())
        .replace('{count}', member.guild.memberCount);
}

// Handle member join event
async function handleMemberJoin(member) {
    try {
        const channelId = process.env.JOINLEAVE_CHANNEL;
        if (!channelId) {
            console.error('JOINLEAVE_CHANNEL is not set in .env');
            return;
        }

        const channel = member.guild.channels.cache.get(channelId);
        if (!channel) {
            console.error(`Channel with ID ${channelId} not found`);
            return;
        }

        const welcomeMessage = await getWelcomeMessage(member);
        await channel.send(welcomeMessage);
        
    } catch (error) {
        console.error('Error in welcome system:', error);
    }
}

module.exports = {
    handleMemberJoin
};
