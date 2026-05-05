"""
history.py — Experiment history router.
Authenticated users can view, export, and delete their cracking history.
"""
import csv
import io
import json
import logging
from typing import Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse, JSONResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.experiment import Experiment
from app.routers.auth import get_current_user

logger = logging.getLogger("playground.history")
router = APIRouter(prefix="/history", tags=["History"])


@router.get("")
def get_history(
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Return the current user's last N crack experiments."""
    experiments = (
        db.query(Experiment)
        .filter(Experiment.user_id == current_user.id)
        .order_by(Experiment.created_at.desc())
        .limit(limit)
        .all()
    )
    return [_serialize(exp) for exp in experiments]


@router.delete("/{experiment_id}", status_code=204)
def delete_experiment(
    experiment_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Delete a single experiment from history."""
    exp = (
        db.query(Experiment)
        .filter(Experiment.id == experiment_id, Experiment.user_id == current_user.id)
        .first()
    )
    if exp:
        db.delete(exp)
        db.commit()


@router.get("/export/json")
def export_json(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Export all experiments as a JSON file download."""
    experiments = (
        db.query(Experiment)
        .filter(Experiment.user_id == current_user.id)
        .order_by(Experiment.created_at.desc())
        .all()
    )
    data = [_serialize(exp) for exp in experiments]
    content = json.dumps(data, indent=2, default=str)
    return StreamingResponse(
        io.StringIO(content),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=experiments.json"},
    )


@router.get("/export/csv")
def export_csv(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    """Export all experiments as a CSV file download."""
    experiments = (
        db.query(Experiment)
        .filter(Experiment.user_id == current_user.id)
        .order_by(Experiment.created_at.desc())
        .all()
    )

    output = io.StringIO()
    writer = csv.DictWriter(
        output,
        fieldnames=["id", "attack_type", "algorithm", "hash_value",
                    "found", "result_password", "attempts", "time_taken_ms", "created_at"],
    )
    writer.writeheader()
    for exp in experiments:
        writer.writerow(_serialize(exp))

    output.seek(0)
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=experiments.csv"},
    )


def _serialize(exp: Experiment) -> dict:
    return {
        "id": exp.id,
        "attack_type": exp.attack_type,
        "algorithm": exp.algorithm,
        "hash_value": exp.hash_value[:20] + "..." if len(exp.hash_value) > 20 else exp.hash_value,
        "found": exp.found,
        "result_password": exp.result_password,
        "attempts": exp.attempts,
        "time_taken_ms": exp.time_taken_ms,
        "created_at": exp.created_at.isoformat() if exp.created_at else None,
    }
