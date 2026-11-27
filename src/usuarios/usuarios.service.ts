import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { Perfil } from '../generated/prisma/enums';
import { AtualizarUsuarioDto, CriarUsuarioDto } from './dto/usuario.dto';

/** Campos devolvidos pela API: a senha (hash) nunca sai do servidor (RNF01). */
const PUBLICO = {
  id: true, nome: true, email: true, perfil: true, ativo: true, criadoEm: true,
  contato: { select: { telefone: true, endereco: true } },
} as const;

type UsuarioSelecionado = {
  id: number; nome: string; email: string; perfil: Perfil; ativo: boolean; criadoEm: Date;
  contato: { telefone: string | null; endereco: string | null } | null;
};

/** Achata o contato (relação 1:1) para a resposta: { ..., telefone, endereco }. */
function formatar({ contato, ...u }: UsuarioSelecionado) {
  return { ...u, telefone: contato?.telefone ?? null, endereco: contato?.endereco ?? null };
}

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  async criar(dto: CriarUsuarioDto & { perfil: Perfil }) {
    const email = dto.email.toLowerCase();
    if (await this.prisma.usuario.findUnique({ where: { email } })) {
      throw new ConflictException('E-mail já cadastrado');
    }
    const { senha, telefone, endereco, ...dados } = dto;
    const u = await this.prisma.usuario.create({
      data: {
        ...dados, email, senhaHash: await bcrypt.hash(senha, 10),
        ...(telefone || endereco ? { contato: { create: { telefone, endereco } } } : {}),
      },
      select: PUBLICO,
    });
    return formatar(u);
  }

  async listar(perfis: Perfil[]) {
    const lista = await this.prisma.usuario.findMany({
      where: { perfil: { in: perfis }, ativo: true },
      select: PUBLICO,
      orderBy: { nome: 'asc' },
    });
    return lista.map(formatar);
  }

  async buscar(id: number, perfis: Perfil[]) {
    const u = await this.prisma.usuario.findFirst({
      where: { id, perfil: { in: perfis }, ativo: true },
      select: PUBLICO,
    });
    if (!u) throw new NotFoundException('Usuário não encontrado');
    return formatar(u);
  }

  async atualizar(id: number, perfis: Perfil[], dto: AtualizarUsuarioDto) {
    await this.buscar(id, perfis);
    const { senha, telefone, endereco, ...dados } = dto;
    if (dados.email) {
      dados.email = dados.email.toLowerCase();
      const outro = await this.prisma.usuario.findUnique({ where: { email: dados.email } });
      if (outro && outro.id !== id) throw new ConflictException('E-mail já cadastrado');
    }
    const contato = { telefone, endereco };
    const u = await this.prisma.usuario.update({
      where: { id },
      data: {
        ...dados,
        ...(senha ? { senhaHash: await bcrypt.hash(senha, 10) } : {}),
        // 1:1 — cria o contato se ainda não existir, senão atualiza o existente.
        ...(telefone !== undefined || endereco !== undefined
          ? { contato: { upsert: { create: contato, update: contato } } } : {}),
      },
      select: PUBLICO,
    });
    return formatar(u);
  }

  /** Exclusão lógica: preserva o histórico de pedidos e impede novos logins (CA05.2). */
  async excluir(id: number, perfis: Perfil[]) {
    await this.buscar(id, perfis);
    await this.prisma.usuario.update({ where: { id }, data: { ativo: false } });
  }
}
