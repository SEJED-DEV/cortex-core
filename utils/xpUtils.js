const { getOrCreateUser, updateUser, addXPLog, getTopUsers, getUserXPLogs } = require('./dataManager');

// XP required for each level
// Level 1: 0-99 XP (100 XP to next level)
// Level 2: 100-199 XP (100 XP to next level)
// Level 3: 200-299 XP (100 XP to next level)
// And so on...
function getXPForLevel(level) {
    // Always require 100 XP to reach the next level
    return 100;
}

// Calculate level based on XP
// Each level requires 100 XP to reach the next level
function getLevelFromXP(xp) {
    if (xp <= 0) return 1; // Minimum level is 1
    
    // Simple calculation: level = floor(xp / 100) + 1
    // This means:
    // 0-99 XP = Level 1
    // 100-199 XP = Level 2
    // 200-299 XP = Level 3
    // And so on...
    return Math.max(1, Math.floor(xp / 100) + 1);
}

// Add XP to a user
async function addXP(userId, amount, moderatorId = 'system', reason = '') {
    return modifyXP(userId, amount, 'add', moderatorId, reason);
}

// Remove XP from a user
async function removeXP(userId, amount, moderatorId, reason = '') {
    return modifyXP(userId, -amount, 'remove', moderatorId, reason);
}

// Set XP for a user
async function setXP(userId, amount, moderatorId, reason = '') {
    const user = await getOrCreateUser(userId);
    const oldXP = user.xp;
    const oldLevel = user.level;
    
    user.xp = Math.max(0, amount);
    user.level = getLevelFromXP(user.xp);
    
    await updateUser(user);
    
    // Log the action
    await addXPLog({
        userId,
        action: 'set',
        amount: amount - oldXP,
        oldXP,
        newXP: user.xp,
        moderatorId,
        reason
    });
    
    return { user, levelUp: user.level > oldLevel };
}

// Modify XP (internal use only)
async function modifyXP(userId, amount, action, moderatorId, reason = '') {
    const user = await getOrCreateUser(userId);
    const oldXP = user.xp;
    const oldLevel = user.level;
    
    user.xp = Math.max(0, user.xp + amount);
    user.level = getLevelFromXP(user.xp);
    
    await updateUser(user);
    
    // Log the action
    await addXPLog({
        userId,
        action,
        amount: Math.abs(amount),
        oldXP,
        newXP: user.xp,
        moderatorId,
        reason
    });
    
    return { user, levelUp: user.level > oldLevel };
}

// Get top users by XP
async function getLeaderboard(limit = 10) {
    return await getTopUsers(parseInt(limit));
}

// Get user rank
async function getUserRank(userId) {
    const users = await getTopUsers();
    const rank = users.findIndex(user => user.userId === userId) + 1;
    return { rank, totalUsers: users.length };
}

// Get XP logs for a user
async function getXPLogs(userId) {
    return await getUserXPLogs(userId, 10);
}

module.exports = {
    getXPForLevel,
    getLevelFromXP,
    addXP,
    removeXP,
    setXP,
    getLeaderboard,
    getUserRank,
    getXPLogs
};
