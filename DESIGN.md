# DESIGN.md · Minimalismo Editorial (Cântico)

## Mundo Visual Escolhido
- **Direção**: `Minimalismo Editorial` (Architectural rehearsal sheets & Swiss modernist typography)
- **Modo**: `Operate` (leitura rápida em smartphone durante preparação, ensaio e culto).

## Paleta
- **Claro (Alabastro)**:
  - Fundo (`--background`): `#fcfcfa`
  - Superfície sutil (`--secondary` / `--muted`): `#f4f4f2`
  - Tinta principal (`--foreground`): `#18181b`
  - Tinta secundária (`--muted-foreground`): `#71717a`
  - Linhas divisórias (`--border`): `#e4e4e7`
  - Acento primário (`--primary`): `#0d9488` (teal editorial)
- **Escuro (Grafite de Palco)**:
  - Fundo (`--background`): `#111214`
  - Superfície sutil (`--secondary` / `--muted`): `#1a1c20`
  - Tinta principal (`--foreground`): `#f4f4f0`
  - Tinta secundária (`--muted-foreground`): `#a1a1aa`
  - Linhas divisórias (`--border`): `#27272a`
  - Acento primário (`--primary`): `#2dd4bf`

## Tipografia e Ritmo
- **Interface e Títulos**: `Plus Jakarta Sans` (`--font-sans`), títulos principais com `tracking-[-0.03em]`.
- **Tons, Horários e Posições**: `JetBrains Mono` (`--font-mono`) com `tabular-nums`.
- **Hierarquia sem caixas pesadas**: Evitar cartões aninhados e bordas redundantes; estruturar listas e blocos com divisores `1px` (`divide-y`) e respiro generoso.
- **Alvos táteis**: Mínimo `44px` (`min-h-11`) em links, botões e itens de navegação móvel.
