from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Form, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.config import get_settings
from app.database import get_db
from app.models import User
from app.schemas import StatementResponse
from app.services.statement_service import StatementService

router = APIRouter(prefix="/statements", tags=["Bank Statements"])
settings = get_settings()


@router.post("/upload", response_model=StatementResponse)
def upload_statement(
    file: UploadFile = File(...),
    pdf_password: str | None = Form(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> StatementResponse:
    result = StatementService(db).upload_statement(
        user_id=current_user.id,
        file=file,
        max_size_bytes=settings.max_upload_size_bytes,
        pdf_password=pdf_password.strip() if pdf_password else None,
    )
    statement = result["statement"]
    return StatementResponse(
        id=statement.id,
        file_name=statement.file_name,
        file_type=statement.file_type,
        uploaded_at=statement.uploaded_at,
        status=statement.status,
        transaction_count=result["transactions_imported"],
        learned_category_count=result["learned_category_count"],
        bank_name=statement.bank_name,
        download_url=result["download_url"],
    )


@router.delete("/all")
def reset_statements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return StatementService(db).reset_user_data(current_user.id)


@router.get("/{statement_id}/download")
def download_statement(
    statement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    file_bytes, file_name, content_type = StatementService(db).download_statement(current_user.id, statement_id)
    safe_name = quote(file_name)
    return Response(
        content=file_bytes,
        media_type=content_type,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{safe_name}"},
    )


@router.delete("/{statement_id}")
def delete_statement(
    statement_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return StatementService(db).delete_statement(current_user.id, statement_id)


@router.get("", response_model=list[StatementResponse])
def list_statements(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[StatementResponse]:
    items = StatementService(db).list_statements(current_user.id)
    return [
        StatementResponse(
            id=item["statement"].id,
            file_name=item["statement"].file_name,
            file_type=item["statement"].file_type,
            uploaded_at=item["statement"].uploaded_at,
            status=item["statement"].status,
            transaction_count=item["transaction_count"],
            bank_name=item["statement"].bank_name,
            download_url=item["download_url"],
        )
        for item in items
    ]
