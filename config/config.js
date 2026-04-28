import dotenv from 'dotenv';
dotenv.config();

export const config = {
  prefix: process.env.PREFIX || '/',
  ownerNumber: process.env.OWNER_NUMBER,
  botName: process.env.BOT_NAME || 'MiBot',
};