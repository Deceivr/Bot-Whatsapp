export default async function ping(sock, m) {
  const start = Date.now();
  await sock.sendMessage(m.key.remoteJid, { text: '⏳ Pong...' });
  const latency = Date.now() - start;
  await sock.sendMessage(m.key.remoteJid, { 
    text: `🏓 *Pong!* \nLatencia: ${latency}ms` 
  });
}