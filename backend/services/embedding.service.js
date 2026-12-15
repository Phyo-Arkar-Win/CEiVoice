import { Ollama } from 'ollama';
import { OLLAMA_HOST, OLLAMA_EMBEDDING_MODEL } from '../config/ollama.js';

// Keep existing vectors compatible: embeddings are based only on the original issue.
export const ticketToEmbeddingText = (ticket) => ticket.issue?.trim() ?? '';


export const computeEmbedding = async (text) => {
    if (!text?.trim()) {
        throw new Error('Cannot create an embedding from empty ticket text.');
    }

    const ollama = new Ollama({ host: OLLAMA_HOST });

    const response = await ollama.embed({
        model: OLLAMA_EMBEDDING_MODEL,
        input: text,
    });

    return response.embeddings?.[0];
};
