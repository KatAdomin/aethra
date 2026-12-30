# Contas com nome e senha

- **Tela de entrada** (`client/src/door.js`): Entrar ou Criar conta, por cima do lobby, logo depois do carregamento. Só aparece se o aparelho não tem uma conta aberta ou se a conta é de antes das senhas. No artefato, sem servidor, ela não existe.
- **Nome para entrar**: 3 a 16 letras, único, sem ligar para acento e maiúscula. O nome de exibição pode mudar depois; o de entrar, não.
- **Senha**: 6 a 72 letras; as mais óbvias são recusadas. O servidor guarda só o resumo (scrypt, com um sal por conta). Nem a senha nem o resumo saem do servidor.
- **Aparelhos**: cada um em que a pessoa entra recebe um segredo próprio, até oito. Trocar a senha encerra os outros; sair encerra só aquele.
- **Contas antigas**: ao abrir o jogo, a pessoa dá nome e senha à conta que já está no aparelho e o progresso continua nela. Se preferir entrar em outra, a antiga fica no servidor, menos quando nunca foi usada.
- **Freio**: depois de 5 erros seguidos com um nome, é preciso esperar 30 s, e cada novo erro dobra a espera, até 15 min. Quem já está dentro não é afetado.
- **Sem recuperação**: não há e-mail, então uma senha esquecida não volta.
- **Mensagens**: `signup`, `login`, `pass` e `logout` (do navegador); `door`, `denied` e `passed` (do servidor). `PROTOCOL` subiu para 17: página antiga aberta recebe o aviso para recarregar.
- **`?server=`** só vale em `localhost` ou para o próprio site, para um link não levar a senha de alguém a outro servidor.
