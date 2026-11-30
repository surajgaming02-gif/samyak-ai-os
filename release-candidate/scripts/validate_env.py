import os
import sys
from urllib.parse import urlsplit

def validate():
    errors = []
    if os.getenv("APP_ENV") != "production":
        return errors
    for key in ("DATABASE_URL","PUBLIC_ORIGIN","SESSION_SECRET","MFA_ENCRYPTION_KEY","SMTP_HOST","SMTP_FROM","SMTP_PASSWORD","AI_BASE_URL","AI_API_KEY","AI_MODEL","KHALTI_SECRET_KEY"):
        value = os.getenv(key, "").strip()
        if not value or value.lower() in {"changeme","placeholder","secret","example"}:
            errors.append(f"{key}: missing or placeholder")
    if urlsplit(os.getenv("PUBLIC_ORIGIN","")).scheme != "https":
        errors.append("PUBLIC_ORIGIN must use HTTPS")
    if urlsplit(os.getenv("DATABASE_URL","")).scheme not in {"postgresql","postgres"}:
        errors.append("Production requires PostgreSQL")
    if os.getenv("COOKIE_SECURE","").lower() != "true":
        errors.append("COOKIE_SECURE must be true")
    if len(os.getenv("SESSION_SECRET","")) < 32:
        errors.append("SESSION_SECRET must contain at least 32 characters")
    if urlsplit(os.getenv("AI_BASE_URL","")).scheme != "https":
        errors.append("AI_BASE_URL must use HTTPS")
    return errors

if __name__ == "__main__":
    problems = validate()
    for problem in problems:
        print(problem, file=sys.stderr)
    sys.exit(bool(problems))
