import re
from functools import lru_cache

from sentence_transformers import SentenceTransformer


KEYWORD_WEIGHT = 0.4
SEMANTIC_WEIGHT = 0.6
SEMANTIC_MODEL_NAME = "all-MiniLM-L6-v2"


@lru_cache(maxsize=1)
def get_semantic_model() -> SentenceTransformer:
    return SentenceTransformer(SEMANTIC_MODEL_NAME)


def normalize_text(text: str) -> str:
    """Normalize case and whitespace while preserving skill punctuation."""
    return re.sub(r"\s+", " ", text.lower()).strip()


def keyword_match(resume_text: str, requirements: list[str]) -> dict:
    resume = normalize_text(resume_text)

    matched = []
    missing = []

    for requirement in requirements:
        requirement = requirement.strip()
        if not requirement:
            continue

        normalized = normalize_text(requirement)
        pattern = rf"(?<![a-z0-9]){re.escape(normalized)}(?![a-z0-9])"

        if re.search(pattern, resume):
            matched.append(requirement)
        else:
            missing.append(requirement)

    total = len(matched) + len(missing)
    score = round(100 * len(matched) / total, 2) if total else 0.0

    return {
        "matched_keywords": matched,
        "missing_keywords": missing,
        "keyword_score": score,
    }


def split_resume_into_chunks(resume_text: str) -> list[str]:
    """Split resume into short, meaningful chunks for semantic comparison."""
    parts = re.split(r"\n+|(?<=[.!?])\s+", resume_text)
    parts = [part.strip() for part in parts if part.strip()]

    if not parts and resume_text.strip():
        return [resume_text.strip()]

    # Group adjacent sentences so context is not lost.
    chunks = []
    for index in range(0, len(parts), 3):
        chunks.append(" ".join(parts[index:index + 3]))

    return chunks


def semantic_match(resume_text: str, requirements: list[str]) -> dict:
    requirements = [item.strip() for item in requirements if item.strip()]
    chunks = split_resume_into_chunks(resume_text)

    if not requirements or not chunks:
        return {
            "semantic_score": 0.0,
            "semantic_matches": [],
        }

    model = get_semantic_model()

    requirement_embeddings = model.encode(
        requirements,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )
    chunk_embeddings = model.encode(
        chunks,
        convert_to_numpy=True,
        normalize_embeddings=True,
    )

    # Normalized embeddings: dot product equals cosine similarity.
    similarities = requirement_embeddings @ chunk_embeddings.T

    results = []
    scores = []

    for index, requirement in enumerate(requirements):
        best_chunk_index = int(similarities[index].argmax())
        similarity = float(similarities[index][best_chunk_index])

        # Cosine similarity can be negative; keep the scoring range at 0–1.
        similarity = max(0.0, min(1.0, similarity))
        scores.append(similarity)

        results.append({
            "requirement": requirement,
            "best_resume_match": chunks[best_chunk_index],
            "similarity": round(similarity, 4),
        })

    semantic_score = round(100 * sum(scores) / len(scores), 2)

    return {
        "semantic_score": semantic_score,
        "semantic_matches": results,
    }


def match_resume_to_job(
    resume_text: str,
    requirements: list[str],
) -> dict:
    """Return keyword, semantic, and combined resume-to-job scores."""
    requirements = list(dict.fromkeys(
        item.strip() for item in requirements if item.strip()
    ))

    keyword_result = keyword_match(resume_text, requirements)
    semantic_result = semantic_match(resume_text, requirements)

    final_score = round(
        KEYWORD_WEIGHT * keyword_result["keyword_score"]
        + SEMANTIC_WEIGHT * semantic_result["semantic_score"],
        2,
    )

    return {
        **keyword_result,
        **semantic_result,
        "final_score": final_score,
    }