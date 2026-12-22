# Model Quality Tiers & Safety Floors

This file explains how LLMLeaks maps task types and user quality preferences to eligible model tiers in [`src/data/benchmarks.ts`](src/data/benchmarks.ts).

## Quality Preference Mapping
- **`frontier` ("Must stay frontier")**: minimum **Tier 3**
- **`balanced` ("Good enough is fine")**: minimum **Tier 2** (or task safety floor if higher)
- **`cheapest` ("Cheapest that works")**: minimum **task safety floor** (Tier 1 for most tasks, **Tier 2** for `code` and `agentic`)

## Per-Task Safety Floors & Benchmark Sources

| Task Type | Safety Floor | Assumed Easy Share (Routing) | Router Method & Overhead | Benchmark Citations | Judgment Note |
| :--- | :---: | :---: | :--- | :--- | :--- |
| **Chat & Support** (`chat`) | Tier 1 | 65% | Rule-based (`$0`) | [Arena AI](https://arena.ai), [Artificial Analysis](https://artificialanalysis.ai) | Routine FAQs and follow-ups route cleanly via intent rules without hurting user satisfaction. |
| **Classification & Extraction** (`classification`) | Tier 1 | 80% | Rule-based (`$0`) | [LiveBench](https://livebench.ai), [Artificial Analysis](https://artificialanalysis.ai) | Narrow schema extraction works reliably on small models paired with Zod validation. |
| **Summarization** (`summarization`) | Tier 1 | 70% | Rule-based (`$0`) | [Vectara Hallucination](https://huggingface.co/spaces/vectara/leaderboard), [Artificial Analysis](https://artificialanalysis.ai) | Document length/structure enables cheap routing while retaining faithfulness checks on long docs. |
| **Code Generation** (`code`) | **Tier 2** | 45% | Classifier (`$0.08 / 1k req`) | [SWE-bench Verified](https://www.swebench.com), [LiveBench](https://livebench.ai) | Floor raised to Tier 2 because Tier 1 models regress sharply on multi-file diffs and debugging. |
| **RAG & Long-Context Q&A** (`rag`) | Tier 1 | 55% | Classifier (`$0.05 / 1k req`) | [NVIDIA RULER](https://github.com/NVIDIA/RULER), [Vectara Hallucination](https://huggingface.co/spaces/vectara/leaderboard) | Single-hop lookups route safely to Tier 1; multi-hop synthesis stays on the primary model. |
| **Agentic & Multi-Step** (`agentic`) | **Tier 2** | 35% | Classifier (`$0.10 / 1k req`) | [τ-bench](https://taubench.com), [BFCL](https://gorilla.cs.berkeley.edu/leaderboard.html) | Floor raised to Tier 2 because compounding tool-call errors destroy total cost and reliability. |
