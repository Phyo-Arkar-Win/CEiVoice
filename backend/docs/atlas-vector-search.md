# Atlas Vector Search: precomputed related tickets

This implementation uses the following pipeline:

`ticket.issue -> Ollama nomic-embed-text -> embedding stored in tickets.embedding -> Atlas Vector Search -> tickets.relatedTickets`

Only tickets whose `status` is `Draft` participate. Each draft stores at most three related draft tickets and their Atlas similarity scores. The work runs after the create or draft-update response so the normal ticket flow is not blocked.

## 1. Configure Atlas and the application

1. Create an Atlas cluster (MongoDB Community/local MongoDB does not provide Atlas Vector Search) and put its connection string in `backend/.env` as `MONGO_URI`.
2. Copy `backend/.env.example` to `backend/.env` and fill in the rest of your existing application settings.
3. Start Ollama and download the embedding model:

   ```powershell
   ollama pull nomic-embed-text
   ```

4. `nomic-embed-text` produces 768-dimensional vectors, so keep the Atlas index's `numDimensions` set to `768`.

## 2. Create the Atlas Vector Search index

In Atlas, open the database used by `MONGO_URI`, choose the `tickets` collection, then open **Search and Vector Search**. Create a **Vector Search** index named `ticket_vector_index` with this JSON definition:

```json
{
  "fields": [
    {
      "type": "vector",
      "path": "embedding",
      "numDimensions": 768,
      "similarity": "cosine"
    },
    {
      "type": "filter",
      "path": "status"
    }
  ]
}
```

Wait until the index status is **Ready/Queryable** before creating tickets. The `status` filter is required because the service prefilters Vector Search to `Draft` tickets.

## 3. Ongoing behavior and checks

- Creating or editing a draft generates an embedding and refreshes its precomputed related tickets in the background.
- Submitting or merging a draft removes its related-ticket links, because it no longer matches the `Draft` filter.
- `relatedTickets` contains `{ ticketId, similarityScore }`; ticket details populate the related ticket title, category, summary, and status for admin/assignee views.
- If Atlas reports an unknown index, confirm `ATLAS_VECTOR_INDEX` matches the Atlas index name and that the connection string selects the same database.
- If you later change to a different embedding model, update the Atlas index dimensions to that model's output size and regenerate every existing embedding.

References: [Ollama embedding API](https://docs.ollama.com/api/embed), [nomic-embed-text model metadata](https://ollama.com/library/nomic-embed-text%3Av1.5/blobs/970aa74c0a90), and [MongoDB Vector Search index configuration](https://www.mongodb.com/docs/atlas/atlas-vector-search/vector-search-type/).
