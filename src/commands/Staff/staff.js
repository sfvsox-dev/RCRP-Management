
import {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} from 'discord.js';

import { logger } from '../../utils/logger.js';

function buildStaffEmbed(title, description, color) {
  return new EmbedBuilder()
    .setColor(color)
    .setTitle(title)
    .setDescription(description)
    .setFooter({
      text: 'River City Roleplay | Staff Management',
    })
    .setTimestamp();
}

export default {
  data: new SlashCommandBuilder()
    .setName('staff')
    .setDescription('Manage River City Roleplay staff')

    .setDMPermission(false)

    // PROMOTION COMMAND
    .addSubcommand(subcommand =>
      subcommand
        .setName('promote')
        .setDescription('Promote a staff member')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('Staff member to promote')
            .setRequired(true)
        )
        .addRoleOption(option =>
          option
            .setName('role')
            .setDescription('New staff rank to assign')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('reason')
            .setDescription('Reason for the promotion')
            .setRequired(true)
        )
    )

    // INFRACTION COMMAND
    .addSubcommand(subcommand =>
      subcommand
        .setName('infraction')
        .setDescription('Issue a staff infraction')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('Staff member receiving the infraction')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('reason')
            .setDescription('Reason for the infraction')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('severity')
            .setDescription('Infraction severity')
            .setRequired(true)
            .addChoices(
              { name: 'Warning', value: 'Warning' },
              { name: 'Minor Infraction', value: 'Minor Infraction' },
              { name: 'Major Infraction', value: 'Major Infraction' },
              { name: 'Final Warning', value: 'Final Warning' }
            )
        )
    ),

  category: 'Staff',

  async execute(interaction) {
    try {
      if (!interaction.inGuild()) {
        return interaction.reply({
          content: 'This command can only be used in the server.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const subcommand = interaction.options.getSubcommand();

      // STAFF PROMOTION
      if (subcommand === 'promote') {
        if (
          !interaction.memberPermissions.has(
            PermissionFlagsBits.ManageRoles
          )
        ) {
          return interaction.reply({
            content: 'You need the **Manage Roles** permission to promote staff.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const user = interaction.options.getUser('user');
        const role = interaction.options.getRole('role');
        const reason = interaction.options.getString('reason');

        const member = await interaction.guild.members.fetch(user.id);
        const botMember = await interaction.guild.members.fetchMe();

        if (role.managed || role.position >= botMember.roles.highest.position) {
          return interaction.reply({
            content: 'I cannot assign that role. Check my role hierarchy.',
            flags: MessageFlags.Ephemeral,
          });
        }

        if (member.roles.cache.has(role.id)) {
          return interaction.reply({
            content: 'That member already has this role.',
            flags: MessageFlags.Ephemeral,
          });
        }

        await member.roles.add(
          role,
          `Promotion issued by ${interaction.user.tag}: ${reason}`
        );

        const embed = buildStaffEmbed(
          '🎉 STAFF PROMOTION',
          `Congratulations ${user}!\n\nYou have been promoted in **River City Roleplay**!\n\n**New Rank:** ${role}\n**Reason:** ${reason}\n**Promoted By:** ${interaction.user}`,
          0x2ecc71
        );

        await interaction.channel.send({
          embeds: [embed],
          allowedMentions: { parse: [] },
        });

        return interaction.reply({
          content: `Successfully promoted ${user} to ${role}.`,
          flags: MessageFlags.Ephemeral,
        });
      }

      // STAFF INFRACTION
      if (subcommand === 'infraction') {
        if (
          !interaction.memberPermissions.has(
            PermissionFlagsBits.ModerateMembers
          )
        ) {
          return interaction.reply({
            content: 'You need the **Moderate Members** permission to issue infractions.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const user = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');
        const severity = interaction.options.getString('severity');

        const member = await interaction.guild.members.fetch(user.id);

        const embed = buildStaffEmbed(
          '⚠️ STAFF INFRACTION',
          `A staff infraction has been issued.\n\n**Staff Member:** ${user}\n**Severity:** ${severity}\n**Reason:** ${reason}\n**Issued By:** ${interaction.user}`,
          0xe74c3c
        );

        await interaction.channel.send({
          embeds: [embed],
          allowedMentions: { parse: [] },
        });

        return interaction.reply({
          content: `Successfully recorded an infraction for ${member.user.tag}.`,
          flags: MessageFlags.Ephemeral,
        });
      }

    } catch (error) {
      logger.error('Staff command failed', {
        error: error.message,
        guildId: interaction.guildId,
      });

      const response = {
        content: 'Something went wrong while managing staff.',
        flags: MessageFlags.Ephemeral,
      };

      if (interaction.replied || interaction.deferred) {
        return interaction.followUp(response).catch(() => {});
      }

      return interaction.reply(response).catch(() => {});
    }
  },
};
