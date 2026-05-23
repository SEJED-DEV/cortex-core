const path = require('path');
const fs = require('fs');

// Simple in-memory storage for member tracking
let lastUpdate = 0;

// Initialize the client (kept for compatibility)
async function initializeRoblox(clientInstance) {
    client = clientInstance; // Store the client instance for sending messages
    console.log('Welcome system initialized');
    return true;
}

// Update member list (simplified, no Roblox integration)
async function updateMemberList() {
    lastUpdate = Date.now();
    return true;
}

// Get the current member count (returns 0 as we're not tracking Roblox members)
function getMemberCount() {
    return 0;
}

// Get a random welcome message
function getWelcomeMessage(username) {
    const messages = [
        `👋 Welcome to the server, ${username}! We're glad to have you here!`,
        `🎉 ${username} has joined the server! Say hello!`,
        `✨ Welcome ${username}! Enjoy your stay!`,
        `👋 Hey ${username}, welcome to the community!`,
        `🌟 ${username} has arrived! Welcome to the server!`
    ];
    return messages[Math.floor(Math.random() * messages.length)];
}

// Get a random goodbye message
function getGoodbyeMessage(username) {
    const messages = [
        `👋 ${username} has left the server. We'll miss you!`,
        `😢 ${username} has left us. Come back soon!`,
        `👋 ${username} has left the building.`
    ];
    return messages[Math.floor(Math.random() * messages.length)];
}

// Get the member count message (kept for compatibility)
function getMemberCountMessage() {
    return ''; // Return empty string as we're removing the counter
}

module.exports = {
    initializeRoblox,
    getMemberCount,
    getWelcomeMessage,
    getGoodbyeMessage,
    getMemberCountMessage,
    updateMemberList
};
