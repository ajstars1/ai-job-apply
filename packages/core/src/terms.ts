/**
 * Keyword matching without an LLM. Postings, resumes and profiles are reduced to n-gram
 * counts once (linear in their length); every term lookup after that is a hash-map hit.
 * Ranking uses BM25, the scoring function behind most search engines, so relevance costs
 * microseconds and zero agent tokens.
 */

/** Skills and tools employers list in postings. Variants after `|` count as the same term. */
export const LEXICON: readonly string[] = [
  // languages
  'Python', 'TypeScript|ts', 'JavaScript|js|ecmascript', 'Java', 'Kotlin', 'Swift', 'Golang', 'Rust', 'C++|cpp', 'C#|csharp', '.NET|dotnet',
  'Ruby', 'PHP', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Dart', 'Lua', 'Julia', 'MATLAB', 'Perl', 'Bash|shell scripting', 'SQL', 'GraphQL',
  'HTML', 'CSS', 'Sass', 'Solidity', 'WebAssembly|wasm', 'Zig',
  // web and app frameworks
  'React|reactjs|react.js', 'Next.js|nextjs', 'Vue|vuejs|vue.js', 'Nuxt', 'Angular', 'Svelte|sveltekit', 'Remix', 'Astro', 'Tailwind|tailwindcss',
  'Redux', 'React Native', 'Flutter', 'Expo', 'Electron', 'Node.js|nodejs', 'Deno', 'Bun', 'Express|express.js', 'NestJS', 'Fastify', 'Hono',
  'Django', 'Flask', 'FastAPI', 'Rails|ruby on rails', 'Laravel', 'Spring|spring boot', 'ASP.NET', 'Phoenix', 'tRPC', 'Prisma', 'Drizzle',
  'SwiftUI', 'Jetpack Compose', 'Three.js|threejs', 'WebGL', 'WebGPU', 'WebRTC', 'WebSockets|websocket', 'Server-sent events|sse',
  // data and storage
  'PostgreSQL|postgres', 'MySQL', 'SQLite', 'MongoDB', 'Redis', 'Cassandra', 'DynamoDB', 'Elasticsearch', 'OpenSearch', 'ClickHouse',
  'Snowflake', 'BigQuery', 'Redshift', 'Databricks', 'Supabase', 'Firebase', 'Kafka', 'RabbitMQ', 'NATS', 'Spark|apache spark', 'Airflow',
  'dbt', 'Flink', 'Pandas', 'NumPy', 'Polars', 'DuckDB', 'ETL', 'Data pipelines|data pipeline', 'Data warehouse',
  // AI and ML
  'LLM|llms|large language model|large language models', 'Generative AI|genai|gen ai', 'RAG|retrieval augmented generation|retrieval-augmented generation',
  'AI agents|ai agent|agentic|agents', 'Multi-agent|multi agent', 'Prompt engineering', 'Fine-tuning|fine tuning|finetuning', 'RLHF', 'Evals|evaluation harness|llm evaluation',
  'Embeddings|embedding', 'Vector database|vector db|vector store|vector search', 'pgvector', 'Pinecone', 'Weaviate', 'Qdrant', 'Chroma|chromadb', 'Milvus', 'FAISS',
  'LangChain', 'LangGraph', 'LlamaIndex', 'DSPy', 'OpenAI', 'Anthropic', 'Claude', 'Gemini', 'GPT', 'Llama', 'Mistral', 'Hugging Face|huggingface',
  'Transformers', 'PyTorch', 'TensorFlow', 'JAX', 'Keras', 'scikit-learn|sklearn', 'XGBoost', 'Machine learning|ml', 'Deep learning', 'NLP|natural language processing',
  'Computer vision', 'Speech recognition|asr', 'Text-to-speech|tts', 'Voice AI|voice agents', 'Recommendation systems|recommender systems', 'MLOps', 'LLMOps',
  'Model serving', 'vLLM', 'Ollama', 'ONNX', 'CUDA', 'Tool calling|function calling', 'MCP|model context protocol', 'Structured outputs',
  'Guardrails', 'Observability', 'OpenTelemetry', 'Langfuse', 'Weights & Biases|wandb', 'MLflow',
  // cloud and infrastructure
  'AWS|amazon web services', 'GCP|google cloud', 'Azure', 'Cloudflare', 'Vercel', 'Kubernetes|k8s', 'Docker', 'Terraform', 'Pulumi', 'Helm',
  'Serverless', 'Lambda|aws lambda', 'CI/CD|ci cd|continuous integration', 'GitHub Actions', 'Jenkins', 'Linux', 'Nginx', 'gRPC', 'REST|rest api|restful',
  'Microservices|microservice', 'Distributed systems', 'System design', 'Event-driven|event driven', 'Message queues|message queue',
  'Prometheus', 'Grafana', 'Datadog', 'Sentry', 'SRE|site reliability', 'DevOps', 'Infrastructure as code|iac', 'OAuth', 'SSO',
  'Authentication', 'Payments', 'Stripe',
  // practice
  // Generic words ("testing", "mobile", "analytics", "security") are left out on purpose: postings
  // use them in passing, and counting them would report gaps nobody is hiring for.
  'Full stack|full-stack|fullstack', 'Frontend|front-end|front end', 'Backend|back-end|back end', 'iOS', 'Android', 'Automated testing',
  'Unit testing|unit tests', 'End-to-end testing|e2e', 'TDD', 'Playwright', 'Cypress', 'Jest', 'Vitest', 'Accessibility|a11y', 'Open source',
  'A/B testing|ab testing', 'Figma', 'Browser automation', 'Web scraping', 'Chrome extension|chrome extensions', 'AR|augmented reality', 'VR|virtual reality',
  'WebXR', '0 to 1|zero to one|0→1',
];

/** Lowercase tokens; keeps tech spellings whole: c++, c#, node.js, next.js. */
const TOKEN = /[a-z0-9][a-z0-9+#]*(?:\.[a-z0-9]+)*[+#]*/g;

/** "agents" and "agent" are one term. Applied identically to every text, so it never mismatches. */
const stem = (token: string): string => (token.length > 3 && /^[a-z]+s$/.test(token) && !token.endsWith('ss') ? token.slice(0, -1) : token);

export const tokenize = (text: string): string[] => {
  const lower = text.toLowerCase().replace(/(^|[^a-z0-9])\.net\b/g, '$1dotnet').replace(/0→1/g, '0 to 1');
  return (lower.match(TOKEN) ?? []).map(stem);
};

/** One term written the way texts are indexed: "Node.js" → "node.js", "CI/CD" → "ci cd". */
export const termKey = (term: string): string => tokenize(term).join(' ');

const MAX_GRAM = 4;

/** Counts of every 1- to 4-word sequence in a text. Built once per text. */
export interface TextIndex {
  readonly counts: ReadonlyMap<string, number>;
  /** Number of tokens: BM25's document length. */
  readonly length: number;
}

export const indexText = (text: string): TextIndex => {
  const tokens = tokenize(text);
  const counts = new Map<string, number>();
  for (let i = 0; i < tokens.length; i += 1) {
    let gram = '';
    for (let n = 0; n < MAX_GRAM && i + n < tokens.length; n += 1) {
      gram = n === 0 ? tokens[i]! : `${gram} ${tokens[i + n]!}`;
      counts.set(gram, (counts.get(gram) ?? 0) + 1);
    }
  }
  return { counts, length: tokens.length };
};

/** A term with its spelling variants, already in index form. */
export interface Term {
  readonly label: string;
  readonly keys: readonly string[];
}

export const parseTerm = (entry: string): Term => {
  const [label = '', ...variants] = entry.split('|');
  const keys = [...new Set([label, ...variants].map(termKey).filter(Boolean))];
  return { label, keys };
};

/** The lexicon plus any extra terms (e.g. a profile's own skills), deduplicated by key. */
export const vocabulary = (extra: readonly string[] = []): Term[] => {
  const seen = new Set<string>();
  const terms: Term[] = [];
  for (const entry of [...LEXICON, ...extra]) {
    const term = parseTerm(entry);
    if (term.keys.length === 0 || term.keys.some((k) => seen.has(k))) continue;
    for (const k of term.keys) seen.add(k);
    terms.push(term);
  }
  return terms;
};

export const termCount = (index: TextIndex, term: Term): number => term.keys.reduce((sum, k) => sum + (index.counts.get(k) ?? 0), 0);

/** Terms that occur in a text, most frequent first. */
export const termsIn = (index: TextIndex, vocab: readonly Term[]): { term: Term; count: number }[] =>
  vocab
    .map((term) => ({ term, count: termCount(index, term) }))
    .filter((t) => t.count > 0)
    .sort((a, b) => b.count - a.count);

export interface WeightedTerm {
  readonly term: Term;
  readonly weight: number;
}

/**
 * BM25 relevance of each document to a weighted query. k1 limits how much repeating a term
 * helps; b normalises for length so long postings don't win by being long.
 */
export const bm25 = (docs: readonly TextIndex[], query: readonly WeightedTerm[], k1 = 1.2, b = 0.75): number[] => {
  const n = docs.length;
  if (n === 0) return [];
  const avg = docs.reduce((sum, d) => sum + d.length, 0) / n || 1;
  const scores = new Array<number>(n).fill(0);
  for (const { term, weight } of query) {
    const tfs = docs.map((d) => termCount(d, term));
    const df = tfs.filter((tf) => tf > 0).length;
    if (df === 0) continue;
    const idf = Math.log(1 + (n - df + 0.5) / (df + 0.5));
    for (let i = 0; i < n; i += 1) {
      const tf = tfs[i]!;
      if (tf === 0) continue;
      const len = docs[i]!.length;
      scores[i]! += weight * idf * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + (b * len) / avg)));
    }
  }
  return scores;
};
