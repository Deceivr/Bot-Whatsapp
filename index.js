import makeWASocket, { 
  useMultiFileAuthState, 
  fetchLatestBaileysVersion, 
  DisconnectReason 
} from '@whiskeysockets/baileys';
import pino from 'pino';
import dotenv from 'dotenv';
import { Boom } from '@hapi/boom';
import qrcode from 'qrcode-terminal';

dotenv.config();

const logger = pino({ level: 'silent' }); // Cambia a 'info' si quieres más logs

let sock;
const RECONNECT_INTERVAL = 20000; // 20 segundos

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('auth');
  const { version } = await fetchLatestBaileysVersion();

  sock = makeWASocket({
    version,
    auth: state,
    logger,
    printQRInTerminal: false,           // Desactivamos QR porque usamos pairing code
    browser: ['Chrome', 'Windows', '10.0'], // Más estable
    markOnlineOnConnect: true,
  });

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('🔗 Escanea este QR si prefieres (aunque usamos pairing code):');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'close') {
      const shouldReconnect = (lastDisconnect?.error instanceof Boom)
        ? lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut
        : true;

      console.log(`❌ Conexión cerrada. Razón: ${lastDisconnect?.error?.output?.payload?.message || 'Desconocida'}`);

      if (shouldReconnect) {
        console.log(`🔄 Reconectando en ${RECONNECT_INTERVAL / 1000} segundos...`);
        setTimeout(startBot, RECONNECT_INTERVAL);
      } else {
        console.log('🚪 Sesión cerrada permanentemente. Borra la carpeta "auth" y vuelve a iniciar.');
      }
    } 
    else if (connection === 'open') {
      console.log('✅ ¡Bot conectado exitosamente a WhatsApp!');
      console.log(`👤 Conectado como: ${sock.user.name} (${sock.user.id})`);
    }
  });

  // === Pairing Code (solo la primera vez) ===
  sock.ev.on('connection.update', async (update) => {
    if (!sock.authState.creds.registered && update.connection === 'connecting') {
      try {
        const phoneNumber = process.env.PHONE_NUMBER;
        if (!phoneNumber) {
          console.error('❌ Define PHONE_NUMBER en tu .env');
          return;
        }

        console.log(`📱 Solicitando código de emparejamiento para: +${phoneNumber}`);
        const code = await sock.requestPairingCode(phoneNumber);
        
        console.log('\n╔════════════════════════════════════╗');
        console.log(`║   TU CÓDIGO DE EMPAREJAMIENTO   ║`);
        console.log('╠════════════════════════════════════╣');
        console.log(`║         ${code}         ║`);
        console.log('╚════════════════════════════════════╝');
        console.log('\n➡️ Abre WhatsApp → Dispositivos vinculados → Vincular un dispositivo → Vincular con código');
        console.log('Pega el código arriba.\n');
      } catch (err) {
        console.error('Error al solicitar pairing code:', err.message);
      }
    }
  });

  // Cargar handlers de mensajes
  import('./handlers/messageHandler.js').then(({ handleMessages }) => {
    handleMessages(sock);
  });
}

// Iniciar el bot
startBot().catch(console.error);