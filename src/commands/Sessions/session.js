
import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';

import { logger } from '../../utils/logger.js';

const SSU_STARTER_ROLE_ID = '1586292855624962101';

// Change this to your session announcement channel ID.
const SESSION_CHANNEL_ID = '1586293177583804477';

let sessionActive = false;
let sessionHost = null;
let sessionStartedAt = null;

async function hasSSUStarterRole(interaction) {
  const member = await interaction.guild.members.fetch(interaction.user.id);

  return member.roles.cache.has(SSU_STARTER_ROLE_ID);
}

function buildSessionEmbed(title, description, color) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({ text: 'Georgia State Roleplay | Session Management' })
    .setTimestamp();
}

export default {
  data: new SlashCommandBuilder()
    .setName('session')
    .setDescription('Manage Georgia State Roleplay sessions')
    .setDMPermission(false)

    .addSubcommand(subcommand =>
      subcommand
        .setName('start')
        .setDescription('Start a roleplay session')
    )

    .addSubcommand(subcommand =>
      subcommand
        .setName('end')
        .setDescription('End the current roleplay session')
    )

    .addSubcommand(subcommand =>
      subcommand
        .setName('status')
        .setDescription('Check the current session status')
    ),
  
.addSubcommand(subcommand =>
  subcommand
    .setName('vote')
    .setDescription('Start a session vote')
)
  category: 'Sessions',

  async execute(interaction) {
    try {
      if (!interaction.inGuild()) {
        return interaction.reply({
          content: 'This command can only be used in the server.',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (!(await hasSSUStarterRole(interaction))) {
        return interaction.reply({
          content: 'You need the **SSU Starter** role to use this command.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const subcommand = interaction.options.getSubcommand();
      
// SESSION VOTE
if (subcommand === 'vote') {
  const channel = await interaction.guild.channels.fetch(
    SESSION_CHANNEL_ID
  );

  if (!channel || !channel.isTextBased()) {
    return interaction.reply({
      content: 'The session announcement channel could not be found.',
      flags: MessageFlags.Ephemeral,
    });
  }

  const embed = buildSessionEmbed(
    '🗳️ SESSION VOTE',
    'A Georgia State Roleplay session is being considered!\n\nReact with ✅ if you will be attending.',
    0x3498db
  );

  const message = await channel.send({
    content: '@everyone',
    embeds: [embed],
    allowedMentions: { parse: ['everyone'] },
  });

  await message.react('✅');

  return interaction.reply({
    content: 'Session vote successfully posted!',
    flags: MessageFlags.Ephemeral,
  });
}

// EXISTING SESSION START CODE
if (subcommand === 'start') {
      if (subcommand === 'start') {
        if (sessionActive) {
          return interaction.reply({
            content: 'A session is already active.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const channel = await interaction.guild.channels.fetch(
          SESSION_CHANNEL_ID
        );

        if (!channel || !channel.isTextBased()) {
          return interaction.reply({
            content: 'The session announcement channel could not be found.',
            flags: MessageFlags.Ephemeral,
          });
        }

        sessionActive = true;
        sessionHost = interaction.user;
        sessionStartedAt = Date.now();

        const embed = buildSessionEmbed(
          '🟢 SESSION ACTIVE',
          `A new **Georgia State Roleplay** session is now in progress!\n\nJoin the server and get ready to roleplay!\n\n**Session Host:** ${interaction.user}`,
          0x2ecc71
        );

        await channel.send({
          content: '@everyone',
          embeds: [embed],
          allowedMentions: { parse: ['everyone'] },
        });

        return interaction.reply({
          content: 'Your session has successfully started!',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (subcommand === 'end') {
        if (!sessionActive) {
          return interaction.reply({
            content: 'There is no active session to end.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const channel = await interaction.guild.channels.fetch(
          SESSION_CHANNEL_ID
        );

        sessionActive = false;

        const embed = buildSessionEmbed(
          '🔴 SESSION ENDED',
          `The Georgia State Roleplay session has officially ended.\n\n**Session Host:** ${sessionHost}\n**Ended By:** ${interaction.user}`,
          0xe74c3c
        );

        await channel.send({ embeds: [embed] });

        sessionHost = null;
        sessionStartedAt = null;

        return interaction.reply({
          content: 'The session has successfully ended!',
          flags: MessageFlags.Ephemeral,
        });
      }

      if (subcommand === 'status') {
        if (!sessionActive) {
          return interaction.reply({
            embeds: [
              buildSessionEmbed(
                '⚫ NO ACTIVE SESSION',
                'There is currently no active roleplay session.',
                0x95a5a6
              ),
            ],
            flags: MessageFlags.Ephemeral,
          });
        }

        return interaction.reply({
          embeds: [
            buildSessionEmbed(
              '🟢 SESSION ACTIVE',
              `**Session Host:** ${sessionHost}\n**Started:** <t:${Math.floor(sessionStartedAt / 1000)}:R>`,
              0x2ecc71
            ),
          ],
          flags: MessageFlags.Ephemeral,
        });
      }
    } catch (error) {
      logger.error('Session command failed', {
        error: error.message,
        guildId: interaction.guildId,
      });

      const response = {
        content: 'Something went wrong while managing the session.',
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.replied || interaction.deferred) {
        return interaction.followUp(response).catch(() => {});
      }

      return interaction.reply(response).catch(() => {});
    }
  },
};
