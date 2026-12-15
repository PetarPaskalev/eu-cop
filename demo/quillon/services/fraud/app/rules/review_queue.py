"""Real-time card fraud rules.

The model only *flags*: a flagged authorisation is approved as usual (or soft-declined by the issuer's
own 3DS step-up), and the case goes to the analyst queue. Analysts decide whether to block the card,
call the customer or close the alert. Nothing here blocks a card or account automatically.
"""
from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from app.models.alerts import Alert, AlertStatus
from app.repo.alerts import AlertRepo
from app.scoring import gbm_score

FLAG_THRESHOLD = 0.82


@dataclass(frozen=True)
class Authorisation:
    card_id: str
    amount_eur: float
    mcc: str
    merchant_country: str
    channel: str  # ecom | pos | atm
    device_fingerprint: str | None
    at: datetime


def evaluate(auth: Authorisation, repo: AlertRepo) -> Alert | None:
    score = gbm_score(auth)
    if score < FLAG_THRESHOLD:
        return None
    alert = Alert(
        card_id=auth.card_id,
        score=score,
        reason_codes=_reasons(auth),
        status=AlertStatus.PENDING_ANALYST,  # human review; no automatic block
        created_at=datetime.now(timezone.utc),
    )
    repo.insert(alert)
    return alert


def _reasons(auth: Authorisation) -> list[str]:
    reasons = []
    if auth.channel == "ecom" and auth.device_fingerprint is None:
        reasons.append("NO_DEVICE")
    if auth.amount_eur > 1500:
        reasons.append("HIGH_AMOUNT")
    if auth.mcc in {"6051", "4829", "7995"}:
        reasons.append("RISKY_MCC")
    return reasons
