import { Controller, Get, Query } from '@nestjs/common';
import { Perfis } from '../auth/perfis.decorator';
import { Perfil } from '../generated/prisma/enums';
import { RelatoriosService } from './relatorios.service';
import { PeriodoDto } from './dto/periodo.dto';

@Controller('relatorios')
@Perfis(Perfil.DONO)
export class RelatoriosController {
  constructor(private readonly relatorios: RelatoriosService) {}

  @Get('vendas-mensais')
  vendasMensais(@Query() p: PeriodoDto) {
    return this.relatorios.vendasMensais(p.ano, p.mes);
  }
}
