require("dotenv").config();
const { REST, Routes, SlashCommandBuilder, ChannelType } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Cek latensi bot"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Tampilkan semua perintah yang tersedia"),

  new SlashCommandBuilder()
    .setName("info")
    .setDescription("Tampilkan informasi bot"),

  new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Lempar dadu dengan jumlah sisi tertentu")
    .addIntegerOption(option =>
      option
        .setName("angka")
        .setDescription("Jumlah sisi dadu (misal: 6, 20, 100)")
        .setRequired(true)
        .setMinValue(2)
        .setMaxValue(1000)
    ),

  new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Ajukan pertanyaan kepada bola ajaib")
    .addStringOption(option =>
      option
        .setName("pertanyaan")
        .setDescription("Pertanyaan yang ingin kamu ajukan")
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("quote")
    .setDescription("Dapatkan kutipan motivasi secara acak"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Tampilkan informasi pengguna")
    .addUserOption(option =>
      option
        .setName("target")
        .setDescription("Pengguna yang ingin dilihat (default: diri sendiri)")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Tampilkan informasi server saat ini"),

  new SlashCommandBuilder()
    .setName("voice")
    .setDescription("Kelola bot di voice channel")
    .addSubcommand(sub =>
      sub
        .setName("set")
        .setDescription("Masukkan bot ke voice channel")
        .addChannelOption(option =>
          option
            .setName("channel")
            .setDescription("Pilih voice channel tujuan")
            .addChannelTypes(ChannelType.GuildVoice)
            .setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("stop")
        .setDescription("Keluarkan bot dari voice channel")
    )
    .addSubcommand(sub =>
      sub
        .setName("status")
        .setDescription("Cek apakah bot sedang aktif di voice channel")
    ),

  new SlashCommandBuilder()
    .setName("record")
    .setDescription("Tampilkan durasi bot berada di voice channel secara real-time")

].map(cmd => cmd.toJSON());

const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

(async () => {
  try {
    console.log("[DEPLOY] Mendaftarkan slash commands...");
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands }
    );
    console.log("[DEPLOY] Slash commands berhasil didaftarkan.");
  } catch (err) {
    console.error("[DEPLOY] Gagal mendaftarkan slash commands:", err);
  }
})();
