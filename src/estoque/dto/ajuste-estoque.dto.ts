import { IsInt, Max, Min } from 'class-validator';
import { ESTOQUE_MAXIMO } from '../../produtos/dto/produto.dto';

export class AjusteEstoqueDto {
  @IsInt({ message: 'O estoque deve ser um número inteiro' })
  @Min(0, { message: 'O estoque não pode ser negativo' })
  @Max(ESTOQUE_MAXIMO, { message: `O estoque máximo por variação é ${ESTOQUE_MAXIMO}` })
  estoque!: number;
}
