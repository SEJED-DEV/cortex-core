const { handleMemberJoin } = require('../utils/welcomeSystem');

module.exports = {
    name: 'guildMemberAdd',
    once: false,
    async execute(member) {
        console.log(`[${new Date().toISOString()}] Member joined: ${member.user.tag} (${member.id}) in ${member.guild.name}`);
        
        // Handle the welcome message
        try {
            await handleMemberJoin(member);
        } catch (error) {
            console.error('Error handling member join:', error);
        }
    }
};
