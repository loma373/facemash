import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { FormulaUpdateSchema } from '@facesmash/shared';
import { getActiveFormula, updateFormula } from '../../services/formulaService.js';
import { getEnv } from '../../env.js';

export default async function formulaAdminRoutes(app: FastifyInstance): Promise<void> {
  app.get('/admin/formula', { preHandler: requireAdmin }, async () => {
    return getActiveFormula();
  });

  app.put('/admin/formula', { preHandler: requireAdmin }, async (req) => {
    const body = FormulaUpdateSchema.parse(req.body);
    return updateFormula({
      algorithm: body.algorithm,
      params: body.params,
      notes: body.notes,
      createdBy: 'admin',
    });
  });
}

async function requireAdmin(req: FastifyRequest, reply: FastifyReply): Promise<void> {
  const key = req.headers['x-admin-key'];
  if (key !== getEnv().ADMIN_API_KEY) {
    reply.code(401).send({ error: { code: 'unauthorized', message: 'admin key required' } });
  }
}
