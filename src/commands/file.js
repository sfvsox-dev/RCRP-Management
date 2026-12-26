import { SlashCommandBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';
import { createEmbed } from '../../utils/embeds.js';
import { InteractionHelper } from '../../utils/interactionHelper.js';
import { logger } from '../../utils/logger.js';

const SESSIONS = {
  vote:     { title: '🗳️ Session Vote',     text: 'React with ✅ if you will join the session.', color: 'info',    ping: true },
  start:    { title: '🟢 Session Started',  text: 'A session is now live. Come join!',          color: 'success', ping: true },
  boost:    { title: '📈 Session Boost',    text: 'We need more players. Hop in!',              color: 'warning', ping: true },
  shutdown: { title: '🔴 Session Shutdown', text: 'The session has ended. Thanks for playing!', color: 'error',   ping: false },
};

export default {
  data: new SlashCommandBuilder()
    .setName('session')
    .setDescription('Manage roleplay sessions')
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('vote').setDescription('Start a session vote'))
    .addSubcommand((s) => s.setName('start').setDescription('Announce a session start'))
    .addSubcommand((s) => s.setName('boost').setDescription('Ask for more players'))
    .addSubcommand((s) => s.setName('shutdown').setDescription('Announce a session shutdown')),
  category: 'Community',

  async execute(interaction) {
    const ok = await InteractionHelper.safeDefer(interaction, { flags: MessageFlags.Ephemeral });
    if (!ok) return;

    const reply = (content) => InteractionHelper.safeEditReply(interaction, { content });
    const staffRole = process.env.SESSION_STAFF_ROLE_ID;
    const pingRole = process.env.SESSION_PING_ROLE_ID;

    const allowed =
      interaction.member.permissions.has(PermissionFlagsBits.ManageGuild) ||
      (staffRole && interaction.member.roles.cache.has(staffRole));
    if (!allowed) return reply('You do not have permission to manage sessions.');

    try {
      const session = SESSIONS[interaction.options.getSubcommand()];
      const embed = createEmbed({
        title: session.title,
        description: `${session.text}\n\nHost: ${interaction.user}`,
        color: session.color,
      });

      const shouldPing = session.ping && pingRole;
      const message = await interaction.channel.send({
        content: shouldPing ? `<@&${pingRole}>` : undefined,
        embeds: [embed],
        allowedMentions: { roles: shouldPing ? [pingRole] : [] },
      });

      if (interaction.options.getSubcommand() === 'vote') await message.react('✅');
      await reply('Session announcement posted.');
    } catch (error) {
      logger.error('Session command error:', error);
      await reply('Could not post. Check my permissions in this channel.');
    }
  },
};
