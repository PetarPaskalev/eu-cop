from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.rule import Rule, RuleCreate

ROW = {'id': '757dd9cd-0851-4e91-bef1-88122554d53e', 'code': 'card.shipped', 'description': 'Follow-up planned for next business day.', 'expression': 'Escalated to second line, see linked ticket.', 'enabled': False, 'version': 49, 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'code': 'card.shipped', 'description': 'Follow-up planned for next business day.', 'expression': 'Escalated to second line, see linked ticket.', 'enabled': False, 'version': 49}


def test_create_model_accepts_valid_payload():
    assert RuleCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        RuleCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.rule.get_rule", AsyncMock(return_value=None)):
        res = await client.get("/v1/rules/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.rule.get_rule", AsyncMock(return_value=Rule.model_validate(ROW))):
        res = await client.get("/v1/rules/757dd9cd-0851-4e91-bef1-88122554d53e")
    assert res.status_code == 200
    assert res.json()["id"] == "757dd9cd-0851-4e91-bef1-88122554d53e"
