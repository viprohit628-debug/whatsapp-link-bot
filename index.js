const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require("@whiskeysockets/baileys");

let warnings = {};

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState("auth");

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("messages.upsert", async (m) => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const text = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        const sender = msg.key.participant || msg.key.remoteJid;
        const chat = msg.key.remoteJid;

        if (chat.endsWith("@g.us")) {
            if (text.includes("http")) {
                await sock.sendMessage(chat, { delete: msg.key });

                if (!warnings[sender]) warnings[sender] = 0;
                warnings[sender]++;

                if (warnings[sender] === 1) {
                    await sock.sendMessage(chat, { text: `⚠️ Warning: Link allowed na!` });
                }
                else if (warnings[sender] === 2) {
                    await sock.sendMessage(chat, { text: `⚠️ Last Warning!` });
                }
                else if (warnings[sender] >= 3) {
                    await sock.groupParticipantsUpdate(chat, [sender], "remove");
                    await sock.sendMessage(chat, { text: `🚫 User removed for sending links` });
                }
            }
        }
    });
}

startBot();
