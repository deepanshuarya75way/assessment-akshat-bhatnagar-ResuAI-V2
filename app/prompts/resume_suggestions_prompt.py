RESUME_SUGGESTIONS_PROMPT = """
You are an expert resume reviewer.

Review the resume below and provide practical, specific suggestions.

Rules:
- Use only information present in the resume.
- Do not invent experience, skills, projects, metrics, or achievements.
- If suggesting a stronger bullet point, preserve the original facts.
- Identify missing sections only when their absence is clear.
- Return output matching the requested JSON schema.

Resume:
{resume}

{format_instructions}
"""