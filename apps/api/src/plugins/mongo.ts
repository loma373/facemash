import fp from 'fastify-plugin';
import { connectMongo, disconnectMongo } from '../db/connect.js';

export default fp(async (app) => {
  await connectMongo();
  app.log.info('mongo connected');
  app.addHook('onClose', async () => {
    await disconnectMongo();
  });
});
