import fp from 'fastify-plugin';
import type { FastifyError } from 'fastify';
import { ZodError } from 'zod';

export default fp(async (app) => {
  app.setErrorHandler((err: FastifyError, _req, reply) => {
    if (err instanceof ZodError) {
      reply.status(400).send({
        error: { code: 'validation_error', message: err.message },
      });
      return;
    }
    const status = err.statusCode ?? 500;
    app.log.error({ err }, 'request error');
    reply.status(status).send({
      error: {
        code: err.code ?? 'internal_error',
        message: status >= 500 ? 'Internal Server Error' : err.message,
      },
    });
  });
});
