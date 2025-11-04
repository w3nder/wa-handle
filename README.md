# WhatsApp Message Normalizer [Em dev]

Biblioteca para normalizar mensagens do WhatsApp em um formato único e fácil de usar.

Funciona com **Baileys** e **Whatsmeow** - converte mensagens complexas do protobuf em objetos simples e padronizados.

## Por que usar?

Se você trabalha com bots ou automação no WhatsApp, sabe que as mensagens vêm em formatos complicados. Esta biblioteca resolve isso:

- ✅ **Formato único** - Não importa se vem do Baileys ou Whatsmeow
- ✅ **Simples** - Objetos JavaScript limpos e fáceis de usar  
- ✅ **TypeScript** - Tipos completos para autocompletar no editor
- ✅ **Tudo incluído** - Suporta texto, imagens, vídeos, áudios, reações, enquetes e mais

## Instalação

```bash
npm install whatsapp-message-normalizer
```

## Como usar

### Exemplo básico

```typescript
import { WhatsAppMessageNormalizer } from 'whatsapp-message-normalizer';

// Recebeu uma mensagem do WhatsApp? Normalize ela:
const mensagemNormalizada = WhatsAppMessageNormalizer.normalize(mensagemDoWhatsApp);

// Agora é só usar:
console.log(mensagemNormalizada.type);    // 'text', 'image', 'video', etc
console.log(mensagemNormalizada.body);    // O texto da mensagem
console.log(mensagemNormalizada.fromMe);  // true ou false
console.log(mensagemNormalizada.isGroup); // true ou false
```

### Mensagem de texto

```typescript
const mensagem = {
  key: {
    remoteJid: '5511999999999@s.whatsapp.net',
    fromMe: false,
    id: 'ABC123'
  },
  message: {
    conversation: 'Olá, tudo bem?'
  },
  messageTimestamp: 1699999999
};

const normalizada = WhatsAppMessageNormalizer.normalize(mensagem);

console.log(normalizada);
// {
//   id: 'ABC123',
//   fromMe: false,
//   timestamp: 1699999999,
//   remoteJid: '5511999999999@s.whatsapp.net',
//   type: 'text',
//   body: 'Olá, tudo bem?',
//   isGroup: false,
//   ...
// }
```

### Mensagem com imagem

```typescript
const imagem = WhatsAppMessageNormalizer.normalize(mensagemComImagem);

if (imagem.type === 'image') {
  console.log('Legenda:', imagem.body);
  console.log('URL:', imagem.media?.url);
  console.log('Tipo:', imagem.media?.mimetype);
  console.log('Tamanho:', imagem.media?.size);
}
```

### Mensagem citada (reply)

```typescript
const resposta = WhatsAppMessageNormalizer.normalize(mensagemResposta);

if (resposta.quoted) {
  console.log('Respondeu para:', resposta.quoted.body);
  console.log('Tipo da mensagem citada:', resposta.quoted.type);
}
```

### Reação

```typescript
const reacao = WhatsAppMessageNormalizer.normalize(mensagemReacao);

if (reacao.type === 'reaction') {
  console.log('Emoji:', reacao.reaction?.text); // '❤️', '👍', etc
}
```

### Funções úteis

```typescript
import { getDisplayBody, isMediaMessage } from 'whatsapp-message-normalizer';

// Pega o texto principal da mensagem (funciona com vários tipos)
const texto = getDisplayBody(mensagem);

// Verifica se é uma mensagem de mídia
if (isMediaMessage(mensagem)) {
  console.log('É uma foto, vídeo, áudio ou documento!');
}
```

## Tipos de mensagem suportados

| Tipo | Descrição |
|------|-----------|
| `text` | Mensagens de texto normais |
| `image` | Fotos e imagens |
| `video` | Vídeos |
| `audio` | Áudios (incluindo áudio de voz) |
| `document` | Documentos e arquivos |
| `sticker` | Figurinhas |
| `location` | Localização |
| `contact` | Contato compartilhado |
| `contacts` | Múltiplos contatos |
| `poll` | Enquete |
| `list` | Resposta de lista |
| `buttons` | Resposta de botão |
| `template` | Resposta de template |
| `reaction` | Reação (emoji) |

## Estrutura da mensagem normalizada

```typescript
{
  // Identificação
  id: string;              // ID da mensagem
  fromMe: boolean;         // Se você enviou
  timestamp: number;       // Quando foi enviada
  remoteJid: string;       // Número/ID do chat
  isGroup: boolean;        // Se é grupo
  participant?: string;    // Quem enviou (em grupos)

  // Conteúdo
  type: string;           // Tipo da mensagem
  body?: string;          // Texto ou legenda
  viewOnce?: boolean;     // Se é "visualização única"

  // Mídia (se tiver)
  media?: {
    url?: string;         // Link do arquivo
    mimetype?: string;    // Tipo do arquivo
    fileName?: string;    // Nome do arquivo
    size?: number;        // Tamanho em bytes
    // ... e mais
  };

  // Citação (se tiver)
  quoted?: {
    body?: string;        // Texto da mensagem citada
    type?: string;        // Tipo da mensagem citada
    // ... e mais
  };

  // Outros campos dependendo do tipo
  reaction?: { ... };     // Para reações
  poll?: { ... };         // Para enquetes
  location?: { ... };     // Para localizações
}
```

## Métodos disponíveis

### `WhatsAppMessageNormalizer.normalize(mensagem)`

Normaliza uma mensagem completa do WhatsApp.

```typescript
const normalizada = WhatsAppMessageNormalizer.normalize(mensagemDoWhatsApp);
```

### `WhatsAppMessageNormalizer.fromPayload(payload, info)`

Se você só tem o conteúdo da mensagem (sem o envelope completo):

```typescript
const normalizada = WhatsAppMessageNormalizer.fromPayload(
  { conversation: 'Oi!' },
  {
    remoteJid: '5511999999999@s.whatsapp.net',
    fromMe: false,
    id: 'ABC123'
  }
);
```

### `getDisplayBody(mensagem)`

Retorna o texto principal para mostrar:

```typescript
const texto = getDisplayBody(mensagem);
// Funciona com texto, legendas, títulos de enquetes, etc
```

### `isMediaMessage(mensagem)`

Verifica se é mídia:

```typescript
if (isMediaMessage(mensagem)) {
  // É foto, vídeo, áudio, documento ou figurinha
}
```

## Exemplos práticos

### Bot que responde fotos com descrição

```typescript
const msg = WhatsAppMessageNormalizer.normalize(mensagem);

if (msg.type === 'image') {
  const legenda = msg.body || 'Sem legenda';
  const tamanho = msg.media?.size || 0;
  
  await responder(
    `Recebi uma foto! 📸\nLegenda: ${legenda}\nTamanho: ${tamanho} bytes`
  );
}
```

### Contador de tipos de mensagem

```typescript
const contador = {};

mensagens.forEach(mensagem => {
  const norm = WhatsAppMessageNormalizer.normalize(mensagem);
  contador[norm.type] = (contador[norm.type] || 0) + 1;
});

console.log(contador);
// { text: 150, image: 45, video: 12, audio: 8, ... }
```

### Extrair todas as mídias de uma conversa

```typescript
const midias = mensagens
  .map(m => WhatsAppMessageNormalizer.normalize(m))
  .filter(m => isMediaMessage(m))
  .map(m => ({
    tipo: m.type,
    url: m.media?.url,
    nome: m.media?.fileName
  }));
```

## Licença

MIT - Use à vontade! 🎉