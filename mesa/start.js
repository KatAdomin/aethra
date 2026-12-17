// Ponto de entrada na Square Cloud. Sites lá precisam ouvir na porta 80;
// se a plataforma informar outra porta pela variável PORT, ela é respeitada.
process.env.PORT ||= '80';
await import('./server.js');
