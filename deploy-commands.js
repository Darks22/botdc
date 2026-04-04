require("dotenv").config();
const { REST, Routes, SlashCommandBuilder, ChannelType } = require("discord.js");

const commands = [

  new SlashCommandBuilder().setName("ping").setDescription("Cek bot aktif"),

  new SlashCommandBuilder().setName("help").setDescription("Daftar command"),

  new SlashCommandBuilder().setName("info").setDescription("Info bot"),

  new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Lempar dadu")
    .addIntegerOption(option =>
      option.setName("angka").setDescription("Jumlah sisi dadu").setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Tanya bola ajaib")
    .addStringOption(option =>
      option.setName("pertanyaan").setDescription("Pertanyaan kamu").setRequired(true)
    ),

  new SlashCommandBuilder().setName("quote").setDescription("Kutipan motivasi"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Info user")
    .addUserOption(option =>
      option.setName("target").setDescription("User").setRequired(false)
    ),

  new SlashCommandBuilder().setName("serverinfo").setDescription("Info server"),

  // 🔒 VOICE (SUDAH FIX DROPDOWN)
  new SlashCommandBuilder()
    .setName("voice")
    .setDescription("Voice control")
    .addSubcommand(sub =>
      sub.setName("set")
        .setDescription("Pilih voice channel")
        .addChannelOption(option =>
          option
            .setName("channel")
            .setDescription("Pilih voice channel")
            .addChannelTypes(ChannelType.GuildVoice) // ✅ FIX DISINI
            .setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName("stop").setDescription("Keluar VC")
    )
    .addSubcommand(sub =>
      sub.setName("status").setDescription("Status VC")
    ),

  new SlashCommandBuilder().setName("record").setDescription("Durasi VC")

].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  await rest.put(
    Routes.applicationCommands(process.env.CLIENT_ID), // global (semua server)
    { body: commands }
  );
  console.log("✅ Slash command berhasil didaftarkan");
})();