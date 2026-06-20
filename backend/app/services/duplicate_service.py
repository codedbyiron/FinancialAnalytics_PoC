from rapidfuzz import fuzz

SIMILARITY_THRESHOLD = 85


class DuplicateDetectionService:
    def is_duplicate(self, description: str, candidates: list, get_description) -> bool:
        normalized = description.strip().lower()
        for candidate in candidates:
            existing = get_description(candidate).strip().lower()
            if normalized == existing:
                return True
            if fuzz.token_sort_ratio(normalized, existing) >= SIMILARITY_THRESHOLD:
                return True
        return False
