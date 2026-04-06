require("dotenv").config();

const http = require("http");
http.createServer((req, res) => res.end("OK")).listen(8080);

const {
  Client,
  GatewayIntentBits,
  ChannelType,
  EmbedBuilder,
  Colors
} = require("discord.js");

const {
  joinVoiceChannel,
  getVoiceConnection
} = require("@discordjs/voice");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

let voiceStart = null;

client.once("clientReady", () => {
  console.log(`[BOT] Online sebagai ${client.user.tag}`);
  client.user.setActivity("/help | Bot aktif 24/7");
});

client.on("error", (err) => console.error("[ERROR]", err));
process.on("unhandledRejection", (err) => {
  if (err && err.message && err.message.includes("Cannot perform IP discovery")) {
    console.warn("[VOICE] Koneksi voice gagal (UDP tidak didukung). Membersihkan koneksi...");
    client.guilds.cache.forEach((guild) => {
      const conn = getVoiceConnection(guild.id);
      if (conn) conn.destroy();
    });
    voiceStart = null;
    return;
  }
  console.error("[UNHANDLED]", err);
});

client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const cmd = interaction.commandName;

  // ─── PING ────────────────────────────────────────────────────────────────
  if (cmd === "ping") {
    const latency = Date.now() - interaction.createdTimestamp;
    const embed = new EmbedBuilder()
      .setColor(Colors.Green)
      .setTitle("🏓 Pong!")
      .addFields(
        { name: "Latensi Bot", value: `${latency}ms`, inline: true },
        { name: "Latensi API", value: `${Math.round(client.ws.ping)}ms`, inline: true }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── HELP ─────────────────────────────────────────────────────────────────
  if (cmd === "help") {
    const embed = new EmbedBuilder()
      .setColor(Colors.Blurple)
      .setTitle("📋 Daftar Perintah Bot")
      .setDescription("Berikut adalah semua perintah yang tersedia.")
      .addFields(
        {
          name: "🔧 Utilitas",
          value: "`/ping` — Cek latensi bot\n`/help` — Tampilkan daftar perintah\n`/info` — Informasi bot",
          inline: false
        },
        {
          name: "🎲 Hiburan",
          value: "`/roll` — Lempar dadu\n`/quote` — Kutipan motivasi\n`/8ball` — Tanya bola ajaib",
          inline: false
        },
        {
          name: "🔍 Informasi",
          value: "`/userinfo` — Info pengguna\n`/serverinfo` — Info server",
          inline: false
        },
        {
          name: "🎙️ Voice",
          value: "`/voice set` — Masuk voice channel\n`/voice stop` — Keluar voice channel\n`/voice status` — Status voice\n`/record` — Lihat durasi di VC",
          inline: false
        }
      )
      .setFooter({ text: "Gunakan / untuk memulai perintah" })
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── INFO ─────────────────────────────────────────────────────────────────
  if (cmd === "info") {
    const embed = new EmbedBuilder()
      .setColor(Colors.Blurple)
      .setTitle("🤖 Informasi Bot")
      .setThumbnail(client.user.displayAvatarURL())
      .addFields(
        { name: "Nama", value: client.user.tag, inline: true },
        { name: "Library", value: "discord.js v14", inline: true },
        { name: "Uptime", value: formatUptime(client.uptime), inline: true },
        { name: "Server", value: `${client.guilds.cache.size} server`, inline: true }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── ROLL ─────────────────────────────────────────────────────────────────
  if (cmd === "roll") {
    const max = interaction.options.getInteger("angka") || 6;
    const hasil = Math.floor(Math.random() * max) + 1;
    const embed = new EmbedBuilder()
      .setColor(Colors.Yellow)
      .setTitle("🎲 Lempar Dadu")
      .setDescription(`Hasil: **${hasil}** dari 1–${max}`)
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── QUOTE ────────────────────────────────────────────────────────────────
  if (cmd === "quote") {
    const quotes = [
      "Jangan pernah menyerah, karena kerja keras tidak pernah mengkhianati hasil.",
      "Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan.",
      "Teruslah belajar dan berkembang, karena dunia tidak berhenti berputar.",
      "Setiap langkah kecil yang konsisten akan membawamu ke tujuan besar.",
      "Kegagalan bukan akhir, melainkan awal dari pelajaran baru."
    ];
    const pilihan = quotes[Math.floor(Math.random() * quotes.length)];
    const embed = new EmbedBuilder()
      .setColor(Colors.Gold)
      .setTitle("💬 Kutipan Motivasi")
      .setDescription(`*"${pilihan}"*`)
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── 8BALL ────────────────────────────────────────────────────────────────
  if (cmd === "8ball") {
    const pertanyaan = interaction.options.getString("pertanyaan");
    const jawaban = [
      "Ya, tentu saja.",
      "Tidak diragukan lagi.",
      "Sepertinya ya.",
      "Kemungkinan besar tidak.",
      "Tidak.",
      "Mungkin, coba lagi nanti.",
      "Tanda-tandanya menunjukkan ya.",
      "Pandangan tidak terlalu baik."
    ];
    const pilihan = jawaban[Math.floor(Math.random() * jawaban.length)];
    const embed = new EmbedBuilder()
      .setColor(Colors.DarkPurple)
      .setTitle("🎱 Bola Ajaib")
      .addFields(
        { name: "Pertanyaan", value: pertanyaan },
        { name: "Jawaban", value: pilihan }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── USERINFO ─────────────────────────────────────────────────────────────
  if (cmd === "userinfo") {
    const user = interaction.options.getUser("target") || interaction.user;
    const member = interaction.guild.members.cache.get(user.id);
    const embed = new EmbedBuilder()
      .setColor(Colors.Blue)
      .setTitle("👤 Informasi Pengguna")
      .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "Username", value: user.tag, inline: true },
        { name: "ID", value: user.id, inline: true },
        { name: "Bergabung Discord", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
        { name: "Bergabung Server", value: member ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>` : "Tidak diketahui", inline: true }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── SERVERINFO ───────────────────────────────────────────────────────────
  if (cmd === "serverinfo") {
    const guild = interaction.guild;
    const embed = new EmbedBuilder()
      .setColor(Colors.Green)
      .setTitle("🏠 Informasi Server")
      .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "Nama Server", value: guild.name, inline: true },
        { name: "ID Server", value: guild.id, inline: true },
        { name: "Pemilik", value: `<@${guild.ownerId}>`, inline: true },
        { name: "Total Member", value: `${guild.memberCount}`, inline: true },
        { name: "Dibuat Pada", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        { name: "Boost Level", value: `Level ${guild.premiumTier}`, inline: true }
      )
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }

  // ─── VOICE ────────────────────────────────────────────────────────────────
  if (cmd === "voice") {
    const sub = interaction.options.getSubcommand();

    if (sub === "set") {
      const channel = interaction.options.getChannel("channel");

      if (!channel || channel.type !== ChannelType.GuildVoice) {
        const embed = new EmbedBuilder()
          .setColor(Colors.Red)
          .setDescription("❌ Pilih voice channel yang valid.");
        return interaction.reply({ embeds: [embed], ephemeral: true });
      }

      const connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: channel.guild.id,
        adapterCreator: channel.guild.voiceAdapterCreator
      });

      connection.on("error", (err) => {
        console.warn("[VOICE] Koneksi error:", err.message);
        connection.destroy();
        voiceStart = null;
      });

      voiceStart = Date.now();

      const embed = new EmbedBuilder()
        .setColor(Colors.Green)
        .setTitle("🎙️ Bergabung ke Voice Channel")
        .setDescription(`Bot berhasil masuk ke **${channel.name}**.`)
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "stop") {
      const conn = getVoiceConnection(interaction.guild.id);
      if (conn) {
        conn.destroy();
        voiceStart = null;
        const embed = new EmbedBuilder()
          .setColor(Colors.Red)
          .setDescription("🔇 Bot telah keluar dari voice channel.");
        return interaction.reply({ embeds: [embed] });
      }
      const embed = new EmbedBuilder()
        .setColor(Colors.Orange)
        .setDescription("⚠️ Bot saat ini tidak berada di voice channel manapun.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const conn = getVoiceConnection(interaction.guild.id);
      const embed = new EmbedBuilder()
        .setColor(conn ? Colors.Green : Colors.Grey)
        .setDescription(conn ? "✅ Bot sedang aktif di voice channel." : "🔇 Bot tidak berada di voice channel.");
      return interaction.reply({ embeds: [embed] });
    }
  }

  // ─── RECORD ───────────────────────────────────────────────────────────────
  if (cmd === "record") {
    if (!voiceStart) {
      const embed = new EmbedBuilder()
        .setColor(Colors.Red)
        .setDescription("❌ Bot belum bergabung ke voice channel. Gunakan `/voice set` terlebih dahulu.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const buildEmbed = (waktu) => new EmbedBuilder()
      .setColor(Colors.Blurple)
      .setTitle("⏱️ Durasi Voice Channel")
      .setDescription(`**${waktu}**`)
      .setFooter({ text: "Diperbarui setiap detik" })
      .setTimestamp();

    const totalDetik = Math.floor((Date.now() - voiceStart) / 1000);
    await interaction.reply({ embeds: [buildEmbed(formatTime(totalDetik))] });

    let count = 0;
    const interval = setInterval(async () => {
      const detik = Math.floor((Date.now() - voiceStart) / 1000);
      try {
        await interaction.editReply({ embeds: [buildEmbed(formatTime(detik))] });
        count++;
        if (count >= 3600) clearInterval(interval);
      } catch {
        clearInterval(interval);
      }
    }, 1000);
  }
});

function formatTime(seconds) {
  const jam = Math.floor(seconds / 3600);
  const menit = Math.floor((seconds % 3600) / 60);
  const detik = seconds % 60;
  return `${String(jam).padStart(2, "0")}:${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;
}

function formatUptime(ms) {
  const total = Math.floor(ms / 1000);
  const jam = Math.floor(total / 3600);
  const menit = Math.floor((total % 3600) / 60);
  const detik = total % 60;
  return `${jam}j ${menit}m ${detik}d`;
}

client.login(process.env.TOKEN)
  .then(() => console.log("[BOT] Login berhasil"))
  .catch((err) => console.error("[BOT] Login gagal:", err));
