import { commands } from '../commands/index.js';
import { config } from '../config/config.js';

export const handleMessages = (sock) => {
  sock.ev.on('messages.upsert', async ({ messages }) => {
    const m = messages[0];
    if (!m.message) return;

    const messageText = 
      m.message.conversation || 
      m.message.extendedTextMessage?.text || 
      '';

    if (!messageText.startsWith(config.prefix)) return;

    const [cmd, ...args] = messageText.slice(config.prefix.length).trim().split(/ +/);
    const command = cmd.toLowerCase();

    // Ejecutar comando si existe
    if (commands[command]) {
      try {
        await commands[command](sock, m, args);
      } catch (error) {
        console.error(`Error en comando ${command}:`, error);
        await sock.sendMessage(m.key.remoteJid, { text: '❌ Ocurrió un error al ejecutar el comando.' });
      }
    }
  });
};