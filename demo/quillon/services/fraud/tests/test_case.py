from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.case import Case, CaseCreate

ROW = {'id': 'c704f343-18bd-4e30-9b19-8cddb7253685', 'alert_id': 'bb4e2c91-27bd-4088-a38e-8dc4aae38378', 'opened_by': '36b1cacb-63db-4cb1-b533-6b8d66607208', 'summary': 'Follow-up planned for next business day.', 'status': 'open', 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'alert_id': 'bb4e2c91-27bd-4088-a38e-8dc4aae38378', 'opened_by': '36b1cacb-63db-4cb1-b533-6b8d66607208', 'summary': 'Follow-up planned for next business day.'}


def test_create_model_accepts_valid_payload():
    assert CaseCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        CaseCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.case.get_case", AsyncMock(return_value=None)):
        res = await client.get("/v1/cases/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.case.get_case", AsyncMock(return_value=Case.model_validate(ROW))):
        res = await client.get("/v1/cases/c704f343-18bd-4e30-9b19-8cddb7253685")
    assert res.status_code == 200
    assert res.json()["id"] == "c704f343-18bd-4e30-9b19-8cddb7253685"
@pytest.mark.parametrize("current,target", [('open', 'pending_info'), ('open', 'closed'), ('pending_info', 'closed')])
def test_allowed_transitions(current, target):
    from app.models.case import assert_transition

    assert_transition(current, target)


@pytest.mark.parametrize("current,target", [('pending_info', 'open'), ('closed', 'open'), ('closed', 'pending_info')])
def test_rejected_transitions(current, target):
    from app.errors import DomainError
    from app.models.case import assert_transition

    with pytest.raises(DomainError):
        assert_transition(current, target)
