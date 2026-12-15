from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.rate import Rate, RateCreate

ROW = {'id': 'c641f54d-aa4e-44ed-a1ee-0f79800d794a', 'base': 'EUR', 'quote': 'EUR', 'mid': 0.517347, 'source': 'provider_a', 'as_of': '2026-11-12T16:22:00Z', 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'base': 'EUR', 'quote': 'EUR', 'mid': 0.517347, 'source': 'provider_a', 'as_of': '2026-11-12T16:22:00Z'}


def test_create_model_accepts_valid_payload():
    assert RateCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        RateCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.rate.get_rate", AsyncMock(return_value=None)):
        res = await client.get("/v1/rates/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.rate.get_rate", AsyncMock(return_value=Rate.model_validate(ROW))):
        res = await client.get("/v1/rates/c641f54d-aa4e-44ed-a1ee-0f79800d794a")
    assert res.status_code == 200
    assert res.json()["id"] == "c641f54d-aa4e-44ed-a1ee-0f79800d794a"
