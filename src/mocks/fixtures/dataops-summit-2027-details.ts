export interface SessionSpeakerFixture {
  name: string
  role: string
  company: string
  isModerator?: boolean
}

export interface SessionDetailFixture {
  abstract: string
  speakers: SessionSpeakerFixture[]
  tags: string[]
}

export const DATAOPS_2027_SESSION_DETAILS: Record<string, SessionDetailFixture> = {
  'DO27-001': {
    abstract:
      'Data contracts fail when they live in slide decks instead of pull requests. In this hands-on workshop, you will author versioned schema contracts, wire breaking-change checks into CI, and define ownership boundaries between application producers and analytics consumers.',
    speakers: [
      { name: 'Hannah Lindholm', role: 'Staff Data Engineer', company: 'Tern Analytics' },
      { name: 'Devon Brooks', role: 'Platform Architect', company: 'Tern Analytics' },
    ],
    tags: ['data-contracts', 'ci-cd', 'schemas', 'intermediate'],
  },
  'DO27-002': {
    abstract:
      'Centralizing metric definitions sounds clean until five teams need five subtly different revenue rules. We walk through how Quantive rolled out a semantic layer across BI tools without blocking ad-hoc exploration or duplicating SQL.',
    speakers: [
      { name: 'Marcus Delgado', role: 'Principal Analytics Engineer', company: 'Quantive' },
    ],
    tags: ['semantic-layer', 'metrics', 'bi', 'intermediate'],
  },
  'DO27-003': {
    abstract:
      'After eighteen months deploying LLM features over internal tables and documents, our team learned which patterns survive production traffic and which quietly fail. Leave with concrete architecture trade-offs for grounding, latency budgets, and evaluation harnesses.',
    speakers: [
      { name: 'Sonia Alverez', role: 'Director of Applied ML', company: 'Quantive' },
      { name: 'Kei Takahashi', role: 'Senior ML Engineer', company: 'Quantive' },
    ],
    tags: ['llm', 'enterprise-ai', 'production', 'intermediate'],
  },
  'DO27-004': {
    abstract:
      'Privacy controls break down when bolted on after ingestion. This talk demonstrates practical privacy engineering patterns—tokenization at the edge, purpose-bound access views, and automated deletion workflows—that integrate cleanly into modern lakehouses.',
    speakers: [
      { name: 'claire-o', role: 'Principal Privacy Engineer', company: 'Northbeam' },
    ].map((s) => ({ ...s, name: 'Claire Okafor' })),
    tags: ['privacy', 'security', 'tokenization', 'intermediate'],
  },
  'DO27-005': {
    abstract:
      'New Chief Data Officers face competing demands from finance, engineering, and regulators on day one. Drawing on lessons from Mosaic Bank, this session maps a pragmatic 100-day playbook for earning executive trust while shipping visible wins.',
    speakers: [
      { name: 'Raymond Cho', role: 'Chief Data Officer', company: 'Mosaic Bank' },
    ],
    tags: ['cdo', 'leadership', 'strategy', 'intermediate'],
  },
  'DO27-006': {
    abstract:
      'Cloud warehouse bills rarely spike from one query—they creep upward through unowned jobs, stale tables, and default warehouse sizing. Learn a practical FinOps rhythm for tagging compute, setting anomaly budgets, and partnering with engineering leads.',
    speakers: [
      { name: 'Tessa Kowalski', role: 'VP of Infrastructure', company: 'Orchid Systems' },
    ],
    tags: ['finops', 'cost-control', 'cloud', 'intermediate'],
  },
  'DO27-007': {
    abstract:
      'Data pipelines deserve the same unit, integration, and regression discipline that backend services get. We share lightweight fixture patterns and ephemeral staging environments that cut pipeline regressions by half at Juniper Media.',
    speakers: [
      { name: 'Gavin Patel', role: 'Lead Data Engineer', company: 'Juniper Media' },
    ],
    tags: ['testing', 'pipelines', 'software-engineering', 'intermediate'],
  },
  'DO27-008': {
    abstract:
      'When two executive dashboards disagree by four percent, stakeholders stop trusting all of them. See how Kestrel Insurance rebuilt metric certification, lineage badges, and change announcements so business leaders know which numbers are official.',
    speakers: [
      { name: 'Miriam Vance', role: 'Head of Business Intelligence', company: 'Kestrel Insurance' },
    ],
    tags: ['metrics', 'trust', 'bi', 'intermediate'],
  },
  'DO27-009': {
    abstract:
      'Measuring retrieval-augmented generation goes far beyond vibe checks on twenty sample prompts. Our panelists compare offline golden sets, LLM-as-judge pipelines, and human review loops used across regulated production workloads.',
    speakers: [
      { name: 'Nadia Benali', role: 'VP of Data Science', company: 'Kestrel Insurance', isModerator: true },
      { name: 'Owen Gallagher', role: 'Staff ML Engineer', company: 'Kestrel Insurance' },
      { name: 'Priya Sundaram', role: 'Applied AI Lead', company: 'Northbeam' },
      { name: 'Lucas Meyer', role: 'Principal Scientist', company: 'Bluefin AI' },
    ],
    tags: ['rag', 'evaluation', 'llm', 'intermediate'],
  },
  'DO27-010': {
    abstract:
      'Most data catalogs become ghost towns within six months of launch. In this working session, you will design minimal metadata schemas, automated ownership syncs, and onboarding workflows that analysts and engineers actually open daily.',
    speakers: [
      { name: 'Elena Morales', role: 'Data Governance Lead', company: 'Arcadia Retail' },
      { name: 'Trevor Finch', role: 'Metadata Platform Engineer', company: 'Arcadia Retail' },
    ],
    tags: ['data-catalog', 'metadata', 'governance', 'intermediate'],
  },
  'DO27-011': {
    abstract:
      'Treating internal datasets as products requires product managers, SLAs, and clear customer discovery—not just renamed engineering squads. Hear how Pebble Health structured cross-functional data product teams and measured adoption.',
    speakers: [
      { name: 'Jordan Alvarez', role: 'VP of Data Products', company: 'Pebble Health' },
    ],
    tags: ['data-products', 'org-design', 'leadership', 'intermediate'],
  },
  'DO27-012': {
    abstract:
      'Bring your real cost headaches to this interactive workshop on warehouse tuning. We dissect query profiles, clustering strategies, auto-suspend thresholds, and workload isolation rules to trim 30% off monthly spend without hurting SLAs.',
    speakers: [
      { name: 'Isaac Mensah', role: 'Principal Platform Engineer', company: 'Orchid Systems' },
      { name: 'Chloe Bernard', role: 'FinOps Specialist', company: 'Orchid Systems' },
    ],
    tags: ['warehouse', 'cost-control', 'tuning', 'intermediate'],
  },
  'DO27-013': {
    abstract:
      'Real-time streaming is essential for fraud and logistics, yet many teams pay its operational tax where micro-batches would suffice. Four veteran architects debate schema registries, late-arriving events, and when to keep streaming simple.',
    speakers: [
      { name: 'Darius Coleman', role: 'Distinguished Engineer', company: 'Mosaic Bank', isModerator: true },
      { name: 'Ananya Rao', role: 'Streaming Platform Lead', company: 'Mosaic Bank' },
      { name: 'Henrik Solberg', role: 'Staff Engineer', company: 'Vector Freight' },
      { name: 'Kendra Wallace', role: 'Principal Architect', company: 'Lattice Labs' },
    ],
    tags: ['streaming', 'kafka', 'architecture', 'advanced'],
  },
  'DO27-014': {
    abstract:
      'Self-service analytics often swings between locked-down bottlenecks and unmaintainable spreadsheet sprawl. Vector Freight shares its tiered workspace model that gives analysts freedom while protecting certified executive reporting.',
    speakers: [
      { name: 'Rafael Costa', role: 'Director of Analytics', company: 'Vector Freight' },
    ],
    tags: ['self-service', 'bi', 'governance', 'intermediate'],
  },
  'DO27-015': {
    abstract:
      'Two years after adopting an enterprise feature store, Arcadia Retail reflects candidly on what paid off and what went unused. Learn which reuse patterns justified the platform overhead and how training-serving skew was eliminated.',
    speakers: [
      { name: 'Meera Krishnan', role: 'ML Platform Manager', company: 'Arcadia Retail' },
    ],
    tags: ['feature-store', 'mlops', 'production', 'intermediate'],
  },
  'DO27-016': {
    abstract:
      'Managing row- and column-level permissions across thousands of tables quickly outgrows manual role grants. We walk through attribute-based access control, dynamic masking policies, and audit trails that scale cleanly with company growth.',
    speakers: [
      { name: 'Tariq Hassan', role: 'Security Architect', company: 'Quantive' },
    ],
    tags: ['access-control', 'rbac', 'governance', 'intermediate'],
  },
  'DO27-017': {
    abstract:
      'Forty-page data strategies rarely survive contact with quarterly planning. In this introductory workshop, you will draft a crisp one-page strategy linking business outcomes, platform priorities, and explicit non-goals.',
    speakers: [
      { name: 'Bethany Park', role: 'Head of Data Strategy', company: 'Arcadia Retail' },
    ],
    tags: ['strategy', 'leadership', 'planning', 'intro'],
  },
  'DO27-018': {
    abstract:
      'Acquisitions and regional compliance often push enterprises into multi-cloud reality whether they planned for it or not. Northbeam details practical egress minimization, open table formats, and federated query patterns across clouds.',
    speakers: [
      { name: 'Victor Nowak', role: 'Cloud Data Architect', company: 'Northbeam' },
      { name: 'Sasha Petrov', role: 'Principal Engineer', company: 'Northbeam' },
    ],
    tags: ['multi-cloud', 'architecture', 'open-formats', 'intermediate'],
  },
  'DO27-019': {
    abstract:
      'Growing a dbt project from fifty models to two thousand exposes painful bottlenecks in DAG compile times, ownership, and CI runs. Mosaic Bank explains how it split monoliths into domains using model contracts and slim CI.',
    speakers: [
      { name: 'Camille Laurent', role: 'Lead Analytics Engineer', company: 'Mosaic Bank' },
    ],
    tags: ['dbt', 'analytics-engineering', 'scale', 'intro'],
  },
  'DO27-020': {
    abstract:
      'Most organizations build ten new dashboards for every one they archive, burying useful views in clutter. Learn Northbeam’s quarterly deprecation protocol—using usage telemetry, grace periods, and clean redirects—to retire 40% of legacy reports.',
    speakers: [
      { name: 'Derek Simmons', role: 'BI Program Manager', company: 'Northbeam' },
    ],
    tags: ['dashboards', 'bi', 'lifecycle', 'intermediate'],
  },
  'DO27-021': {
    abstract:
      'Small ML teams cannot afford to maintain a dozen bespoke infrastructure tools just to ship three models. Panelists share lean deployment stacks, pragmatic monitoring alerts, and automation shortcuts built for five-person teams.',
    speakers: [
      { name: 'Fiona Grant', role: 'ML Engineering Lead', company: 'Mosaic Bank', isModerator: true },
      { name: 'Samir Nassar', role: 'Senior ML Engineer', company: 'Mosaic Bank' },
      { name: 'Tess Callahan', role: 'Data Scientist', company: 'Pebble Health' },
      { name: 'Bram De Vries', role: 'Head of ML', company: 'Tern Analytics' },
    ],
    tags: ['mlops', 'small-teams', 'deployment', 'intermediate'],
  },
  'DO27-022': {
    abstract:
      'Keeping every raw event forever creates both legal exposure and silent storage bloat. This workshop walks through classifying datasets by retention tier, automating TTL partitions, and proving deletion for regulatory audits.',
    speakers: [
      { name: 'Amara Osei', role: 'Data Governance Architect', company: 'Bluefin AI' },
    ],
    tags: ['retention', 'compliance', 'privacy', 'intro'],
  },
  'DO27-023': {
    abstract:
      'AI coding tools have shifted what separates strong data engineers from average ones. Work through updated role rubrics, realistic take-home exercises, and structured architecture interviews tailored to 2027 hiring.',
    speakers: [
      { name: 'Noah Lindqvist', role: 'VP of Data Engineering', company: 'Quantive' },
      { name: 'Rachel Kim', role: 'Engineering Talent Partner', company: 'Quantive' },
    ],
    tags: ['hiring', 'team-building', 'leadership', 'intermediate'],
  },
  'DO27-024': {
    abstract:
      'Serverless query engines promise zero capacity planning, but spiky concurrency can still surprise your budget. Get hands-on configuring workload caps, cold-start mitigations, and cost guardrails for bursty analytics.',
    speakers: [
      { name: 'Kenji Watanabe', role: 'Staff Platform Engineer', company: 'Arcadia Retail' },
    ],
    tags: ['serverless', 'analytics', 'platform', 'intermediate'],
  },
  'DO27-025': {
    abstract:
      'Full table refreshes become unsustainable long before your team expects them to. This introductory talk demystifies incremental merge strategies, lookback windows for late data, and idempotent backfill patterns.',
    speakers: [
      { name: 'Lydia Morales', role: 'Senior Data Engineer', company: 'Vector Freight' },
    ],
    tags: ['incremental', 'sql', 'pipelines', 'intro'],
  },
  'DO27-026': {
    abstract:
      'B2B product analytics is complicated by multi-user accounts, long sales cycles, and low event volumes compared to consumer apps. Panelists discuss account-level funnels, seat adoption scoring, and uniting product telemetry with CRM data.',
    speakers: [
      { name: 'Grant Holloway', role: 'Director of Product Analytics', company: 'Pebble Health', isModerator: true },
      { name: 'Mina Choi', role: 'Staff Product Analyst', company: 'Pebble Health' },
      { name: 'Andre Baptiste', role: 'Analytics Lead', company: 'Quantive' },
      { name: 'Clara Holm', role: 'Head of Insights', company: 'Orchid Systems' },
    ],
    tags: ['product-analytics', 'b2b', 'metrics', 'intro'],
  },
  'DO27-027': {
    abstract:
      'Agentic workflows can triage failed jobs and draft SQL fixes, provided they operate inside strict sandboxes. Build a bounded triage workflow in this workshop with human approval gates, read-only scopes, and full audit logging.',
    speakers: [
      { name: 'Aiden Wu', role: 'Staff AI Engineer', company: 'Lattice Labs' },
      { name: 'Zara Koury', role: 'Data Platform Engineer', company: 'Lattice Labs' },
    ],
    tags: ['agents', 'automation', 'workflows', 'intro'],
  },
  'DO27-028': {
    abstract:
      'Heavyweight governance committees slow teams down without preventing real incidents. Tern Analytics demonstrates federated guardrails—automated checks in code review paired with lightweight domain stewards—that speed safe shipping.',
    speakers: [
      { name: 'Natalie Fischer', role: 'Director of Governance', company: 'Tern Analytics' },
    ],
    tags: ['governance', 'operating-model', 'automation', 'intermediate'],
  },
  'DO27-029': {
    abstract:
      'CFOs rarely approve infrastructure budgets framed around technical debt alone. Learn how Lattice Labs built a transparent unit-economics model tying platform investments to reliability, margin, and revenue-enabling use cases.',
    speakers: [
      { name: 'Colin McAllister', role: 'VP of Data', company: 'Lattice Labs' },
    ],
    tags: ['budgeting', 'leadership', 'finops', 'intermediate'],
  },
  'DO27-030': {
    abstract:
      'Cold historical partitions often account for 70% of lakehouse storage spend while seeing almost zero reads. Walk through lifecycle policies, compaction cadences, and object-tier benchmarks in this practical workshop.',
    speakers: [
      { name: 'Sanjay Gupta', role: 'Principal Storage Engineer', company: 'Kestrel Insurance' },
    ],
    tags: ['storage', 'tiering', 'cost-control', 'intermediate'],
  },
  'DO27-031': {
    abstract:
      'Asset-based orchestrators, DAG runners, and event-driven schedulers each shine under different team structures. Compare concrete implementations of the same multi-step pipeline and score maintainability, backfills, and observability.',
    speakers: [
      { name: 'Maya Subramanian', role: 'Staff Data Engineer', company: 'Lattice Labs' },
      { name: 'Liam O’Connor', role: 'Platform Tech Lead', company: 'Lattice Labs' },
    ],
    tags: ['orchestration', 'pipelines', 'architecture', 'intermediate'],
  },
  'DO27-032': {
    abstract:
      'Running trustworthy A/B tests requires clean assignment logs, guardrail metrics, and variance reduction. Northbeam shares how it built an internal experimentation platform that serves both product and marketing teams.',
    speakers: [
      { name: 'Evelyn Park', role: 'Principal Data Scientist', company: 'Northbeam' },
    ],
    tags: ['experimentation', 'ab-testing', 'statistics', 'intermediate'],
  },
  'DO27-033': {
    abstract:
      'Teams often reach for fine-tuning when better retrieval, structured prompts, and domain examples would ship faster and cheaper. This introductory session lays out a decision matrix backed by latency, cost, and accuracy benchmarks.',
    speakers: [
      { name: 'Omar Farooq', role: 'Applied ML Architect', company: 'Orchid Systems' },
    ],
    tags: ['fine-tuning', 'prompting', 'llm', 'intro'],
  },
  'DO27-034': {
    abstract:
      'Regex scanners miss unstructured customer notes while flooding stewards with false positives. See how Bluefin AI pairs lightweight classifiers with deterministic validators to surface sensitive fields across warehouses and object stores.',
    speakers: [
      { name: 'Hanna Lind', role: 'Privacy Technology Lead', company: 'Bluefin AI' },
    ],
    tags: ['pii', 'classification', 'privacy', 'intro'],
  },
  'DO27-035': {
    abstract:
      'Buying better BI tools does not automatically raise analytical fluency across the business. Kestrel Insurance breaks down its peer-led office hours, role-specific curriculum, and real-project capstones that actually moved adoption.',
    speakers: [
      { name: 'Patricia Gomez', role: 'Director of Data Enablement', company: 'Kestrel Insurance' },
    ],
    tags: ['data-literacy', 'enablement', 'culture', 'intermediate'],
  },
  'DO27-036': {
    abstract:
      'Unclear platform charters lead to ticket queues and burned-out engineers. Learn how Northbeam defines platform boundaries, golden paths, and quarterly service-level reviews with internal consumers.',
    speakers: [
      { name: 'Benny Ross', role: 'Head of Data Platform', company: 'Northbeam' },
    ],
    tags: ['platform-teams', 'charter', 'operating-model', 'intro'],
  },
  'DO27-037': {
    abstract:
      'Upstream teams rename columns and change nested payloads every week. Helios Data shares pragmatic schema evolution patterns—additive contracts, quarantine tables, and compatibility checks—that keep downstream jobs green.',
    speakers: [
      { name: 'Arjun Mehta', role: 'Principal Data Engineer', company: 'Helios Data' },
    ],
    tags: ['schema-evolution', 'data-engineering', 'reliability', 'intermediate'],
  },
  'DO27-038': {
    abstract:
      'Finance forecasts demand explainability, scenario levers, and audit trails that black-box time-series models struggle to provide. Explore hierarchical forecasting architectures that combine statistical baselines with business driver inputs.',
    speakers: [
      { name: 'Katherine Chen', role: 'Lead Quantitative Analyst', company: 'Northbeam' },
    ],
    tags: ['forecasting', 'finance', 'time-series', 'advanced'],
  },
  'DO27-039': {
    abstract:
      'Silent feature decay degrades model performance weeks before business KPIs drop. Learn how Northbeam monitors input distributions, prediction calibration, and delayed ground truth across forty production models.',
    speakers: [
      { name: 'Mateo Silva', role: 'Staff ML Engineer', company: 'Northbeam' },
    ],
    tags: ['model-drift', 'observability', 'mlops', 'intermediate'],
  },
  'DO27-040': {
    abstract:
      'Pretty lineage graphs are useless if they cannot tell you which executive report breaks when a source column changes. Build column-level impact queries and automated incident routing in this practical workshop.',
    speakers: [
      { name: 'Simone Dubois', role: 'Governance Platform Lead', company: 'Pebble Health' },
      { name: 'Caleb Wright', role: 'Data Engineer', company: 'Pebble Health' },
    ],
    tags: ['lineage', 'governance', 'impact-analysis', 'intermediate'],
  },
  'DO27-041': {
    abstract:
      'Boards want an AI roadmap yesterday, while engineers are still fighting broken source tables. Hear practical tactics for channeling executive enthusiasm into durable data foundations and measurable pilots.',
    speakers: [
      { name: 'David Sterling', role: 'Chief Data & Analytics Officer', company: 'Granite Cloud' },
    ],
    tags: ['leadership', 'ai-strategy', 'executives', 'intermediate'],
  },
  'DO27-042': {
    abstract:
      'Even well-indexed warehouses choke on skewed joins, unpruned partitions, and accidental cartesian explosions. Dive into real execution plans to diagnose spilling, optimize pruning, and cut p95 query times.',
    speakers: [
      { name: 'Yuki Sato', role: 'Database Performance Engineer', company: 'Lattice Labs' },
    ],
    tags: ['performance', 'sql-tuning', 'warehouse', 'advanced'],
  },
  'DO27-043': {
    abstract:
      'Backfilling three years of partitioned tables should not trigger pager storms or double-counted revenue. Lattice Labs lays out chunked replay patterns, shadow validation tables, and atomic swaps that make historical reloads routine.',
    speakers: [
      { name: 'Tobias Weber', role: 'Staff Data Engineer', company: 'Lattice Labs' },
    ],
    tags: ['backfills', 'pipelines', 'reliability', 'intermediate'],
  },
  'DO27-044': {
    abstract:
      'Text-to-SQL demos look magical on clean toy schemas and fall apart on real enterprise warehouses. Arcadia Retail shares real accuracy metrics, where natural-language BI genuinely saves time, and where semantic layers remain mandatory.',
    speakers: [
      { name: 'Hannah Cho', role: 'Director of BI Engineering', company: 'Arcadia Retail' },
    ],
    tags: ['nl-bi', 'analytics', 'semantic-layer', 'intermediate'],
  },
  'DO27-045': {
    abstract:
      'Scaling vector search past ten million embeddings exposes sharp trade-offs among recall, memory footprint, and metadata filtering. Benchmark HNSW and IVF index configurations and hybrid lexical-vector queries in this workshop.',
    speakers: [
      { name: 'Rohan Desai', role: 'Principal Search Engineer', company: 'Arcadia Retail' },
      { name: 'Nora Lind', role: 'ML Systems Engineer', company: 'Arcadia Retail' },
    ],
    tags: ['vector-search', 'embeddings', 'scale', 'intermediate'],
  },
  'DO27-046': {
    abstract:
      'Manual policy spreadsheets drift out of sync the moment new tables land. Orchid Systems demonstrates expressing access, masking, and classification rules as version-controlled code tested on every deployment.',
    speakers: [
      { name: 'Malcolm Reid', role: 'Principal Governance Engineer', company: 'Orchid Systems' },
    ],
    tags: ['policy-as-code', 'governance', 'security', 'intermediate'],
  },
  'DO27-047': {
    abstract:
      'Two years into a decentralized data mesh journey, Orchid Systems shares what stuck—domain ownership and shared standards—and what was scaled back to protect platform coherence.',
    speakers: [
      { name: 'Ingrid Bergman-Sorensen', role: 'VP of Enterprise Data', company: 'Orchid Systems' },
    ],
    tags: ['data-mesh', 'org-design', 'leadership', 'intro'],
  },
  'DO27-048': {
    abstract:
      'Predictable data platforms model compute, concurrency, and storage growth before peak season hits. Work through workload profiling exercises and build a quarterly capacity plan that balances headroom with spend.',
    speakers: [
      { name: 'Evan Morales', role: 'Infrastructure Capacity Lead', company: 'Vector Freight' },
    ],
    tags: ['capacity-planning', 'platform', 'finops', 'intermediate'],
  },
  'DO27-049': {
    abstract:
      'Treating pipelines as internal products means publishing clear freshness SLAs, changelogs, and consumer support paths. Draft a product spec and operational runbook for one of your core data pipelines in this workshop.',
    speakers: [
      { name: 'Claire Bennett', role: 'Staff Data Engineer', company: 'Granite Cloud' },
      { name: 'Jonas Berg', role: 'Data Product Manager', company: 'Granite Cloud' },
    ],
    tags: ['pipelines', 'data-products', 'slas', 'intermediate'],
  },
  'DO27-050': {
    abstract:
      'Clear charts and tight narratives turn complex analysis into executive decisions. Practice restructuring dense analytical readouts into crisp decision memos that highlight the takeaway, trade-offs, and confidence level.',
    speakers: [
      { name: 'Tanya Brooks', role: 'Head of Decision Science', company: 'Bluefin AI' },
    ],
    tags: ['storytelling', 'visualization', 'bi', 'intro'],
  },
  'DO27-051': {
    abstract:
      'Token bills and GPU inference clusters can silently overtake warehouse spend once AI features gain traction. In this hands-on workshop, build per-feature cost attribution, prompt caching, and model-routing policies that preserve quality.',
    speakers: [
      { name: 'Julian Park', role: 'Staff AI Platform Engineer', company: 'Tern Analytics' },
      { name: 'Farah Al-Mansoor', role: 'FinOps Engineering Lead', company: 'Tern Analytics' },
    ],
    tags: ['ai-cost', 'finops', 'llm', 'intermediate'],
  },
  'DO27-052': {
    abstract:
      'Global analytics teams must navigate EU, UK, and regional residency rules without duplicating their entire stack. Quantive outlines regional data zones, pseudonymized aggregation, and transfer impact documentation.',
    speakers: [
      { name: 'Beatrice Hoffmann', role: 'Global Privacy Counsel & Architect', company: 'Quantive' },
    ],
    tags: ['cross-border', 'privacy', 'compliance', 'intro'],
  },
  'DO27-053': {
    abstract:
      'Centralized, embedded, and hub-and-spoke data teams each optimize for different failure modes. Four data leaders compare when they switched operating models, what broke during the transition, and how they kept velocity high.',
    speakers: [
      { name: 'Victor Alvarez', role: 'VP of Data', company: 'Bluefin AI', isModerator: true },
      { name: 'Naomi Brooks', role: 'Head of Analytics', company: 'Bluefin AI' },
      { name: 'Greg Halvorsen', role: 'Director of Data Platform', company: 'Vector Freight' },
      { name: 'Seema Iyer', role: 'Chief Data Officer', company: 'Helios Data' },
    ],
    tags: ['operating-model', 'org-design', 'leadership', 'intermediate'],
  },
  'DO27-054': {
    abstract:
      'Rewriting ten years of undocumented legacy ETL jobs all at once is a recipe for stalled migrations. Juniper Media details its strangler-fig migration pattern, automated parity diffs, and cutover checklists.',
    speakers: [
      { name: 'Owen Park', role: 'Principal Data Architect', company: 'Juniper Media' },
    ],
    tags: ['migration', 'etl', 'modernization', 'intermediate'],
  },
  'DO27-055': {
    abstract:
      'Despite constant hype around sub-second streaming, well-engineered hourly and daily batch jobs still power the majority of reliable analytics. Panelists discuss cost advantages, simpler recovery, and hybrid batch-plus-streaming designs.',
    speakers: [
      { name: 'Laura Chen', role: 'Director of Data Engineering', company: 'Northbeam', isModerator: true },
      { name: 'Paul Kowalczyk', role: 'Staff Data Engineer', company: 'Northbeam' },
      { name: 'Devin Ross', role: 'Principal Engineer', company: 'Orchid Systems' },
      { name: 'Amina Diallo', role: 'Lead Data Engineer', company: 'Kestrel Insurance' },
    ],
    tags: ['batch', 'pipelines', 'architecture', 'intro'],
  },
  'DO27-056': {
    abstract:
      'Querying open lakehouse tables directly from BI tools removes expensive extracts—when latency and concurrency hold up. Hear candid lessons on caching tiers, pre-aggregations, and semantic engines over Iceberg and Delta.',
    speakers: [
      { name: 'Martin Ellis', role: 'VP of Analytics', company: 'Bluefin AI', isModerator: true },
      { name: 'Sofia Lind', role: 'BI Architect', company: 'Bluefin AI' },
      { name: 'Rajiv Nair', role: 'Staff Platform Engineer', company: 'Granite Cloud' },
      { name: 'Tessa Wu', role: 'Analytics Lead', company: 'Tern Analytics' },
    ],
    tags: ['lakehouse', 'bi', 'open-formats', 'intro'],
  },
  'DO27-057': {
    abstract:
      'Synthetic datasets unlock testing and model training when production data is locked behind strict privacy boundaries. Lattice Labs shares validation metrics for statistical fidelity, edge-case coverage, and leakage detection.',
    speakers: [
      { name: 'Dr. Elena Rostova', role: 'Principal Research Scientist', company: 'Lattice Labs' },
    ],
    tags: ['synthetic-data', 'ml', 'privacy', 'advanced'],
  },
  'DO27-058': {
    abstract:
      'Consent flags collected on web banners frequently lose fidelity by the time events hit downstream analytics tables. Helios Data walks through propagating consent signals end to end and enforcing them at query time.',
    speakers: [
      { name: 'Dina Haddad', role: 'Privacy Product Manager', company: 'Helios Data' },
    ],
    tags: ['consent', 'privacy', 'governance', 'intro'],
  },
  'DO27-059': {
    abstract:
      'Vanity metrics like dashboard counts do not persuade finance partners during budget reviews. Discover rigorous attribution frameworks for measuring cost avoidance, cycle-time reductions, and revenue lift from data initiatives.',
    speakers: [
      { name: 'Kenneth Brooks', role: 'VP of Analytics & Strategy', company: 'Helios Data' },
    ],
    tags: ['roi', 'leadership', 'metrics', 'advanced'],
  },
  'DO27-060': {
    abstract:
      'Open source reduces vendor lock-in while shifting maintenance burden onto your engineering headcount. Lattice Labs breaks down total cost of ownership across compute, orchestration, and catalog layers to guide build-vs-buy calls.',
    speakers: [
      { name: 'Simon Richter', role: 'Principal Platform Architect', company: 'Lattice Labs' },
    ],
    tags: ['open-source', 'managed-services', 'platform', 'intermediate'],
  },
  'DO27-061': {
    abstract:
      'Log-based change data capture keeps analytical stores fresh without hammering operational databases. Kestrel Insurance shares lessons from replicating 400+ production tables, including tombstone handling, schema drift, and lag alerts.',
    speakers: [
      { name: 'Nikhil Verma', role: 'Staff Data Engineer', company: 'Kestrel Insurance' },
    ],
    tags: ['cdc', 'ingestion', 'data-engineering', 'intermediate'],
  },
  'DO27-062': {
    abstract:
      'Customer-facing analytics turns internal data assets into product differentiators, but brings strict multi-tenant security and latency SLAs. Panelists compare embedded BI frameworks, custom UI builds, and tenant isolation.',
    speakers: [
      { name: 'Rachel Foster', role: 'Head of Product Analytics', company: 'Tern Analytics', isModerator: true },
      { name: 'Omar Mansour', role: 'Principal Frontend & Data Engineer', company: 'Tern Analytics' },
      { name: 'Kira Sato', role: 'Director of Engineering', company: 'Quantive' },
      { name: 'Benji Carter', role: 'Analytics Architect', company: 'Pebble Health' },
    ],
    tags: ['embedded-analytics', 'multi-tenant', 'bi', 'intermediate'],
  },
  'DO27-063': {
    abstract:
      'Shipping generative AI safely requires prompt logging, PII redaction, model inventory, and clear escalation paths. Lattice Labs details the lightweight governance controls it runs in production across customer-facing features.',
    speakers: [
      { name: 'Priya Menon', role: 'AI Governance Lead', company: 'Lattice Labs' },
    ],
    tags: ['genai', 'governance', 'production', 'intermediate'],
  },
  'DO27-064': {
    abstract:
      'Data ethics boards work when they review high-impact launches early rather than writing abstract principles after launch. Vector Freight explains its charter, review thresholds, and concrete product changes driven by the board.',
    speakers: [
      { name: 'Audrey Lin', role: 'Director of Responsible Data', company: 'Vector Freight' },
    ],
    tags: ['ethics', 'governance', 'policy', 'intermediate'],
  },
  'DO27-065': {
    abstract:
      'Senior data leaders share candid perspectives on navigating executive rooms, sponsoring emerging technical leaders, and building resilient high-trust teams across enterprise organizations.',
    speakers: [
      { name: 'Monica Patel', role: 'SVP of Data & Analytics', company: 'Quantive' },
      { name: 'Heather Caldwell', role: 'VP of Data Engineering', company: 'Quantive' },
    ],
    tags: ['leadership', 'career', 'community', 'intro'],
  },
  'DO27-066': {
    abstract:
      'Running Spark, Trino, and stateful pipelines on Kubernetes unlocks unified infrastructure when tuned properly. Learn practical pod autoscaling, spot-instance recovery, and storage-driver lessons from Lattice Labs.',
    speakers: [
      { name: 'Tomasz Zielinski', role: 'Staff Infrastructure Engineer', company: 'Lattice Labs' },
    ],
    tags: ['kubernetes', 'platform', 'infrastructure', 'intermediate'],
  },
  'DO27-067': {
    abstract:
      'Catching broken distributions and null-key regressions before merge saves hours of downstream incident cleanup. Build automated data diffing, contract checks, and freshness assertions into pull requests during this advanced workshop.',
    speakers: [
      { name: 'Kieran Byrne', role: 'Principal Data Engineer', company: 'Juniper Media' },
      { name: 'Leila Farhad', role: 'Senior Analytics Engineer', company: 'Juniper Media' },
    ],
    tags: ['data-quality', 'ci-cd', 'testing', 'advanced'],
  },
  'DO27-068': {
    abstract:
      'KPI trees connect high-level revenue or retention goals to the operational levers individual teams can move. Collaborate to map a complete metric tree, identify missing instrumentation, and spot conflicting incentives.',
    speakers: [
      { name: 'Daniela Cruz', role: 'Director of Analytics', company: 'Quantive' },
    ],
    tags: ['kpi-trees', 'metrics', 'analytics', 'intermediate'],
  },
  'DO27-069': {
    abstract:
      'Bridging exploratory notebooks and resilient production jobs remains one of ML engineering’s most common friction points. Northbeam walks through modular packaging, reproducible environments, and automated shadow deployments.',
    speakers: [
      { name: 'Hector Ramirez', role: 'Staff ML Engineer', company: 'Northbeam' },
    ],
    tags: ['mlops', 'production', 'notebooks', 'intermediate'],
  },
  'DO27-070': {
    abstract:
      'Scrambling for screenshots two weeks before a SOC 2 or ISO audit drains engineering teams every year. Juniper Media shows how continuous evidence collection from version control, catalogs, and access logs makes audits boring.',
    speakers: [
      { name: 'Grace O’Donnell', role: 'Compliance Engineering Manager', company: 'Juniper Media' },
    ],
    tags: ['audit', 'compliance', 'governance', 'intermediate'],
  },
  'DO27-071': {
    abstract:
      'Data leaders often lose executive alignment by reporting activity instead of outcomes. Practice building concise monthly scorecards that tie platform health and analytical projects directly to company priorities.',
    speakers: [
      { name: 'Aaron Stein', role: 'VP of Business Intelligence', company: 'Lattice Labs' },
    ],
    tags: ['leadership', 'metrics', 'stakeholders', 'intermediate'],
  },
  'DO27-072': {
    abstract:
      'Defining realistic freshness, completeness, and availability SLOs turns vague complaints into actionable engineering targets. Learn how Orchid Systems negotiates error budgets with stakeholders and wires clear status pages.',
    speakers: [
      { name: 'Meredith Shaw', role: 'Site Reliability Lead, Data', company: 'Orchid Systems' },
    ],
    tags: ['slo', 'reliability', 'platform', 'intro'],
  },
  'DO27-073': {
    abstract:
      'Well-designed event schemas prevent months of painful downstream reconciliation across web, mobile, and backend systems. Walk through event naming conventions, entity identifiers, and versioning standards.',
    speakers: [
      { name: 'Soren Lindstrom', role: 'Staff Analytics Engineer', company: 'Lattice Labs' },
    ],
    tags: ['event-modeling', 'tracking', 'schemas', 'intermediate'],
  },
  'DO27-074': {
    abstract:
      'Analytics engineering sits at the intersection of software craft and domain fluency, making career paths uniquely varied. Four practitioners discuss growing from IC to staff, manager, or product-focused specialist roles.',
    speakers: [
      { name: 'Whitney Cole', role: 'Head of Analytics Engineering', company: 'Granite Cloud', isModerator: true },
      { name: 'Marco Bellini', role: 'Staff Analytics Engineer', company: 'Granite Cloud' },
      { name: 'Jada Thompson', role: 'Senior Analytics Engineer', company: 'Mosaic Bank' },
      { name: 'Eliot Park', role: 'Analytics Engineering Manager', company: 'Arcadia Retail' },
    ],
    tags: ['careers', 'analytics-engineering', 'growth', 'intro'],
  },
  'DO27-075': {
    abstract:
      'Move past textbook collaborative filtering to practical two-stage retrieval and ranking pipelines. In this advanced workshop, examine candidate generation, cold-start handling, and offline-to-online metric alignment.',
    speakers: [
      { name: 'Dr. Kavita Sharma', role: 'Principal ML Scientist', company: 'Pebble Health' },
      { name: 'Noah Bennett', role: 'Senior ML Engineer', company: 'Pebble Health' },
    ],
    tags: ['recommendations', 'ranking', 'ml', 'advanced'],
  },
  'DO27-076': {
    abstract:
      'Accurate sensitivity classification underpins masking, retention, and AI training exclusions. Lattice Labs shares its hybrid tagging pipeline combining schema signals, automated profiling, and human steward confirmation.',
    speakers: [
      { name: 'Olivia Grant', role: 'Data Protection Architect', company: 'Lattice Labs' },
    ],
    tags: ['classification', 'pii', 'governance', 'intermediate'],
  },
  'DO27-077': {
    abstract:
      'Tool sprawl quietly inflates both licensing spend and onboarding time across data stacks. Bluefin AI shares its pragmatic playbook for evaluating overlapping vendors, sequencing decommissions, and negotiating renewals.',
    speakers: [
      { name: 'Trevor Vance', role: 'VP of Data Operations', company: 'Bluefin AI' },
    ],
    tags: ['vendor-management', 'leadership', 'cost-control', 'intermediate'],
  },
  'DO27-078': {
    abstract:
      'Backup snapshots are only half of disaster recovery—tested restore runbooks and clear RPO/RTO targets are the other half. Northbeam walks through cross-region replication and quarterly game-day drills.',
    speakers: [
      { name: 'Andre Kowalski', role: 'Principal Cloud Engineer', company: 'Northbeam' },
    ],
    tags: ['disaster-recovery', 'reliability', 'platform', 'intro'],
  },
  'DO27-079': {
    abstract:
      'Retries happen every day in distributed data systems, so non-idempotent jobs inevitably corrupt metrics. Panelists compare partition-overwrite, merge-key, and ledger patterns that make reruns safe by default.',
    speakers: [
      { name: 'Caleb Brooks', role: 'Principal Data Engineer', company: 'Lattice Labs', isModerator: true },
      { name: 'Nadia Yusuf', role: 'Staff Data Engineer', company: 'Lattice Labs' },
      { name: 'Rory Callahan', role: 'Lead Data Engineer', company: 'Juniper Media' },
      { name: 'Mei-Ling Zhou', role: 'Data Architect', company: 'Helios Data' },
    ],
    tags: ['idempotency', 'pipelines', 'reliability', 'intro'],
  },
  'DO27-080': {
    abstract:
      'A single heavily refreshed executive dashboard can quietly cost more in warehouse compute than the entire ingestion layer. Learn how to attribute BI query costs back to individual tiles and optimize expensive views.',
    speakers: [
      { name: 'Jordan Lee', role: 'Analytics Platform Lead', company: 'Lattice Labs' },
    ],
    tags: ['bi', 'finops', 'dashboards', 'intro'],
  },
  'DO27-081': {
    abstract:
      'Responsible AI reviews only get adopted when they are short, concrete, and embedded into launch gates. Tern Analytics walks through its ten-point pre-release checklist covering bias tests, fallback modes, and human oversight.',
    speakers: [
      { name: 'Dr. Miriam Adeyemi', role: 'Responsible AI Lead', company: 'Tern Analytics' },
    ],
    tags: ['responsible-ai', 'checklists', 'governance', 'intro'],
  },
  'DO27-082': {
    abstract:
      'Sharing datasets with partners and suppliers often stalls in legal review over unclear technical safeguards. Vector Freight shares standardized agreement templates paired with clean-room and access-expiry controls.',
    speakers: [
      { name: 'Stephanie Ross', role: 'Director of Data Partnerships', company: 'Vector Freight' },
    ],
    tags: ['data-sharing', 'governance', 'partnerships', 'intermediate'],
  },
  'DO27-083': {
    abstract:
      'Clear progression criteria retain senior data engineers, analysts, and scientists without forcing everyone into management. Panelists share concrete staff-level expectations, scope rubrics, and calibration lessons.',
    speakers: [
      { name: 'Alicia Nguyen', role: 'VP of Data', company: 'Arcadia Retail', isModerator: true },
      { name: 'Brenton Cole', role: 'Director of Analytics', company: 'Arcadia Retail' },
      { name: 'Farida Khan', role: 'VP of Engineering', company: 'Kestrel Insurance' },
      { name: 'Graham Pearce', role: 'Distinguished Engineer', company: 'Northbeam' },
    ],
    tags: ['career-ladders', 'leadership', 'management', 'intermediate'],
  },
  'DO27-084': {
    abstract:
      'Internal developer platforms give data teams self-service templates for pipelines, CI checks, and access requests in minutes. Tern Analytics shows how golden templates cut new-dataset lead time from weeks to hours.',
    speakers: [
      { name: 'Marcus Chen', role: 'Head of Platform Engineering', company: 'Tern Analytics' },
    ],
    tags: ['idp', 'platform', 'developer-experience', 'intermediate'],
  },
  'DO27-085': {
    abstract:
      'Choosing between Apache Iceberg, Delta Lake, and Hudi affects engine interoperability, compaction overhead, and catalog governance. Granite Cloud presents an objective 2027 benchmark across streaming writes and analytical reads.',
    speakers: [
      { name: 'Siddharth Rao', role: 'Principal Lakehouse Architect', company: 'Granite Cloud' },
    ],
    tags: ['lakehouse', 'iceberg', 'table-formats', 'intermediate'],
  },
  'DO27-086': {
    abstract:
      'Counting closed Jira tickets hides whether analytics work actually improved business decisions. Granite Cloud shares a quarterly impact review combining decision logs, stakeholder surveys, and adoption curves.',
    speakers: [
      { name: 'Valerie Ortiz', role: 'Director of Business Analytics', company: 'Granite Cloud' },
    ],
    tags: ['impact', 'analytics', 'leadership', 'intermediate'],
  },
  'DO27-087': {
    abstract:
      'Fast iteration beats big-bang AI releases, provided evaluation suites keep regressions out. Practice structuring weekly prompt, retrieval, and model release cycles with automated quality gates and staged rollouts.',
    speakers: [
      { name: 'Dylan Morales', role: 'Applied AI Engineering Manager', company: 'Juniper Media' },
      { name: 'Tessa Park', role: 'Senior ML Engineer', company: 'Juniper Media' },
    ],
    tags: ['ai-delivery', 'mlops', 'iteration', 'intermediate'],
  },
  'DO27-088': {
    abstract:
      'Central governance teams cannot manually review every dataset in a large enterprise. Helios Data outlines how domain stewards enforce shared policies locally using automated scoring and quarterly exceptions reviews.',
    speakers: [
      { name: 'Lukas Lindner', role: 'Enterprise Governance Lead', company: 'Helios Data' },
    ],
    tags: ['federated-governance', 'governance', 'stewardship', 'intermediate'],
  },
  'DO27-089': {
    abstract:
      'An interactive executive roundtable tackling the toughest trade-offs facing data leaders in 2027—AI spend governance, org consolidation, and platform modernization under flat budgets.',
    speakers: [
      { name: 'Rebecca Thornton', role: 'Chief Data Officer', company: 'Lattice Labs' },
      { name: 'Ian Gallagher', role: 'SVP of Platform', company: 'Lattice Labs' },
    ],
    tags: ['executive', 'leadership', 'strategy', 'advanced'],
  },
  'DO27-090': {
    abstract:
      'Vendor benchmarks rarely match your concurrency mix, data skew, or BI dashboard patterns. Mosaic Bank demonstrates how to build a repeatable replay benchmark from real production query history.',
    speakers: [
      { name: 'Elias Novak', role: 'Principal Platform Engineer', company: 'Mosaic Bank' },
    ],
    tags: ['benchmarking', 'warehouses', 'performance', 'intermediate'],
  },
  'DO27-091': {
    abstract:
      'Late-arriving events from mobile devices and third-party partners quietly skew daily revenue and SLA reports. Panelists share watermarking strategies, restatement policies, and alerting thresholds for production pipelines.',
    speakers: [
      { name: 'Gina Morales', role: 'Director of Data Engineering', company: 'Mosaic Bank', isModerator: true },
      { name: 'Keith Watanabe', role: 'Staff Data Engineer', company: 'Mosaic Bank' },
      { name: 'Daria Kozlova', role: 'Principal Engineer', company: 'Tern Analytics' },
      { name: 'Samir Patel', role: 'Lead Data Engineer', company: 'Vector Freight' },
    ],
    tags: ['late-data', 'pipelines', 'debugging', 'advanced'],
  },
  'DO27-092': {
    abstract:
      'Regulatory filings demand bit-for-bit reproducibility, immutable snapshots, and clear sign-off lineage. Bluefin AI covers the engineering architecture behind automated financial and operational regulator submissions.',
    speakers: [
      { name: 'Arthur Pendelton', role: 'VP of Regulatory Analytics', company: 'Bluefin AI' },
    ],
    tags: ['regulatory', 'reporting', 'compliance', 'advanced'],
  },
  'DO27-093': {
    abstract:
      'Tracing multi-step LLM calls across prompts, retrievers, and tool invocations requires purpose-built telemetry. Arcadia Retail demonstrates capturing latency, token burn, refusal rates, and user feedback without leaking PII.',
    speakers: [
      { name: 'Nikhil Subramanian', role: 'Staff ML Platform Engineer', company: 'Arcadia Retail' },
    ],
    tags: ['observability', 'llm', 'telemetry', 'advanced'],
  },
  'DO27-094': {
    abstract:
      'Stay ahead of evolving global AI and privacy mandates taking effect across 2026 and 2027. Work through practical readiness checklists translating legal obligations into concrete data-catalog, consent, and audit controls.',
    speakers: [
      { name: 'catherine-w', role: 'Chief Privacy Officer', company: 'Northbeam' },
      { name: 'Daniel Cho', role: 'Compliance Architect', company: 'Northbeam' },
    ].map((s) => (s.name === 'catherine-w' ? { ...s, name: 'Catherine Walsh' } : s)),
    tags: ['regulation', 'compliance', 'ai-act', 'advanced'],
  },
  'DO27-095': {
    abstract:
      'High-performing data teams protect focus through lightweight, intentional rituals: weekly incident reviews, schema design critiques, and demo Fridays. Granite Cloud shares templates you can adopt immediately.',
    speakers: [
      { name: 'Maya Lin', role: 'Director of Data Engineering', company: 'Granite Cloud' },
    ],
    tags: ['rituals', 'team-culture', 'leadership', 'intermediate'],
  },
  'DO27-096': {
    abstract:
      'Showback and chargeback models turn cloud spend from a platform complaint into a shared engineering habit. Panelists compare query-tagging conventions, shared-cost splits, and monthly team scorecards.',
    speakers: [
      { name: 'Richard Alvarez', role: 'VP of Cloud FinOps', company: 'Mosaic Bank', isModerator: true },
      { name: 'Kelsey Brooks', role: 'Platform Finance Partner', company: 'Mosaic Bank' },
      { name: 'Jules Martin', role: 'Head of Data Platform', company: 'Orchid Systems' },
      { name: 'Tariq Al-Jamil', role: 'Engineering Manager', company: 'Helios Data' },
    ],
    tags: ['cost-allocation', 'finops', 'chargeback', 'intro'],
  },
}
