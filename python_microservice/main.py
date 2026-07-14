import asyncio
import logging

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field
from typing import Optional

from scrapper import scrape

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Job Listings API",
    description="Scrapes job listings from Indeed and LinkedIn.",
    version="1.0.0",
)

# ---------------------------------------------------------------------------
# Request / Response models
# ---------------------------------------------------------------------------

class JobRequest(BaseModel):
    roles: list[str] = Field(
        ...,
        min_length=1,
        description="List of job roles/titles to search for.",
        examples=[["software engineer", "backend developer"]],
    )
    locations: list[str] = Field(
        ...,
        min_length=1,
        description="List of locations to search in.",
        examples=[["Bengaluru, Karnataka, India", "Remote"]],
    )
    remote: bool = Field(False, description="Filter for remote jobs only.")
    results_wanted: int = Field(20, ge=1, le=100, description="Max results per role/location pair.")
    hours_old: int = Field(72, ge=1, le=720, description="Only include jobs posted within this many hours.")
    country_indeed: str = Field(
        "India",
        description="Country scope for Indeed search (e.g. 'India', 'USA'). "
        "Must match the country of `locations`, or Indeed will silently return 0 results.",
    )


class Job(BaseModel):
    """Matches scrapper.KEEP_FIELDS exactly — this is the trimmed shape,
    not jobspy's raw output. No `extra = "allow"`, so anything that slips
    past scrapper.py's cleaning gets rejected here rather than silently
    passed through to Next.js."""
    id: Optional[str] = None
    site: Optional[str] = None
    job_url: Optional[str] = None
    title: Optional[str] = None
    company: Optional[str] = None
    company_url: Optional[str] = None
    company_logo: Optional[str] = None
    location: Optional[str] = None
    is_remote: Optional[bool] = None
    job_type: Optional[str] = None
    job_level: Optional[str] = None
    job_function: Optional[str] = None
    min_amount: Optional[float] = None
    max_amount: Optional[float] = None
    currency: Optional[str] = None
    interval: Optional[str] = None
    date_posted: Optional[str] = None  # ISO string now, not epoch millis
    description: Optional[str] = None


class JobListResponse(BaseModel):
    message: str
    total: int
    data: list[Job]


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/health", tags=["System"])
def health_check():
    """Returns service health status."""
    return {"status": "ok"}


@app.post("/jobs", response_model=JobListResponse, tags=["Jobs"])
async def get_jobs(
    body: JobRequest,
    fetch_details: bool = Query(
        False,
        description="Fetch full description for LinkedIn jobs (slower but returns more fields).",
    ),
):
    """
    Scrape job listings for every combination of role × location provided.

    - Results are cached for 30 minutes per unique (role, location, country_indeed) combo.
    - Set `fetch_details=true` to get richer LinkedIn data (description, job_type, etc.) at the cost of extra requests.
    - Set `country_indeed` to match the country of your `locations`, or Indeed will silently return 0 results.
    - Jobs are cleaned and deduped inside scrapper.scrape() before reaching this endpoint.
    """
    all_jobs: list[dict] = []
    errors: list[str] = []

    for role in body.roles:
        for location in body.locations:
            try:
                logger.info("Requesting jobs: role='%s' location='%s'", role, location)
                jobs = await asyncio.to_thread(
                    scrape,
                    search_term=role,
                    location=location,
                    results_wanted=body.results_wanted,
                    hours_old=body.hours_old,
                    is_remote=body.remote,
                    fetch_description=fetch_details,
                    country_indeed=body.country_indeed,
                )
                all_jobs.extend(jobs)
            except RuntimeError as exc:
                logger.error("Scraping failed for role='%s' location='%s': %s", role, location, exc)
                errors.append(f"{role} @ {location}: {exc}")

    if errors and not all_jobs:
        raise HTTPException(
            status_code=502,
            detail={"message": "All scraping attempts failed.", "errors": errors},
        )

    # Cross role/location dedup — each call to scrape() already dedups
    # internally, but the same job can surface under two different
    # search terms, so dedup again across the combined batch.
    seen: set = set()
    unique_jobs: list[dict] = []
    for job in all_jobs:
        job_id = job.get("id") or job.get("job_url")
        if job_id and job_id not in seen:
            seen.add(job_id)
            unique_jobs.append(job)

    logger.info("Returning %d unique jobs (%d errors)", len(unique_jobs), len(errors))

    return JobListResponse(
        message="Job listings fetched successfully" + (f" ({len(errors)} source(s) failed)" if errors else ""),
        total=len(unique_jobs),
        data=unique_jobs,
    )