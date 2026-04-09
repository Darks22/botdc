require("dotenv").config();

const http = require("http");
http.createServer((req, res) => res.end("OK")).listen(8080);

const {
  Client,
  GatewayIntentBits,
  ChannelType,
  EmbedBuilder,
  Colors,
  AuditLogEvent
} = require("discord.js");

const {
  joinVoiceChannel,
  getVoiceConnection
} = require("@discordjs/voice");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates
  ]
});

let voiceStart = null;

const welcomeChannels = new Map();

// ─────────────────────────────────────────────────────────────────────────────
// READY
// ─────────────────────────────────────────────────────────────────────────────
client.once("clientReady", () => {
  console.log(`[BOT] Online sebagai ${client.user.tag}`);
  client.user.setActivity("/help | Bot aktif 24/7", { type: 3 });
});

// ─────────────────────────────────────────────────────────────────────────────
// ERROR HANDLING
// ─────────────────────────────────────────────────────────────────────────────
client.on("error", (err) => console.error("[ERROR]", err));
process.on("unhandledRejection", (err) => {
  if (err && err.message && err.message.includes("Cannot perform IP discovery")) {
    console.warn("[VOICE] Koneksi voice gagal (UDP). Membersihkan koneksi...");
    client.guilds.cache.forEach((guild) => {
      const conn = getVoiceConnection(guild.id);
      if (conn) conn.destroy();
    });
    voiceStart = null;
    return;
  }
  console.error("[UNHANDLED]", err);
});

// ─────────────────────────────────────────────────────────────────────────────
// WELCOME — MEMBER JOIN
// ─────────────────────────────────────────────────────────────────────────────
client.on("guildMemberAdd", async (member) => {
  const channelId = welcomeChannels.get(member.guild.id);
  const channel = channelId
    ? member.guild.channels.cache.get(channelId)
    : member.guild.systemChannel;

  if (!channel) return;

  const memberCount = member.guild.memberCount;
  const embed = new EmbedBuilder()
    .setColor(0x57f287)
    .setTitle("👋 Selamat Datang!")
    .setDescription(
      `Halo ${member}, selamat datang di **${member.guild.name}**!\nSemoga betah dan menikmati waktu di sini. 🎉`
    )
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .addFields(
      { name: "👤 Pengguna", value: member.user.tag, inline: true },
      { name: "🆔 ID", value: member.user.id, inline: true },
      { name: "📅 Akun Dibuat", value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
      { name: "🏠 Total Member", value: `Kamu adalah member ke-**${memberCount}**!`, inline: false }
    )
    .setImage(member.guild.bannerURL({ size: 1024 }) || null)
    .setFooter({ text: `${member.guild.name} • Selamat bergabung!`, iconURL: member.guild.iconURL() })
    .setTimestamp();

  channel.send({ content: `${member}`, embeds: [embed] }).catch(() => {});
});

// ─────────────────────────────────────────────────────────────────────────────
// LEAVE — MEMBER REMOVE
// ─────────────────────────────────────────────────────────────────────────────
client.on("guildMemberRemove", async (member) => {
  const channelId = welcomeChannels.get(member.guild.id);
  const channel = channelId
    ? member.guild.channels.cache.get(channelId)
    : member.guild.systemChannel;

  if (!channel) return;

  const roles = member.roles.cache
    .filter((r) => r.name !== "@everyone")
    .map((r) => r.toString())
    .join(", ") || "Tidak ada";

  const embed = new EmbedBuilder()
    .setColor(0xed4245)
    .setTitle("🚪 Member Keluar")
    .setDescription(`**${member.user.tag}** telah meninggalkan server. Sampai jumpa! 👋`)
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
    .addFields(
      { name: "👤 Pengguna", value: member.user.tag, inline: true },
      { name: "🆔 ID", value: member.user.id, inline: true },
      { name: "📅 Bergabung Sejak", value: member.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>` : "Tidak diketahui", inline: true },
      { name: "🏷️ Role Terakhir", value: roles, inline: false }
    )
    .setFooter({ text: `${member.guild.name}`, iconURL: member.guild.iconURL() })
    .setTimestamp();

  channel.send({ embeds: [embed] }).catch(() => {});
});

// ─────────────────────────────────────────────────────────────────────────────
// COMMAND HANDLER
// ─────────────────────────────────────────────────────────────────────────────
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const cmd = interaction.commandName;
  const BOT_COLOR = 0x5865f2;

  // ── PING ──────────────────────────────────────────────────────────────────
  if (cmd === "ping") {
    const sent = await interaction.reply({ content: "⏳ Mengukur latensi...", fetchReply: true });
    const roundtrip = sent.createdTimestamp - interaction.createdTimestamp;
    const ws = Math.round(client.ws.ping);
    const status = (ms) => ms < 100 ? "🟢 Sangat Baik" : ms < 200 ? "🟡 Baik" : "🔴 Tinggi";

    const embed = new EmbedBuilder()
      .setColor(ws < 200 ? Colors.Green : Colors.Red)
      .setTitle("🏓 Pong!")
      .setDescription("Hasil pengukuran latensi bot secara real-time.")
      .addFields(
        { name: "📡 Latensi Pesan", value: `\`${roundtrip}ms\` ${status(roundtrip)}`, inline: true },
        { name: "🌐 Latensi API", value: `\`${ws}ms\` ${status(ws)}`, inline: true }
      )
      .setFooter({ text: `${client.user.tag}`, iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.editReply({ content: null, embeds: [embed] });
  }

  // ── HELP ──────────────────────────────────────────────────────────────────
  if (cmd === "help") {
    const embed = new EmbedBuilder()
      .setColor(BOT_COLOR)
      .setTitle("📋 Daftar Perintah")
      .setDescription(
        `Bot ini memiliki berbagai perintah untuk membantu aktivitas di server.\nGunakan \`/\` diikuti nama perintah untuk memulai.`
      )
      .setThumbnail(client.user.displayAvatarURL())
      .addFields(
        {
          name: "🔧 Utilitas",
          value: [
            "`/ping` › Cek latensi bot & API",
            "`/help` › Tampilkan daftar perintah ini",
            "`/info` › Informasi lengkap tentang bot"
          ].join("\n"),
          inline: false
        },
        {
          name: "🎲 Hiburan",
          value: [
            "`/roll <angka>` › Lempar dadu dengan N sisi",
            "`/quote` › Dapatkan kutipan motivasi acak",
            "`/8ball <pertanyaan>` › Tanya bola ajaib"
          ].join("\n"),
          inline: false
        },
        {
          name: "🔍 Informasi",
          value: [
            "`/userinfo [user]` › Info lengkap pengguna",
            "`/serverinfo` › Info lengkap server"
          ].join("\n"),
          inline: false
        },
        {
          name: "🎙️ Voice",
          value: [
            "`/voice set <channel>` › Masukkan bot ke VC",
            "`/voice stop` › Keluarkan bot dari VC",
            "`/voice status` › Cek status bot di VC",
            "`/record` › Tampilkan durasi bot di VC (real-time)"
          ].join("\n"),
          inline: false
        },
        {
          name: "👋 Sambutan",
          value: [
            "`/setwelcome <channel>` › Atur channel untuk pesan sambutan & perpisahan"
          ].join("\n"),
          inline: false
        }
      )
      .setFooter({ text: `Total ${client.guilds.cache.size} server • Bot aktif 24/7`, iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── INFO ──────────────────────────────────────────────────────────────────
  if (cmd === "info") {
    const embed = new EmbedBuilder()
      .setColor(BOT_COLOR)
      .setTitle("🤖 Informasi Bot")
      .setDescription("Berikut adalah detail lengkap mengenai bot ini.")
      .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
      .addFields(
        { name: "📛 Nama", value: client.user.tag, inline: true },
        { name: "🆔 ID", value: client.user.id, inline: true },
        { name: "📚 Library", value: "discord.js v14", inline: true },
        { name: "⏱️ Uptime", value: formatUptime(client.uptime), inline: true },
        { name: "🏠 Total Server", value: `${client.guilds.cache.size} server`, inline: true },
        { name: "👥 Total Pengguna", value: `${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0).toLocaleString()} pengguna`, inline: true }
      )
      .setFooter({ text: "Bot aktif 24/7 — Selalu siap melayani!", iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── ROLL ──────────────────────────────────────────────────────────────────
  if (cmd === "roll") {
    const max = interaction.options.getInteger("angka") || 6;
    const hasil = Math.floor(Math.random() * max) + 1;
    const persen = ((hasil / max) * 100).toFixed(1);
    const bar = buildProgressBar(hasil, max, 10);

    const embed = new EmbedBuilder()
      .setColor(Colors.Yellow)
      .setTitle("🎲 Lempar Dadu")
      .setDescription(`**${interaction.user.username}** melempar dadu **D${max}**`)
      .addFields(
        { name: "🎯 Hasil", value: `**${hasil}** dari **${max}**`, inline: true },
        { name: "📊 Persentase", value: `${persen}%`, inline: true },
        { name: "📈 Posisi", value: bar, inline: false }
      )
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── QUOTE ─────────────────────────────────────────────────────────────────
  if (cmd === "quote") {
    const quotes = [
      { text: "Jangan pernah menyerah, karena kerja keras tidak pernah mengkhianati hasil.", author: "Pepatah" },
      { text: "Kesuksesan adalah hasil dari persiapan, kerja keras, dan belajar dari kegagalan.", author: "Colin Powell" },
      { text: "Teruslah belajar dan berkembang, karena dunia tidak berhenti berputar.", author: "Pepatah" },
      { text: "Setiap langkah kecil yang konsisten akan membawamu ke tujuan besar.", author: "Pepatah" },
      { text: "Kegagalan bukan akhir, melainkan awal dari pelajaran baru.", author: "Pepatah" },
      { text: "Orang yang berhasil adalah mereka yang bisa bangkit satu kali lebih banyak dari jatuh.", author: "Pepatah Jepang" },
      { text: "Mulailah dari mana kamu berada, gunakan apa yang kamu punya, lakukan apa yang kamu bisa.", author: "Arthur Ashe" }
    ];
    const q = quotes[Math.floor(Math.random() * quotes.length)];

    const embed = new EmbedBuilder()
      .setColor(Colors.Gold)
      .setTitle("💬 Kutipan Motivasi")
      .setDescription(`*"${q.text}"*`)
      .setFooter({ text: `— ${q.author}`, iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── 8BALL ─────────────────────────────────────────────────────────────────
  if (cmd === "8ball") {
    const pertanyaan = interaction.options.getString("pertanyaan");
    const categories = {
      positif: {
        color: Colors.Green,
        icon: "✅",
        answers: ["Ya, tentu saja!", "Tidak diragukan lagi.", "Tanda-tandanya menunjukkan ya.", "Pasti bisa!"]
      },
      netral: {
        color: Colors.Yellow,
        icon: "🤔",
        answers: ["Mungkin iya, mungkin tidak.", "Coba tanya lagi nanti.", "Sulit untuk dipastikan.", "Fokus dulu, baru tanya lagi."]
      },
      negatif: {
        color: Colors.Red,
        icon: "❌",
        answers: ["Sepertinya tidak.", "Kemungkinan besar tidak.", "Pandangan tidak terlalu baik.", "Jangan berharap terlalu banyak."]
      }
    };

    const keys = Object.keys(categories);
    const cat = categories[keys[Math.floor(Math.random() * keys.length)]];
    const jawab = cat.answers[Math.floor(Math.random() * cat.answers.length)];

    const embed = new EmbedBuilder()
      .setColor(cat.color)
      .setTitle(`${cat.icon} Bola Ajaib`)
      .addFields(
        { name: "❓ Pertanyaan", value: `*${pertanyaan}*` },
        { name: "🎱 Jawaban", value: `**${jawab}**` }
      )
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── USERINFO ──────────────────────────────────────────────────────────────
  if (cmd === "userinfo") {
    const user = interaction.options.getUser("target") || interaction.user;
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);
    const roles = member
      ? member.roles.cache.filter((r) => r.name !== "@everyone").sort((a, b) => b.position - a.position).map((r) => r.toString()).slice(0, 5).join(", ") || "Tidak ada"
      : "Tidak ada";
    const isBot = user.bot ? "🤖 Ya" : "👤 Tidak";
    const badges = user.flags ? user.flags.toArray().join(", ") || "Tidak ada" : "Tidak ada";

    const embed = new EmbedBuilder()
      .setColor(member ? member.displayHexColor || BOT_COLOR : BOT_COLOR)
      .setTitle("👤 Informasi Pengguna")
      .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "📛 Username", value: user.tag, inline: true },
        { name: "🆔 ID", value: `\`${user.id}\``, inline: true },
        { name: "🤖 Bot?", value: isBot, inline: true },
        { name: "📅 Akun Dibuat", value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>\n(<t:${Math.floor(user.createdTimestamp / 1000)}:R>)`, inline: true },
        { name: "📥 Bergabung Server", value: member?.joinedTimestamp ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>\n(<t:${Math.floor(member.joinedTimestamp / 1000)}:R>)` : "Tidak diketahui", inline: true },
        { name: "🎭 Nickname", value: member?.nickname || "Tidak ada", inline: true },
        { name: `🏷️ Role (${member?.roles.cache.size ? member.roles.cache.size - 1 : 0})`, value: roles, inline: false }
      )
      .setImage(user.bannerURL({ size: 1024 }) || null)
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── SERVERINFO ────────────────────────────────────────────────────────────
  if (cmd === "serverinfo") {
    const guild = interaction.guild;
    const textChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildText).size;
    const voiceChannels = guild.channels.cache.filter((c) => c.type === ChannelType.GuildVoice).size;
    const categories = guild.channels.cache.filter((c) => c.type === ChannelType.GuildCategory).size;
    const boosts = guild.premiumSubscriptionCount || 0;

    const verificationMap = { 0: "Tidak Ada", 1: "Rendah", 2: "Sedang", 3: "Tinggi", 4: "Sangat Tinggi" };

    const embed = new EmbedBuilder()
      .setColor(BOT_COLOR)
      .setTitle("🏠 Informasi Server")
      .setThumbnail(guild.iconURL({ dynamic: true, size: 256 }))
      .addFields(
        { name: "📛 Nama Server", value: guild.name, inline: true },
        { name: "🆔 ID Server", value: `\`${guild.id}\``, inline: true },
        { name: "👑 Pemilik", value: `<@${guild.ownerId}>`, inline: true },
        { name: "👥 Total Member", value: `${guild.memberCount.toLocaleString()} orang`, inline: true },
        { name: "📅 Dibuat Pada", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
        { name: "🔐 Verifikasi", value: verificationMap[guild.verificationLevel] || "Tidak diketahui", inline: true },
        { name: "📢 Channel", value: `💬 Teks: **${textChannels}**\n🔊 Voice: **${voiceChannels}**\n📁 Kategori: **${categories}**`, inline: true },
        { name: "🚀 Boost", value: `Level **${guild.premiumTier}** (${boosts} boost)`, inline: true },
        { name: "😀 Total Emoji", value: `${guild.emojis.cache.size} emoji`, inline: true }
      )
      .setImage(guild.bannerURL({ size: 1024 }) || null)
      .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── SETWELCOME ────────────────────────────────────────────────────────────
  if (cmd === "setwelcome") {
    if (!interaction.memberPermissions.has("ManageGuild")) {
      const embed = new EmbedBuilder()
        .setColor(Colors.Red)
        .setDescription("❌ Kamu tidak memiliki izin untuk menggunakan perintah ini.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const channel = interaction.options.getChannel("channel");
    welcomeChannels.set(interaction.guild.id, channel.id);

    const embed = new EmbedBuilder()
      .setColor(Colors.Green)
      .setTitle("✅ Channel Sambutan Diatur")
      .setDescription(`Pesan selamat datang & perpisahan akan dikirim ke ${channel}.`)
      .addFields(
        { name: "📢 Channel", value: `${channel}`, inline: true },
        { name: "🆔 ID", value: `\`${channel.id}\``, inline: true }
      )
      .setFooter({ text: `Diatur oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  }

  // ── VOICE ─────────────────────────────────────────────────────────────────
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
        .addFields(
          { name: "📢 Channel", value: channel.name, inline: true },
          { name: "⏰ Waktu Masuk", value: `<t:${Math.floor(voiceStart / 1000)}:T>`, inline: true }
        )
        .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "stop") {
      const conn = getVoiceConnection(interaction.guild.id);
      if (conn) {
        const durasi = voiceStart ? formatTime(Math.floor((Date.now() - voiceStart) / 1000)) : "00:00:00";
        conn.destroy();
        voiceStart = null;

        const embed = new EmbedBuilder()
          .setColor(Colors.Red)
          .setTitle("🔇 Keluar dari Voice Channel")
          .addFields(
            { name: "⏱️ Total Durasi", value: durasi, inline: true }
          )
          .setFooter({ text: `Diminta oleh ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
          .setTimestamp();

        return interaction.reply({ embeds: [embed] });
      }

      const embed = new EmbedBuilder()
        .setColor(Colors.Orange)
        .setDescription("⚠️ Bot tidak sedang berada di voice channel manapun.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const conn = getVoiceConnection(interaction.guild.id);
      const durasi = voiceStart ? formatTime(Math.floor((Date.now() - voiceStart) / 1000)) : null;

      const embed = new EmbedBuilder()
        .setColor(conn ? Colors.Green : Colors.Grey)
        .setTitle("📊 Status Voice Channel")
        .addFields(
          { name: "🔌 Status", value: conn ? "🟢 Aktif" : "🔴 Tidak Aktif", inline: true },
          { name: "⏱️ Durasi", value: durasi || "—", inline: true }
        )
        .setFooter({ text: `${client.user.tag}`, iconURL: client.user.displayAvatarURL() })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  }

  // ── RECORD ────────────────────────────────────────────────────────────────
  if (cmd === "record") {
    if (!voiceStart) {
      const embed = new EmbedBuilder()
        .setColor(Colors.Red)
        .setDescription("❌ Bot belum bergabung ke voice channel. Gunakan `/voice set` terlebih dahulu.");
      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    const buildEmbed = (waktu) => new EmbedBuilder()
      .setColor(BOT_COLOR)
      .setTitle("⏱️ Durasi Voice Channel")
      .setDescription(`\`\`\`${waktu}\`\`\``)
      .addFields(
        { name: "▶️ Mulai", value: `<t:${Math.floor(voiceStart / 1000)}:T>`, inline: true },
        { name: "🔄 Status", value: "Berjalan...", inline: true }
      )
      .setFooter({ text: "Diperbarui setiap detik • Gunakan /voice stop untuk berhenti" })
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

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────
function formatTime(seconds) {
  const jam = Math.floor(seconds / 3600);
  const menit = Math.floor((seconds % 3600) / 60);
  const detik = seconds % 60;
  return `${String(jam).padStart(2, "0")}:${String(menit).padStart(2, "0")}:${String(detik).padStart(2, "0")}`;
}

function formatUptime(ms) {
  const total = Math.floor(ms / 1000);
  const hari = Math.floor(total / 86400);
  const jam = Math.floor((total % 86400) / 3600);
  const menit = Math.floor((total % 3600) / 60);
  const detik = total % 60;
  return `${hari}h ${jam}j ${menit}m ${detik}d`;
}

function buildProgressBar(value, max, length = 10) {
  const filled = Math.round((value / max) * length);
  const empty = length - filled;
  return `[${"█".repeat(filled)}${"░".repeat(empty)}] ${value}/${max}`;
}

client.login(process.env.TOKEN)
  .then(() => console.log("[BOT] Login berhasil"))
  .catch((err) => console.error("[BOT] Login gagal:", err));
