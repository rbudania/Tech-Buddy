const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

/*
========================================
DOCUMENTS
========================================
*/

const documents = [
  "Node.js and Express are used to create REST APIs, backend services, and application routes.",

  "React is a JavaScript library used to build reusable user interface components.",

  "PostgreSQL is a relational database used to store structured data and supports SQL queries.",

  "JavaScript is a programming language used for frontend and backend web development.",

  "Express.js provides middleware, routing, and request handling capabilities for Node.js applications.",

  "React state is used to store dynamic data that can change and trigger component re-renders.",

  "React props allow parent components to pass data to child components.",

  "Node.js uses a non-blocking event-driven architecture, making it suitable for scalable applications.",

  "REST APIs commonly use HTTP methods such as GET, POST, PUT, PATCH, and DELETE.",

  "JWT tokens are commonly used for authentication and authorization in backend applications.",

  "Middleware in Express executes between the incoming request and the final route handler.",

  "MongoDB is a NoSQL database that stores data in flexible JSON-like documents.",

  "Git is a distributed version control system used to track code changes and collaborate with developers.",

  "Docker packages applications and their dependencies into portable containers.",

  "Large Language Models generate text by predicting the next token based on context.",

  "Embeddings convert text into numerical vectors that represent semantic meaning.",

  "Retrieval Augmented Generation combines document retrieval with LLM generation to answer questions using external knowledge.",

  "Vector databases such as Pinecone, Qdrant, and Weaviate are used to store and search embeddings efficiently.",

  "WebSockets enable real-time bidirectional communication between clients and servers.",

  "System prompts define the behavior, tone, and constraints of an AI assistant."
];

/*
========================================
PRECOMPUTED EMBEDDINGS
========================================
*/

const embeddedDocuments = [];

/*
========================================
INITIALIZE EMBEDDINGS
========================================
*/

async function initializeEmbeddings() {
  console.log("\nInitializing embeddings...\n");

  for (const document of documents) {
    const response = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: document
        })
      }
    );

    const data = await response.json();

    embeddedDocuments.push({
      text: document,
      embedding: data.embedding
    });
  }

  console.log("Embeddings initialized successfully.\n");
}

/*
========================================
COSINE SIMILARITY
========================================
*/

function cosineSimilarity(vector1, vector2) {
  let dotProduct = 0;
  let magnitudeA = 0;
  let magnitudeB = 0;

  for (let i = 0; i < vector1.length; i++) {
    dotProduct += vector1[i] * vector2[i];

    magnitudeA += vector1[i] * vector1[i];

    magnitudeB += vector2[i] * vector2[i];
  }

  magnitudeA = Math.sqrt(magnitudeA);
  magnitudeB = Math.sqrt(magnitudeB);

  return dotProduct / (magnitudeA * magnitudeB);
}

/*
========================================
CHAT MEMORY
========================================
*/

let messages = [
  {
    role: "system",
    content: `
You are a Node.js mentor.

Answer Node.js questions deeply.

For greetings, respond naturally.

For non-Node.js topics, politely answer briefly.
`
  }
];

/*
========================================
CHAT ENDPOINT
========================================
*/

app.post("/chat", async (req, res) => {
  try {
    const { message } = req.body;

    messages.push({
      role: "user",
      content: message
    });

    const ollamaResponse = await fetch(
      "http://localhost:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama3.2:3b",
          messages: messages,
          stream: false,
          options: {
            temperature: 1
          }
        })
      }
    );

    const data = await ollamaResponse.json();

    messages.push({
      role: "assistant",
      content: data.message.content
    });

    res.json({
      answer: data.message.content
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
EMBEDDING ENDPOINT
========================================
*/

app.post("/embedding", async (req, res) => {
  try {
    const { text } = req.body;

    const ollamaResponse = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: text
        })
      }
    );

    const data = await ollamaResponse.json();

    res.json({
      embedding: data.embedding
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
SIMILARITY ENDPOINT
========================================
*/

app.post("/similarity", async (req, res) => {
  try {
    const { text1, text2 } = req.body;

    const response1 = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: text1
        })
      }
    );

    const response2 = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: text2
        })
      }
    );

    const embedding1 = await response1.json();
    const embedding2 = await response2.json();

    const similarity = cosineSimilarity(
      embedding1.embedding,
      embedding2.embedding
    );

    res.json({
      similarity
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
EXTRACT ENDPOINT
========================================
*/

app.post("/extract", async (req, res) => {
  try {
    const { text } = req.body;

    const ollamaResponse = await fetch(
      "http://localhost:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama3.2:3b",
          messages: [
            {
              role: "system",
              content: `
Extract information from the user text.

Return ONLY valid JSON.

Format:
{
  "name": "",
  "skills": []
}

Do not return explanations.
Do not return markdown.
Do not return code blocks.
`
            },
            {
              role: "user",
              content: text
            }
          ],
          stream: false,
          options: {
            temperature: 0
          }
        })
      }
    );

    const data = await ollamaResponse.json();

    const extractedData = JSON.parse(
      data.message.content
    );

    res.json(extractedData);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
SEARCH ENDPOINT
========================================
*/

app.post("/search", async (req, res) => {
  try {
    const { question } = req.body;

    // Generate question embedding
    const questionResponse = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: question
        })
      }
    );

    const questionData =
      await questionResponse.json();

    const questionEmbedding =
      questionData.embedding;

    const scoredDocuments = [];

    // Compare against precomputed embeddings
    for (const embeddedDocument of embeddedDocuments) {
      const score = cosineSimilarity(
        questionEmbedding,
        embeddedDocument.embedding
      );

      scoredDocuments.push({
        text: embeddedDocument.text,
        score
      });
    }

    // Sort descending
    scoredDocuments.sort((a, b) => {
      return b.score - a.score;
    });

    // Top 3
    const topDocuments =
      scoredDocuments.slice(0, 3);

    res.json({
      question,
      retrievedDocuments: topDocuments
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
RAG ENDPOINT
========================================
*/

app.post("/rag", async (req, res) => {
  try {
    const { question } = req.body;

    /*
    ============================
    STEP 1: Question Embedding
    ============================
    */

    const questionResponse = await fetch(
      "http://localhost:11434/api/embeddings",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "nomic-embed-text",
          prompt: question
        })
      }
    );

    const questionData =
      await questionResponse.json();

    const questionEmbedding =
      questionData.embedding;

    /*
    ============================
    STEP 2: Semantic Retrieval
    ============================
    */

    const scoredDocuments = [];

    for (const embeddedDocument of embeddedDocuments) {
      const score = cosineSimilarity(
        questionEmbedding,
        embeddedDocument.embedding
      );

      scoredDocuments.push({
        text: embeddedDocument.text,
        score
      });
    }

    /*
    ============================
    STEP 3: Sort By Similarity
    ============================
    */

    scoredDocuments.sort((a, b) => {
      return b.score - a.score;
    });

    /*
    ============================
    STEP 4: Top-K Retrieval
    ============================
    */

    const topDocuments =
      scoredDocuments.slice(0, 3);

    /*
    ============================
    STEP 5: Build Context
    ============================
    */

    const context = topDocuments
      .map((item) => item.text)
      .join("\n\n");

    /*
    ============================
    STEP 6: RAG Prompt
    ============================
    */

    const ragPrompt = `
Context:
${context}

Question:
${question}

Answer using ONLY the provided context.

If the answer is not available in the context,
say "I don't know based on the provided context."
`;

    /*
    ============================
    STEP 7: LLM Generation
    ============================
    */

    const ollamaResponse = await fetch(
      "http://localhost:11434/api/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "llama3.2:3b",
          messages: [
            {
              role: "user",
              content: ragPrompt
            }
          ],
          stream: false,
          options: {
            temperature: 0
          }
        })
      }
    );

    const data = await ollamaResponse.json();

    /*
    ============================
    STEP 8: Final Response
    ============================
    */

    res.json({
      question,
      retrievedDocuments: topDocuments,
      answer: data.message.content
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Something went wrong"
    });
  }
});

/*
========================================
SERVER STARTUP
========================================
*/

async function startServer() {
  await initializeEmbeddings();

  app.listen(3000, () => {
    console.log("Server running on port 3000 bhai");
  });
}

startServer();