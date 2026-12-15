from __future__ import annotations

from unittest.mock import AsyncMock, patch

import pytest

from app.models.dataset import Dataset, DatasetCreate

ROW = {'id': '2f212b3a-7eec-46d6-aa2c-8324e4773ef5', 'name': 'Name 51', 'owner_team': 'Owner team 49', 'refresh_cron': '30 6 * * 1-5', 'row_count': 81, 'status': 'fresh', 'created_at': '2026-10-02T09:14:00Z', 'updated_at': '2026-11-18T16:40:00Z'}
VALID = {'name': 'Name 51', 'owner_team': 'Owner team 49', 'refresh_cron': '30 6 * * 1-5', 'row_count': 81}


def test_create_model_accepts_valid_payload():
    assert DatasetCreate.model_validate(VALID)


def test_create_model_rejects_unknown_fields():
    with pytest.raises(ValueError):
        DatasetCreate.model_validate({**VALID, "unexpected": 1})


async def test_get_unknown_returns_404(client):
    with patch("app.repo.dataset.get_dataset", AsyncMock(return_value=None)):
        res = await client.get("/v1/datasets/00000000-0000-4000-8000-000000000000")
    assert res.status_code == 404
    assert res.json()["code"] == "not_found"


async def test_get_returns_row(client):
    with patch("app.repo.dataset.get_dataset", AsyncMock(return_value=Dataset.model_validate(ROW))):
        res = await client.get("/v1/datasets/2f212b3a-7eec-46d6-aa2c-8324e4773ef5")
    assert res.status_code == 200
    assert res.json()["id"] == "2f212b3a-7eec-46d6-aa2c-8324e4773ef5"
@pytest.mark.parametrize("current,target", [('fresh', 'stale'), ('fresh', 'failed'), ('stale', 'failed')])
def test_allowed_transitions(current, target):
    from app.models.dataset import assert_transition

    assert_transition(current, target)


@pytest.mark.parametrize("current,target", [('stale', 'fresh'), ('failed', 'fresh'), ('failed', 'stale')])
def test_rejected_transitions(current, target):
    from app.errors import DomainError
    from app.models.dataset import assert_transition

    with pytest.raises(DomainError):
        assert_transition(current, target)
