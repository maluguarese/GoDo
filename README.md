# GoDo: versão final (pós-teste de usabilidade)

Protótipo navegável do GoDo em HTML, CSS e JavaScript puros, sem frameworks.
Esta versão corrige os problemas encontrados no teste de usabilidade (novembro de 2026)
e entrega os três pedidos da equipe: aviso sonoro ao interromper a sessão, ajuste dos botões
e aba de Configurações completa.

## Como abrir

- Abra o `index.html` no navegador. Funciona direto do disco, sem instalação.
- Para testar no celular, publique a pasta em qualquer hospedagem com https (ou use o link do artifact).
  As notificações do sistema só funcionam em https.
- Conta de demonstração: toque em **Entrar com conta de demonstração** na tela de login, ou em
  **Explorar com a conta de demonstração** na tela de boas-vindas.
  (Manual: `joao@godo.app`, senha `godo1234`.)

## O que mudou, problema por problema

| Problema do relatório | Severidade | O que foi feito |
|---|---|---|
| Encerrar com 3 s mostrou "Sessão concluída!" e deu XP integral (P2, P5) | 3 · grave | "Encerrar sessão" sempre termina como **Sessão encerrada**, com XP proporcional ao tempo focado e sem o bônus. A confirmação mostra o XP exato ("Encerrar e receber +X XP") e **congela o cronômetro** enquanto está aberta, então a sessão não pode mais terminar sozinha por trás do modal (causa do erro no P2). |
| Alerta de saída só visual, sem som nem vibração (P3) | 2 · menor | Alerta sonoro ao sair do app, repetido a cada 5 s, com tique nos últimos 5 s; vibração no Android; notificação do sistema opcional; som de "voltou ao foco" e de penalidade. Tudo configurável. |
| Botões que não respondem ao toque (P4) | 2 · menor | Mapeados e resolvidos (ver lista abaixo). |
| Conta de demonstração passou despercebida (P4, P5) | 2 · menor | Cartão em destaque no login com botão que entra direto, e atalho na tela de boas-vindas. |
| Ofensiva dos amigos e métricas do perfil só abertas com dicas (P4) | 2 · menor | Resumo em blocos no topo do perfil (Ofensiva, De foco, No ranking), que levam à seção certa. Faixa "Seus amigos" no feed e setas no ranking indicam que o nome abre o perfil. O perfil do amigo mostra a ofensiva logo no topo. |
| E-mail só validado ao tocar em Entrar (P3) | 1 · cosmético | Validação ao sair do campo e a cada tecla depois disso, com ✓ verde quando está correto. |

### Botões mapeados

| Botão | Antes | Agora |
|---|---|---|
| Continuar com Google / Apple | Só um aviso de "demonstrativo" | Removidos (não há integração real). No lugar, o botão da conta de demonstração. |
| Chama da ofensiva (Feed e Perfil) | Não respondia | Abre o resumo da ofensiva: últimos 7 dias, melhor sequência, o que falta para manter e atalhos. |
| Configurações gerais | Só um aviso | Abre a tela Configurações completa. |
| Dias do calendário | Não respondiam | Mostram o tempo de foco do dia. |
| Barras do gráfico | Não respondiam | Mostram o tempo de foco do dia. |
| Pular para os últimos 10 s | Botão grande na sessão | Botão discreto, marcado como "demonstração", que pode ser desligado em Configurações. |

Também ganharam estados consistentes: carregando (Entrar, Criar conta), passar o mouse (apresentação
no computador), toque, desativado e foco de teclado.

## Tela Configurações

- **Perfil:** editar apelido e foto.
- **Sessão de foco:** duração padrão, atividade padrão e alerta de uso ligado por padrão.
- **Alerta de foco interrompido:** som, volume, vibração, notificação do sistema e botão Testar alerta.
- **Sons do app:** som ao concluir ou encerrar a sessão.
- **Avisos no app:** curtidas, ranking, lembrete de ofensiva, nível e atividade dos amigos.
- **Acessibilidade:** reduzir animações e texto maior.
- **Apresentação e testes:** atalho de 10 s e **Restaurar conta de demonstração**, para todos os testes
  começarem iguais (recomendação 5 do relatório).
- **Ajuda:** Como funciona o GoDo e Sobre (versão, disciplina e equipe).
- **Conta:** sair e excluir a conta (contas criadas neste navegador).

## Regras de XP (inalteradas)

- 5 XP por minuto de foco.
- Sessão concluída até o fim: +15 XP de bônus.
- Encerrada antes do fim: XP do tempo focado, sem bônus.
- Saiu do app com o alerta ligado: 15 s para voltar; se não voltar, perde 50% do XP da sessão.

## Limitações conhecidas

- Com o app em segundo plano, o iPhone pode silenciar o som da página. O alerta toca no momento da
  saída e de novo assim que a pessoa volta. O iPhone também não permite vibrar pelo navegador.
- A notificação do sistema precisa de permissão e de https; no iPhone, só com o app adicionado à tela de início.
- Protótipo sem servidor: contas e dados ficam salvos só no navegador usado.

## Arquivos novos

- `js/alerts.js`: sons (gerados com Web Audio, sem arquivos de áudio), vibração e notificação.
- `js/screens/configuracoes.js`: tela Configurações.
- `js/screens/ofensiva.js`: resumo da ofensiva.
- `sw.js`: service worker mínimo, só para a notificação no Android.

## Como foi testado

Testes automatizados no Chrome (Playwright) em 320, 360, 390 e 430 px: login e validação, conta de
demonstração, feed, perfis, calendário, gráfico, Configurações (todas as chaves), o cenário exato do
P2 (encerrar após 3 s e esperar com a confirmação aberta), encerramento perto do fim, conclusão,
interrupção com som e contagem, volta ao foco, abandono com penalidade, criação e exclusão de conta.
Sem erros de JavaScript e sem rolagem lateral.
