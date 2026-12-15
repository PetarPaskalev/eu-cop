from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.annual_statement import AnnualStatement, AnnualStatementCreate

ROW = {'id': '699d8554-b3ba-422d-836b-07c2c101c2a3', 'profile_id': 'e4761404-f1f2-4e44-8f05-35535e709705', 'tax_year': 65, 'interest_cents': 2467, 'withheld_cents': 169729, 'currency': 'EUR', 'generated_at': '2026-01-17T21:41:00Z', 'status': 'pending', 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'profile_id': 'e4761404-f1f2-4e44-8f05-35535e709705', 'tax_year': 65, 'interest_cents': 2467, 'withheld_cents': 169729, 'currency': 'EUR', 'generated_at': '2026-01-17T21:41:00Z'}


def test_create_model_accepts_valid_payload():
    assert AnnualStatementCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        AnnualStatementCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.annual_statement.get_annual_statement", AsyncMock(return_value=None)):
        res = await client.get("/v1/annual-statements/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.annual_statement.get_annual_statement", AsyncMock(return_value=AnnualStatement.model_validate(ROW))):
        res = await client.get("/v1/annual-statements/699d8554-b3ba-422d-836b-07c2c101c2a3")
    assert res.status_code == 200
    assert res.json()["id"] == "699d8554-b3ba-422d-836b-07c2c101c2a3"
@pytest.mark.parametrize("current,target", [('pending', 'generated'), ('pending', 'delivered'), ('generated', 'delivered')])
def test_allowed_transitions(current, target):
    from app.models.annual_statement import assert_transition

    assert_transition(current, target)


@pytest.mark.parametrize("current,target", [('generated', 'pending'), ('delivered', 'pending'), ('delivered', 'generated')])
def test_rejected_transitions(current, target):
    from app.errors import DomainError
    from app.models.annual_statement import assert_transition

    with pytest.raises(DomainError):
        assert_transition(current, target)
