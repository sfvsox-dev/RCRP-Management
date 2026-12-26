
import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';

import { logger } from '../../utils/logger.js';

// CONFIGURATION
const SSU_STARTER_ROLE_ID = '1586292855624962101';
const SESSION_CHANNEL_ID = '1586293177583804477';

// SESSION DATA
let sessionActive = false;
let sessionHost = null;
let sessionStartedAt = null;

// CHECK SSU STARTER ROLE
async function hasSSUStarterRole(interaction) {
  const member = await interaction.guild.members.fetch(
    interaction.user.id
  );

  return member.roles.cache.has(SSU_STARTER_ROLE_ID);
}

// SESSION EMBED
function buildSessionEmbed(title, description, color) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: 'River City Roleplay | Session Management',
    })
    .setTimestamp();
}

export default {
  data: new SlashCommandBuilder()
    .setName('session')
    .setDescription('Manage River City Roleplay sessions')
    .setDMPermission(false)

    // START
    .addSubcommand(subcommand =>
      subcommand
        .setName('start')
        .setDescription('Start a roleplay session')
    )

    // END
    .addSubcommand(subcommand =>
      subcommand
        .setName('end')
        .setDescription('End the current roleplay session')
    )

    // STATUS
    .addSubcommand(subcommand =>
      subcommand
        .setName('status')
        .setDescription('Check the current session status')
    )

    // VOTE
    .addSubcommand(subcommand =>
      subcommand
        .setName('vote')
        .setDescription('Start a session attendance vote')
    ),

  category: 'Sessions',

  async execute(interaction) {
    try {
      // SERVER CHECK
      if (!interaction.inGuild()) {
        return interaction.reply({
          content: 'This command can only be used in the server.',
          flags: MessageFlags.Ephemeral,
        });
      }

      // ROLE CHECK
      if (!(await hasSSUStarterRole(interaction))) {
        return interaction.reply({
          content: 'You need the **SSU Starter** role to use this command.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const subcommand = interaction.options.getSubcommand();

      // FIND SESSION CHANNEL
      const channel = await interaction.guild.channels.fetch(
        SESSION_CHANNEL_ID
      );

      if (!channel || !channel.isTextBased() || !channel.send) {
        return interaction.reply({
          content: 'The session announcement channel could not be found.',
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION VOTE
      if (subcommand === 'vote') {
        const embed = buildSessionEmbed(
          '🗳️ RIVER CITY SESSION VOTE',
          '**A River City Roleplay session is being considered!**\n\nReact below to let us know if you will be attending!\n\n✅ = I will attend\n❌ = I cannot attend',
          0x3498db
        );

        const message = await channel.send({
          content: '@everyone',
          embeds: [embed],
          allowedMentions: {
            parse: ['everyone'],
          },
        });

        await message.react('✅');
        await message.react('❌');

        return interaction.reply({
          content: 'River City session vote successfully posted!',
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION START
      if (subcommand === 'start') {
        if (sessionActive) {
          return interaction.reply({
            content: 'A session is already active.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed = buildSessionEmbed(
          '🟢 SESSION ACTIVE',
          `A new **River City Roleplay** session is now in progress!\n\nJoin the server and get ready to roleplay!\n\n**Session Host:** ${interaction.user}`,
          0x2ecc71
        );

        await channel.send({
          content: '@everyone',
          embeds: [embed],
          allowedMentions: {
            parse: ['everyone'],
          },
        });

        sessionActive = true;
        sessionHost = interaction.user;
        sessionStartedAt = Date.now();

        return interaction.reply({
          content: 'Your River City session has successfully started!',
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION END
      if (subcommand === 'end') {
        if (!sessionActive) {
          return interaction.reply({
            content: 'There is no active session to end.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed = buildSessionEmbed(
          '🔴 SESSION ENDED',
          `The **River City Roleplay** session has officially ended.\n\n**Session Host:** ${sessionHost}\n**Ended By:** ${interaction.user}`,
          0xe74c3c
        );

        await channel.send({
          embeds: [embed],
        });

        sessionActive = false;
        sessionHost = null;
        sessionStartedAt = null;

        return interaction.reply({
          content: 'The River City session has successfully ended!',
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION STATUS
      if (subcommand === 'status') {
        if (!sessionActive) {
          return interaction.reply({
            embeds: [
              buildSessionEmbed(
                '⚫ NO ACTIVE SESSION',
                'There is currently no active River City Roleplay session.',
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
        content: 'Something went wrong while managing the River City session.',
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.replied || interaction.deferred) {
        return interaction.followUp(response).catch(() => {});
      }

      return interaction.reply(response).catch(() => {});
    }
  },
};
