import json
import time
import logging
from datetime import datetime, timezone
from jobspy import scrape_jobs

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Fields JobHunter actually uses. Everything else jobspy returns (company
# revenue, employee count, ratings, skills, emails, etc.) is dropped here,
# at the source — so nothing downstream (Gemini scoring, Next.js, Prisma)
# ever has to deal with it.
# ---------------------------------------------------------------------------
KEEP_FIELDS = {
    "id", "site", "job_url", "title", "company", "company_url",
    "company_logo", "location", "is_remote", "job_type", "job_level",
    "job_function", "min_amount", "max_amount", "currency", "interval",
    "date_posted", "description",
}


def _clean_job(raw: dict) -> dict | None:
    """Trim a raw jobspy record down to KEEP_FIELDS, drop junk rows,
    normalize date_posted from epoch millis to an ISO string."""
    if not raw.get("description") or not raw.get("title") or not raw.get("company"):
        return None

    cleaned = {k: raw.get(k) for k in KEEP_FIELDS}

    if cleaned.get("date_posted"):
        try:
            cleaned["date_posted"] = datetime.fromtimestamp(
                cleaned["date_posted"] / 1000, tz=timezone.utc
            ).isoformat()
        except (TypeError, ValueError, OSError):
            cleaned["date_posted"] = None

    for k, v in cleaned.items():
        if v == "":
            cleaned[k] = None

    return cleaned


def _clean_jobs(raw_jobs: list[dict]) -> list[dict]:
    """Clean + dedup a batch of raw jobspy records."""
    seen_ids: set = set()
    result: list[dict] = []
    for job in raw_jobs:
        cleaned = _clean_job(job)
        if not cleaned:
            continue
        if cleaned["id"] in seen_ids:
            continue
        seen_ids.add(cleaned["id"])
        result.append(cleaned)
    return result


# ---------------------------------------------------------------------------
# Simple in-memory TTL cache
# Key: (search_term, location, results_wanted, hours_old, is_remote, fetch_description, country_indeed)
# Value: {"data": [...], "expires_at": float}
# ---------------------------------------------------------------------------
_cache: dict = {}
CACHE_TTL_SECONDS = 30 * 60  # 30 minutes


def _cache_key(
    search_term: str,
    location: str,
    results_wanted: int,
    hours_old: int,
    is_remote: bool,
    fetch_description: bool,
    country_indeed: str,
) -> tuple:
    return (
        search_term.lower().strip(),
        location.lower().strip(),
        results_wanted,
        hours_old,
        is_remote,
        fetch_description,
        country_indeed.lower().strip(),
    )


def scrape(
    search_term: str = "software engineer",
    location: str = "San Francisco, CA",
    results_wanted: int = 20,
    hours_old: int = 72,
    is_remote: bool = False,
    fetch_description: bool = False,
    country_indeed: str = "India",
) -> list[dict]:
    """
    Scrape job listings from Indeed and LinkedIn and return them as a
    cleaned, JSON-serializable list of dicts (see KEEP_FIELDS).

    Args:
        search_term:        Job title / keywords to search for.
        location:           City, state or country to target.
        results_wanted:     Max number of results to return (per source).
        hours_old:          Only return jobs posted within this many hours.
        is_remote:          Filter for remote jobs only.
        fetch_description:  Fetch full description for LinkedIn jobs (slower).
        country_indeed:     Country scope for Indeed (e.g. "India", "USA").
                            Must match the country implied by `location` or
                            Indeed will silently return 0 results.

    Returns:
        List of cleaned job dicts ready to be sent as a JSON response.

    Raises:
        RuntimeError: If scraping fails.
    """
    key = _cache_key(
        search_term, location, results_wanted, hours_old, is_remote, fetch_description, country_indeed
    )

    cached = _cache.get(key)
    if cached and time.time() < cached["expires_at"]:
        logger.info(
            "Cache hit for search_term='%s' location='%s' country_indeed='%s'",
            search_term, location, country_indeed,
        )
        return cached["data"]

    logger.info(
        "Scraping jobs: search_term='%s' location='%s' results_wanted=%d hours_old=%d "
        "is_remote=%s fetch_description=%s country_indeed='%s'",
        search_term, location, results_wanted, hours_old, is_remote, fetch_description, country_indeed,
    )

    try:
        jobs_df = scrape_jobs(
            site_name=["indeed", "linkedin"],
            search_term=search_term,
            location=location,
            results_wanted=results_wanted,
            hours_old=hours_old,
            country_indeed=country_indeed,
            is_remote=is_remote,
            linkedin_fetch_description=fetch_description,
            verbose=2,
        )
    except Exception as exc:
        logger.error("scrape_jobs() failed: %s", exc, exc_info=True)
        raise RuntimeError(f"Job scraping failed: {exc}") from exc

    logger.info("Found %d jobs total (before cleaning)", len(jobs_df))

    expected_sites = ["indeed", "linkedin"]
    if not jobs_df.empty and "site" in jobs_df.columns:
        site_counts = jobs_df["site"].value_counts().to_dict()
        logger.info("Per-site breakdown: %s", site_counts)
        for site in expected_sites:
            if site not in site_counts:
                logger.warning(
                    "Site '%s' returned 0 results for search_term='%s' location='%s' "
                    "— likely blocked/rate-limited or a query mismatch",
                    site, search_term, location,
                )
    else:
        logger.warning(
            "scrape_jobs() returned an empty DataFrame for ALL sites "
            "(search_term='%s' location='%s')", search_term, location,
        )

    raw_jobs: list[dict] = json.loads(
        jobs_df.to_json(orient="records", force_ascii=False)
    )

    jobs_json = _clean_jobs(raw_jobs)
    logger.info(
        "Kept %d/%d jobs after cleaning (dropped junk/dupes)",
        len(jobs_json), len(raw_jobs),
    )

    _cache[key] = {"data": jobs_json, "expires_at": time.time() + CACHE_TTL_SECONDS}

    return jobs_json