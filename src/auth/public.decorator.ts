import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** Libera a rota do AuthGuard global (login, cadastro, catálogo, cotação do carrinho). */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
