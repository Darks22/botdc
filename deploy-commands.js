require("dotenv").config();
const { REST, Routes, SlashCommandBuilder, ChannelType } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Cek latensi bot dan API Discord secara real-time"),

  new SlashCommandBuilder()
    .setName("help")
    .setDescription("Tampilkan semua perintah yang tersedia beserta penjelasannya"),

  new SlashCommandBuilder()
    .setName("info")
    .setDescription("Tampilkan informasi lengkap tentang bot"),

  new SlashCommandBuilder()
    .setName("roll")
    .setDescription("Lempar dadu dengan jumlah sisi tertentu")
    .addIntegerOption(option =>
      option
        .setName("angka")
        .setDescription("Jumlah sisi dadu (contoh: 6, 20, 100)")
        .setRequired(true)
        .setMinValue(2)
        .setMaxValue(1000)
    ),

  new SlashCommandBuilder()
    .setName("8ball")
    .setDescription("Ajukan pertanyaan kepada bola ajaib dan dapatkan jawabannya")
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
    .setDescription("Tampilkan informasi lengkap tentang seorang pengguna")
    .addUserOption(option =>
      option
        .setName("target")
        .setDescription("Pengguna yang ingin dilihat (default: dirimu sendiri)")
        .setRequired(false)
    ),

  new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Tampilkan informasi lengkap tentang server ini"),

  new SlashCommandBuilder()
    .setName("setwelcome")
    .setDescription("Atur channel untuk pesan sambutan dan perpisahan member")
    .addChannelOption(option =>
      option
        .setName("channel")
        .setDescription("Channel tujuan pesan sambutan & perpisahan")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    ),

  new SlashCommandBuilder()
    .setName("voice")
    .setDescription("Kelola bot di dalam voice channel")
    .addSubcommand(sub =>
      sub
        .setName("set")
        .setDescription("Masukkan bot ke dalam voice channel pilihan")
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
    console.log("[DEPLOY] Berhasil mendaftarkan", commands.length, "slash commands.");
  } catch (err) {
    console.error("[DEPLOY] Gagal mendaftarkan slash commands:", err);
  }
})();
