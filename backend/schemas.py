import re
from datetime import date
from decimal import Decimal, InvalidOperation

from pydantic import BaseModel, field_validator


def normalize_phone(value: str) -> str:
    value = value.strip()
    if not re.fullmatch(r"\+?[0-9\s().-]+", value):
        raise ValueError("Enter a valid phone number.")
    digits = re.sub(r"\D", "", value)
    if not 10 <= len(digits) <= 15:
        raise ValueError("Phone number must contain 10 to 15 digits.")
    return digits


def required_text(value: str, label: str, maximum: int) -> str:
    value = value.strip()
    if not value:
        raise ValueError(f"{label} is required.")
    if len(value) > maximum:
        raise ValueError(f"{label} must be {maximum} characters or fewer.")
    return value


class SignupRequest(BaseModel):
    phone_number: str
    first_name: str
    last_name: str
    dob: str
    address_line1: str
    city: str
    state: str
    postal_code: str
    ssn: str
    email: str
    password: str
    loan_amount: str

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return normalize_phone(value)

    @field_validator("first_name")
    @classmethod
    def validate_first_name(cls, value: str) -> str:
        return required_text(value, "First name", 100)

    @field_validator("last_name")
    @classmethod
    def validate_last_name(cls, value: str) -> str:
        return required_text(value, "Last name", 100)

    @field_validator("dob")
    @classmethod
    def validate_dob(cls, value: str) -> str:
        value = value.strip()
        try:
            birth_date = date.fromisoformat(value)
        except ValueError as error:
            raise ValueError("Enter a valid date of birth.") from error
        if birth_date >= date.today():
            raise ValueError("Date of birth must be in the past.")
        return value

    @field_validator("address_line1")
    @classmethod
    def validate_address(cls, value: str) -> str:
        return required_text(value, "Street address", 200)

    @field_validator("city")
    @classmethod
    def validate_city(cls, value: str) -> str:
        return required_text(value, "City", 100)

    @field_validator("state")
    @classmethod
    def validate_state(cls, value: str) -> str:
        value = value.strip().upper()
        if not re.fullmatch(r"[A-Z]{2}", value):
            raise ValueError("Enter a two-letter state abbreviation.")
        return value

    @field_validator("postal_code")
    @classmethod
    def validate_postal_code(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"\d{5}(?:-\d{4})?", value):
            raise ValueError("Enter a 5-digit ZIP code or ZIP+4.")
        return value

    @field_validator("ssn")
    @classmethod
    def validate_ssn(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"(?:\d{9}|\d{3}-\d{2}-\d{4})", value):
            raise ValueError("Enter a 9-digit Social Security number.")
        return re.sub(r"\D", "", value)[-4:]

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        value = value.strip().lower()
        if len(value) > 254 or not re.fullmatch(
            r"[^\s@]+@[^\s@]+\.[^\s@]+", value
        ):
            raise ValueError("Enter a valid email address.")
        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if len(value) < 12:
            raise ValueError("Password must be at least 12 characters.")
        if len(value) > 128:
            raise ValueError("Password must be 128 characters or fewer.")
        return value

    @field_validator("loan_amount")
    @classmethod
    def validate_loan_amount(cls, value: str) -> str:
        value = value.strip()
        if not re.fullmatch(r"(?:\d+|\d*\.\d{1,2})", value):
            raise ValueError("Enter a valid loan amount with up to two decimal places.")
        try:
            amount = Decimal(value)
        except InvalidOperation as error:
            raise ValueError("Enter a valid loan amount.") from error
        if amount <= 0:
            raise ValueError("Loan amount must be greater than zero.")
        if amount > Decimal("1000000"):
            raise ValueError("Loan amount cannot exceed $1,000,000.")
        return f"{amount:.2f}"


class LoginRequest(BaseModel):
    phone_number: str
    password: str

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        return normalize_phone(value)

    @field_validator("password")
    @classmethod
    def validate_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Password is required.")
        if len(value) > 128:
            raise ValueError("Password must be 128 characters or fewer.")
        return value
