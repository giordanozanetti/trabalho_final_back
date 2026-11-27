-- CreateTable
CREATE TABLE "Contato" (
    "id" SERIAL NOT NULL,
    "telefone" TEXT,
    "endereco" TEXT,
    "usuarioId" INTEGER NOT NULL,

    CONSTRAINT "Contato_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Contato_usuarioId_key" ON "Contato"("usuarioId");

-- AddForeignKey
ALTER TABLE "Contato" ADD CONSTRAINT "Contato_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Copia telefone/endereço já cadastrados para a nova tabela (não perde dados)
INSERT INTO "Contato" ("telefone", "endereco", "usuarioId")
SELECT "telefone", "endereco", "id" FROM "Usuario"
WHERE "telefone" IS NOT NULL OR "endereco" IS NOT NULL;

-- AlterTable
ALTER TABLE "Usuario" DROP COLUMN "endereco",
DROP COLUMN "telefone";
