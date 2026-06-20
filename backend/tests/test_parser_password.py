from app.services.parser_service import _looks_like_password_protected_pdf


def test_password_protected_pdf_error_detection():
    assert _looks_like_password_protected_pdf(Exception("PDFDocument is encrypted"))
    assert _looks_like_password_protected_pdf(Exception("Incorrect password"))
    assert not _looks_like_password_protected_pdf(Exception("invalid pdf structure"))
