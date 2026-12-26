
import {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} from 'discord.js';

import { logger } from '../../utils/logger.js';

// RIVER CITY ROLEPLAY CONFIGURATION
const SESSION_PERMISSION_ROLE_ID = '1576033973899886733';
const SESSION_CHANNEL_ID = '1574399994914410507';

// SESSION STATE
let sessionActive = false;
let sessionHost = null;
let sessionStartedAt = null;

// FETCH GUILD AND CHECK SESSION PERMISSIONS
async function hasSessionPermission(interaction) {
  if (!interaction.guildId) return false;

  const guild = await interaction.client.guilds.fetch(interaction.guildId);
  const member = await guild.members.fetch(interaction.user.id);

  return member.roles.cache.has(SESSION_PERMISSION_ROLE_ID);
}

// BUILD SESSION EMBED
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

    .addSubcommand(subcommand =>
      subcommand
        .setName('start')
        .setDescription('Start a River City Roleplay session')
    )

    .addSubcommand(subcommand =>
      subcommand
        .setName('end')
        .setDescription('End the current session')
    )

    .addSubcommand(subcommand =>
      subcommand
        .setName('status')
        .setDescription('Check the current session status')
    )

    .addSubcommand(subcommand =>
      subcommand
        .setName('vote')
        .setDescription('Create a River City Roleplay session vote')
    ),

  category: 'Sessions',

  async execute(interaction) {
    try {
      // SERVER CHECK
      if (!interaction.inGuild()) {
        return interaction.reply({
          content: 'This command can only be used inside River City Roleplay.',
          flags: MessageFlags.Ephemeral,
        });
      }

      // PERMISSION CHECK
      const hasPermission = await hasSessionPermission(interaction);

      if (!hasPermission) {
        return interaction.reply({
          content: 'You do not have permission to use RCRP session commands.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const subcommand = interaction.options.getSubcommand();

      // FETCH ANNOUNCEMENT CHANNEL
      const guild = await interaction.client.guilds.fetch(interaction.guildId);
      const channel = await guild.channels.fetch(SESSION_CHANNEL_ID);

      if (!channel || !channel.isTextBased() || !channel.send) {
        return interaction.reply({
          content: 'The RCRP session announcement channel could not be found.',
          flags: MessageFlags.Ephemeral,
        });
      }

      // START SESSION
      if (subcommand === 'start') {
        if (sessionActive) {
          return interaction.reply({
            content: 'A River City Roleplay session is already active.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed = buildSessionEmbed(
          '🟢 RIVER CITY ROLEPLAY SESSION STARTED',
          `**A River City Roleplay session is now starting!**\n\n👤 **Host:** ${interaction.user}\n\nJoin the server and get ready to roleplay!\n\nWe hope to see everyone there!`,
          0x2ecc71
        );

        await channel.send({
          content: '@everyone',
          embeds: [embed],
          allowedMentions: { parse: ['everyone'] },
        });

        sessionActive = true;
        sessionHost = interaction.user;
        sessionStartedAt = Date.now();

        return interaction.reply({
          content: 'River City Roleplay session successfully started!',
          flags: MessageFlags.Ephemeral,
        });
      }

      // END SESSION
      if (subcommand === 'end') {
        if (!sessionActive) {
          return interaction.reply({
            content: 'There is currently no active session.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed = buildSessionEmbed(
          '🔴 RIVER CITY ROLEPLAY SESSION ENDED',
          `**The River City Roleplay session has officially ended.**\n\n👤 **Host:** ${sessionHost}\n\nThank you to everyone who attended!\n\nWe hope to see you at the next session!`,
          0xe74c3c
        );

        await channel.send({ embeds: [embed] });

        sessionActive = false;
        sessionHost = null;
        sessionStartedAt = null;

        return interaction.reply({
          content: 'River City Roleplay session successfully ended!',
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION STATUS
      if (subcommand === 'status') {
        if (!sessionActive) {
          return interaction.reply({
            embeds: [
              buildSessionEmbed(
                '⚪ RIVER CITY ROLEPLAY SESSION STATUS',
                'There is currently **no active session**.',
                0x95a5a6
              ),
            ],
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed = buildSessionEmbed(
          '🟢 RIVER CITY ROLEPLAY SESSION STATUS',
          `**A session is currently active!**\n\n👤 **Host:** ${sessionHost}\n🕒 **Started:** <t:${Math.floor(sessionStartedAt / 1000)}:R>`,
          0x2ecc71
        );

        return interaction.reply({
          embeds: [embed],
          flags: MessageFlags.Ephemeral,
        });
      }

      // SESSION VOTE
      if (subcommand === 'vote') {
        const embed = buildSessionEmbed(
          '🗳️ RIVER CITY ROLEPLAY SESSION VOTE',
          '**A River City Roleplay session is being considered!**\n\nReact below to let us know if you will be attending!\n\n✅ = **I will attend**\n❌ = **I cannot attend**',
          0x3498db
        );

        const message = await channel.send({
          content: '@everyone',
          embeds: [embed],
          allowedMentions: { parse: ['everyone'] },
        });

        await message.react('✅');
        await message.react('❌');

        return interaction.reply({
          content: 'River City Roleplay session vote successfully posted!',
          flags: MessageFlags.Ephemeral,
        });
      }

    } catch (error) {
      logger.error('RCRP Session command failed', {
        error: error.message,
        stack: error.stack,
        name: error.name,
        code: error.code,
        guildId: interaction.guildId,
        channelId: SESSION_CHANNEL_ID,
        userId: interaction.user.id,
      });

      const response = {
        content: 'Something went wrong while managing the RCRP session. Please contact an administrator.',
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.replied || interaction.deferred) {
        return interaction.followUp(response).catch(() => {});
      }

      return interaction.reply(response).catch(() => {});
    }
  },
};
