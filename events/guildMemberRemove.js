module.exports = {
    name: 'guildMemberRemove',
    once: false,
    async execute(member) {
        console.log(`[${new Date().toISOString()}] Member left: ${member.user.tag} (${member.id}) from ${member.guild.name}`);
    }
};
