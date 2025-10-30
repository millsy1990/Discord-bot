const { 
    Client, 
    GatewayIntentBits, 
    REST, 
    Routes, 
    SlashCommandBuilder, 
    PermissionFlagsBits 
} = require('discord.js');

// === BOT CONFIG ===
const token = 'MTQzMzExMTc0OTYyNzg3MTMzMg.GhREtR.MnfG467_MMLY5PCmRSbkjUb_zyRGIPuE_QAdB4';
const clientId = '1433111749627871332';
const guildId = '1432156838757011569';

// Roles for security system
const modRoleIds = ['MOD_ROLE_ID_1','MOD_ROLE_ID_2']; // All mod roles
const verifiedRoleId = '1432160609603948655';
const suspendedRoleId = '1432160610615033866';
const muteRoleId = '1432160612426711041';

// Create client
const client = new Client({ intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
] });

// === COMMANDS ===
const commands = [
    // Moderation
    new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Replies with Pong!'),

    new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a member')
        .addUserOption(opt => opt.setName('target').setDescription('Member to kick').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

    new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a member')
        .addUserOption(opt => opt.setName('target').setDescription('Member to ban').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    new SlashCommandBuilder()
        .setName('unban')
        .setDescription('Unban a member')
        .addUserOption(opt => opt.setName('target').setDescription('Member to unban').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    new SlashCommandBuilder()
        .setName('mute')
        .setDescription('Mute a member')
        .addUserOption(opt => opt.setName('target').setDescription('Member to mute').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    new SlashCommandBuilder()
        .setName('unmute')
        .setDescription('Unmute a member')
        .addUserOption(opt => opt.setName('target').setDescription('Member to unmute').setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

    // Fun/utility
    new SlashCommandBuilder()
        .setName('say')
        .setDescription('Bot repeats your message')
        .addStringOption(opt => opt.setName('text').setDescription('Text to say').setRequired(true)),

    new SlashCommandBuilder()
        .setName('8ball')
        .setDescription('Ask the magic 8-ball a question')
        .addStringOption(opt => opt.setName('question').setDescription('Your question').setRequired(true)),

    new SlashCommandBuilder()
        .setName('fact')
        .setDescription('Get a random fact'),

    // Anonymous DM
    new SlashCommandBuilder()
        .setName('dm')
        .setDescription('Send an anonymous DM to a user')
        .addUserOption(opt => opt.setName('target').setDescription('User to DM').setRequired(true))
        .addStringOption(opt => opt.setName('message').setDescription('Message text').setRequired(true))
].map(cmd => cmd.toJSON());

// === REGISTER COMMANDS ===
const rest = new REST({ version: '10' }).setToken(token);
(async () => {
    try {
        console.log('Refreshing slash commands...');
        await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
        console.log('Slash commands registered.');
    } catch (err) {
        console.error(err);
    }
})();

// === BOT READY ===
client.once('ready', () => {
    console.log(`Logged in as ${client.user.tag}!`);
});

// === TEMP SPAM MUTE SYSTEM ===
const userMessageCount = new Map();
client.on('messageCreate', async msg => {
    if(msg.author.bot) return;

    const userId = msg.author.id;
    const count = userMessageCount.get(userId) || 0;
    userMessageCount.set(userId, count + 1);

    setTimeout(() => {
        const newCount = userMessageCount.get(userId) || 0;
        if(newCount > 0) userMessageCount.set(userId, newCount - 1);
    }, 5000); // 5-second window

    if(userMessageCount.get(userId) >= 5){
        const member = msg.member;
        if(member && !member.roles.cache.has(muteRoleId)){
            await member.roles.add(muteRoleId);
            userMessageCount.set(userId, 0);
            msg.author.send('⚠️ You were muted for 2 minutes for spamming.').catch(()=>{});
            setTimeout(()=>member.roles.remove(muteRoleId), 120000); // 2 minutes
        }
    }
});

// === MODERATION / FUN COMMAND HANDLER ===
client.on('interactionCreate', async interaction => {
    if(!interaction.isCommand()) return;

    const target = interaction.options.getMember('target');
    switch(interaction.commandName){
        case 'ping':
            await interaction.reply('Pong!');
            break;

        case 'kick':
            if(target){
                await target.kick(`Action by ${interaction.user.tag}`);
                await interaction.reply(`${target.user.tag} has been kicked.`);
            }
            break;

        case 'ban':
            if(target){
                await target.ban({ reason: `Action by ${interaction.user.tag}` });
                await interaction.reply(`${target.user.tag} has been banned.`);
            }
            break;

        case 'unban':
            if(target){
                await interaction.guild.bans.remove(target.id);
                await interaction.reply(`${target.user.tag} has been unbanned.`);
            }
            break;

        case 'mute':
            if(target){
                await target.roles.add(muteRoleId);
                await interaction.reply(`${target.user.tag} has been muted.`);
            }
            break;

        case 'unmute':
            if(target){
                await target.roles.remove(muteRoleId);
                await interaction.reply(`${target.user.tag} has been unmuted.`);
            }
            break;

        case 'say':
            const text = interaction.options.getString('text');
            await interaction.reply(text);
            break;

        case '8ball':
            const answers = ['Yes', 'No', 'Maybe', 'Definitely', 'Ask again later'];
            const q = interaction.options.getString('question');
            await interaction.reply(`${q}? 🎱 ${answers[Math.floor(Math.random()*answers.length)]}`);
            break;

        case 'fact':
            const facts = ['Honey never spoils','Bananas are berries','Octopuses have three hearts','Sharks existed before trees'];
            await interaction.reply(facts[Math.floor(Math.random()*facts.length)]);
            break;

        case 'dm':
            if(target){
                const msgContent = interaction.options.getString('message');
                await target.send(msgContent).catch(()=>{});
                // Store the mapping so we can forward replies
                dmReplyMap.set(target.id, interaction.user.id);
                await interaction.reply({ content: `✅ Anonymous DM sent to ${target.user.tag}`, ephemeral: true });
            }
            break;
    }
});

// === FORWARD REPLIES FROM USER DM TO YOU ===
const dmReplyMap = new Map();
client.on('messageCreate', async msg => {
    if(msg.channel.type === 1){ // DM
        const forwardToUserId = dmReplyMap.get(msg.author.id);
        if(forwardToUserId){
            const user = await client.users.fetch(forwardToUserId);
            user.send(`Reply from ${msg.author.tag}: ${msg.content}`).catch(()=>{});
        }
    }
});

// === COMPROMISED MOD DETECTION ===
client.on('guildMemberUpdate', async (oldMember, newMember) => {
    const hasModRole = modRoleIds.some(r => oldMember.roles.cache.has(r));
    if(!hasModRole) return;

    // Example suspicious condition
    const suspicious = false; // Replace with real detection logic

    if(suspicious){
        const rolesToKeep = [verifiedRoleId, client.user.id];
        const memberRoles = newMember.roles.cache.filter(r => !rolesToKeep.includes(r.id));
        try{
            await newMember.roles.remove(memberRoles);
            await newMember.roles.add(suspendedRoleId);
            newMember.send('⚠️ Your mod roles have been temporarily removed for verification.').catch(()=>{});
        }catch(e){
            console.error(e);
        }
    }
});

// === LOGIN ===
client.login(token);


