require("dotenv").config();

const http = require("http");
http.createServer((req, res) => res.end("OK")).listen(8080);

const { 
  Client, 
  GatewayIntentBits,
  ChannelType
} = require("discord.js");

const {
  joinVoiceChannel,
  getVoiceConnection
} = require("@discordjs/voice");

// ✅ CLIENT
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

let voiceStart = null;

// ✅ READY
client.once("clientReady", () => {
  console.log(`✅ Bot aktif sebagai ${client.user.tag}`);
});

// ✅ ERROR DEBUG
client.on("error", console.error);
process.on("unhandledRejection", console.error);

// ✅ COMMAND HANDLER
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  const cmd = interaction.commandName;

  // 🔧 UTIL
  if (cmd === "ping") {
    return interaction.reply("udah aktif blox, main roblox aja lu sono");
  }

  if (cmd === "help") {
    return interaction.reply(`
📋 **Daftar Perintah Bot**

🔧 Utilitas
/ping
/help
/info

🎲 Hiburan
/roll
/quote
/8ball

🔍 Info
/userinfo
/serverinfo

🔒 Voice
/voice set
/voice stop
/voice status
/record
    `);
  }

  if (cmd === "info") {
    return interaction.reply("🤖 Bot Discord dibuat oleh orang terganteng di server ini");
  }

  // 🎲 HIBURAN
  if (cmd === "roll") {
    const max = interaction.options.getInteger("angka") || 6;
    const hasil = Math.floor(Math.random() * max) + 1;
    return interaction.reply(`🎲 Hasil: ${hasil}`);
  }

  if (cmd === "quote") {
    const quotes = [
      "Jangan menyerah!",
      "Kesuksesan butuh proses.",
      "Terus belajar dan berkembang."
    ];
    return interaction.reply(`💬 ${quotes[Math.floor(Math.random()*quotes.length)]}`);
  }

  if (cmd === "8ball") {
    const jawab = ["Ya", "Tidak", "Mungkin", "Coba lagi nanti"];
    return interaction.reply(`🎱 ${jawab[Math.floor(Math.random()*jawab.length)]}`);
  }

  // 🔍 INFO
  if (cmd === "userinfo") {
    const user = interaction.options.getUser("target") || interaction.user;
    return interaction.reply(`👤 Username: ${user.username}`);
  }

  if (cmd === "serverinfo") {
    return interaction.reply(`🏠 Server: ${interaction.guild.name}`);
  }

  // 🔒 VOICE
  if (cmd === "voice") {
    const sub = interaction.options.getSubcommand();

    // ✅ JOIN VC (PILIH CHANNEL)
    if (sub === "set") {
      const channel = interaction.options.getChannel("channel");

      if (!channel || channel.type !== ChannelType.GuildVoice) {
        return interaction.reply("❌ Pilih voice channel yang valid!");
      }

      joinVoiceChannel({
        channelId: channel.id,
        guildId: channel.guild.id,
        adapterCreator: channel.guild.voiceAdapterCreator
      });

      voiceStart = Date.now();

      return interaction.reply(`🔒 Bot gacor nih masuk ke  ${channel.name}`);
    }

    // ❌ STOP
    if (sub === "stop") {
      const conn = getVoiceConnection(interaction.guild.id);
      if (conn) {
        conn.destroy();
        return interaction.reply("❌ Voice dihentikan");
      }
      return interaction.reply("❌ Bot tidak di VC");
    }

    // 📊 STATUS
    if (sub === "status") {
      const conn = getVoiceConnection(interaction.guild.id);
      return interaction.reply(conn ? "✅ VC aktif" : "❌ lagi turu gue");
    }
  }

  // ⏱️ RECORD (REALTIME HH:MM:SS)
  if (cmd === "record") {
    if (!voiceStart) {
      return interaction.reply("❌ join kan dulu blog, baru record");
    }

    function formatTime(seconds) {
      const jam = Math.floor(seconds / 3600);
      const menit = Math.floor((seconds % 3600) / 60);
      const detik = seconds % 60;

      return `${jam.toString().padStart(2, "0")}:${menit
        .toString()
        .padStart(2, "0")}:${detik.toString().padStart(2, "0")}`;
    }

    await interaction.reply("⏱️ bisa sabar gak lu bgst...");

    let count = 0;

    const interval = setInterval(async () => {
      const totalDetik = Math.floor((Date.now() - voiceStart) / 1000);
      const waktu = formatTime(totalDetik);

      try {
        await interaction.editReply(`⏱️ Durasi: **${waktu}**`);
        count++;

        if (count >= 3600) clearInterval(interval);
      } catch (err) {
        clearInterval(interval);
      }
    }, 1000);
  }
});

// ✅ LOGIN
client.login(process.env.TOKEN)
  .then(() => console.log("LOGIN BERHASIL ✅"))
  .catch(err => console.error("LOGIN ERROR ❌", err));