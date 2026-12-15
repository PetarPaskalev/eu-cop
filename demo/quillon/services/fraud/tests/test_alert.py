from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.alert import Alert, AlertCreate

ROW = {'id': '450a787f-e917-4b78-869b-8738efa161aa', 'transaction_id': '7b33a5d0-a6f6-4f35-ad0a-9eab3814ec2b', 'rule_id': 'ed70114e-d8a1-4f9b-9fc0-ef071faf668f', 'severity': 'medium', 'raised_at': '2026-09-11T17:42:00Z', 'analyst_id': None, 'status': 'open', 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'transaction_id': '7b33a5d0-a6f6-4f35-ad0a-9eab3814ec2b', 'rule_id': 'ed70114e-d8a1-4f9b-9fc0-ef071faf668f', 'severity': 'medium', 'raised_at': '2026-09-11T17:42:00Z', 'analyst_id': None}


def test_create_model_accepts_valid_payload():
    assert AlertCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        AlertCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.alert.get_alert", AsyncMock(return_value=None)):
        res = await client.get("/v1/alerts/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.alert.get_alert", AsyncMock(return_value=Alert.model_validate(ROW))):
        res = await client.get("/v1/alerts/450a787f-e917-4b78-869b-8738efa161aa")
    assert res.status_code == 200
    assert res.json()["id"] == "450a787f-e917-4b78-869b-8738efa161aa"
@pytest.mark.parametrize("current,target", [('open', 'investigating'), ('open', 'dismissed'), ('open', 'escalated'), ('investigating', 'dismissed')])
def test_allowed_transitions(current, target):
    from app.models.alert import assert_transition

    assert_transition(current, target)


@pytest.mark.parametrize("current,target", [('investigating', 'open'), ('dismissed', 'open'), ('dismissed', 'investigating'), ('dismissed', 'escalated')])
def test_rejected_transitions(current, target):
    from app.errors import DomainError
    from app.models.alert import assert_transition

    with pytest.raises(DomainError):
        assert_transition(current, target)
