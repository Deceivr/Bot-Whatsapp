import { config } from '../config/config.js';

export default async function menu(sock, m) {
  const text = `╭─ *${config.botName}*
├ Prefijo: \`${config.prefix}\`
│
├ Comandos disponibles:
├ • ${config.prefix}ping
├ • ${config.prefix}menu
├ • ${config.prefix}info
├ • ${config.prefix}test
╰──────────────────`;

  await sock.sendMessage(m.key.remoteJid, { text });
}