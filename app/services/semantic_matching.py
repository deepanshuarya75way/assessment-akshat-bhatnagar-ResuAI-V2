from functools import lru_cache

from sentence_transformers import SentenceTransformer
from sentence_transformers.util import cos_sim


@lru_cache(maxsize=1)
def get_model():
    return SentenceTransformer("all-MiniLM-L6-v2")


def split_resume(text: str) -> list[str]:
    chunks = [
        part.strip()
        for part in text.replace("\n", ".").split(".")
        if part.strip()
    ]
    return chunks or [text.strip()]


def semantic_matches(
    resume_text: str,
    requirements: list[str],
) -> dict:
    requirements = [item.strip() for item in requirements if item.strip()]
    chunks = split_resume(resume_text)

    if not requirements or not chunks:
        return {
            "semantic_score": 0.0,
            "semantic_matches": [],
        }

    model = get_model()
    req_embeddings = model.encode(requirements, convert_to_tensor=True)
    chunk_embeddings = model.encode(chunks, convert_to_tensor=True)

    similarities = cos_sim(req_embeddings, chunk_embeddings)

    results = []
    scores = []

    for i, requirement in enumerate(requirements):
        best_idx = int(similarities[i].argmax())
        score = max(0.0, float(similarities[i][best_idx]))
        scores.append(score)

        results.append({
            "requirement": requirement,
            "best_resume_match": chunks[best_idx],
            "similarity": round(score, 4),
        })

    semantic_score = round(sum(scores) / len(scores) * 100, 2)

    return {
        "semantic_score": semantic_score,
        "semantic_matches": results,
    }