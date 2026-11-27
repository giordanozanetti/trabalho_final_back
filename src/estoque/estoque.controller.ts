import { Body, Controller, Param, ParseIntPipe, Patch } from '@nestjs/common';
import { Perfis } from '../auth/perfis.decorator';
import { Perfil } from '../generated/prisma/enums';
import { EstoqueService } from './estoque.service';
import { AjusteEstoqueDto } from './dto/ajuste-estoque.dto';

/** Ajuste manual do estoque de uma variação pelo vendedor/dono. */
@Controller('variacoes')
@Perfis(Perfil.VENDEDOR, Perfil.DONO)
export class EstoqueController {
  constructor(private readonly estoque: EstoqueService) {}

  @Patch(':id/estoque')
  ajustar(@Param('id', ParseIntPipe) id: number, @Body() dto: AjusteEstoqueDto) {
    return this.estoque.ajustar(id, dto.estoque);
  }
}
