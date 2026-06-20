import logging
import smtplib
from email.message import EmailMessage

from app.config import get_settings

logger = logging.getLogger(__name__)


def send_password_reset_email(to_email: str, reset_url: str) -> bool:
    settings = get_settings()

    if not settings.smtp_host:
        logger.info("Password reset link for %s: %s", to_email, reset_url)
        return False

    message = EmailMessage()
    message["Subject"] = "Reset your FinAI Tracker password"
    message["From"] = settings.smtp_from_email
    message["To"] = to_email
    message.set_content(
        f"Reset your password using this link (expires in {settings.password_reset_expire_minutes} minutes):\n\n"
        f"{reset_url}\n\n"
        "If you did not request this, you can ignore this email."
    )

    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as server:
            if settings.smtp_use_tls:
                server.starttls()
            if settings.smtp_user and settings.smtp_password:
                server.login(settings.smtp_user, settings.smtp_password)
            server.send_message(message)
        logger.info("Password reset email sent to %s", to_email)
        return True
    except Exception:
        logger.exception("Failed to send password reset email to %s", to_email)
        return False
