import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { criarApp, prepararBanco, token } from './helpers';

describe('Guard global, @Public() e relação 1:1 Usuario–Contato', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const api = () => request(app.getHttpServer());

  beforeAll(async () => ({ app, prisma } = await criarApp()));
  beforeEach(async () => { await prepararBanco(prisma); });
  afterAll(() => app.close());

  it('rotas sem @Public() devolvem 401 sem token', async () => {
    await api().get('/api/auth/me').expect(401);
    await api().get('/api/clientes').expect(401);
    await api().get('/api/relatorios/vendas-mensais?ano=2026&mes=1').expect(401);
    await api().get('/api/clientes').set('Authorization', 'Bearer token-falso').expect(401);
  });

  it('rotas @Public() funcionam sem token', async () => {
    await api().get('/api/produtos').expect(200);
    await api().get('/api/produtos/categorias').expect(200);
  });

  it('register cria o usuário com contato (1:1) e login devolve access_token', async () => {
    await api().post('/api/auth/register').send({
      nome: 'Carla', email: 'carla@teste.com', senha: 'segura1',
      telefone: '(53) 98888-7777', endereco: 'Rua A, 10',
    }).expect(201);
    const salvo = await prisma.usuario.findUnique({ where: { email: 'carla@teste.com' }, include: { contato: true } });
    expect(salvo!.contato).toMatchObject({ telefone: '(53) 98888-7777', endereco: 'Rua A, 10' });

    const login = await api().post('/api/auth/login').send({ email: 'carla@teste.com', senha: 'segura1' }).expect(200);
    expect(login.body.access_token).toBeDefined();

    const t = await token(app, 'vendedor@teste.com');
    const r = await api().patch(`/api/clientes/${salvo!.id}`).set('Authorization', `Bearer ${t}`)
      .send({ endereco: 'Rua B, 20' }).expect(200);
    expect(r.body).toMatchObject({ telefone: '(53) 98888-7777', endereco: 'Rua B, 20' });
    expect(await prisma.contato.count({ where: { usuarioId: salvo!.id } })).toBe(1);
  });
});
