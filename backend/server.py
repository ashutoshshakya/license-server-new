from fastapi import FastAPI, APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from enum import Enum
import secrets
import string

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ.get('JWT_SECRET', 'your-secret-key-change-in-production')
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
REFRESH_TOKEN_EXPIRE_DAYS = 7

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Enums
class UserRole(str, Enum):
    USER = "user"
    ADMIN = "admin"

class LicenseStatus(str, Enum):
    PENDING = "pending"
    ACTIVE = "active"
    EXPIRED = "expired"
    CANCELLED = "cancelled"
    REJECTED = "rejected"
    TRIAL = "trial"
    TRIAL_EXPIRED = "trial_expired"

class PlanType(str, Enum):
    STANDARD = "Standard"
    PRO = "Pro"
    ENTERPRISE = "Enterprise"

class BillingCycle(str, Enum):
    MONTHLY = "monthly"
    YEARLY = "yearly"

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    password_hash: str
    company_name: Optional[str] = None
    role: UserRole = UserRole.USER
    email_verified: bool = False
    is_locked: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    confirm_password: str
    company_name: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    company_name: Optional[str]
    role: str
    email_verified: bool
    is_locked: bool
    created_at: datetime

class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserResponse

class Plan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: PlanType
    description: str
    features: List[str]
    price_monthly: float
    price_yearly: float
    max_devices: int
    max_seats: int
    trial_days: int
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class License(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    plan_id: str
    license_key: str
    status: LicenseStatus
    is_trial: bool = False
    billing_cycle: BillingCycle
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    auto_renew: bool = False
    notes: Optional[str] = None
    rejection_reason: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LicenseRequest(BaseModel):
    plan_id: str
    billing_cycle: BillingCycle
    is_trial: bool = False
    notes: Optional[str] = None

class LicenseResponse(BaseModel):
    id: str
    user_id: str
    plan_id: str
    plan_name: Optional[str] = None
    license_key: str
    status: str
    is_trial: bool
    billing_cycle: str
    start_date: Optional[datetime]
    end_date: Optional[datetime]
    auto_renew: bool
    notes: Optional[str]
    rejection_reason: Optional[str]
    devices_count: int = 0
    max_devices: int = 0
    created_at: datetime

class LicenseActivation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    license_id: str
    device_id: str
    machine_id: Optional[str] = None
    ip_address: Optional[str] = None
    activated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    deactivated_at: Optional[datetime] = None

class ActivationRequest(BaseModel):
    license_key: str
    device_id: str
    machine_id: Optional[str] = None

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    type: str
    title: str
    message: str
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    license_id: str
    plan_id: str
    amount: float
    currency: str = "USD"
    provider: str = "Mock"
    provider_payment_id: str
    status: str = "success"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

def generate_license_key() -> str:
    """Generate a unique license key in format XXXX-XXXX-XXXX-XXXX"""
    chars = string.ascii_uppercase + string.digits
    parts = []
    for _ in range(4):
        part = ''.join(secrets.choice(chars) for _ in range(4))
        parts.append(part)
    return '-'.join(parts)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        if user.get("is_locked", False):
            raise HTTPException(status_code=403, detail="Account is locked")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(current_user: dict = Depends(get_current_user)) -> dict:
    if current_user.get("role") != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user

async def send_email(to: str, subject: str, body: str):
    """Mock email sending - logs to console"""
    logger.info(f"\n{'='*50}\nMOCK EMAIL\nTo: {to}\nSubject: {subject}\nBody:\n{body}\n{'='*50}\n")

async def create_notification(user_id: str, type: str, title: str, message: str):
    """Create a notification for a user"""
    notification = Notification(
        user_id=user_id,
        type=type,
        title=title,
        message=message
    )
    doc = notification.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.notifications.insert_one(doc)

# Auth Routes
@api_router.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, background_tasks: BackgroundTasks):
    if user_data.password != user_data.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        name=user_data.name,
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        company_name=user_data.company_name
    )
    
    doc = user.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.users.insert_one(doc)
    
    # Mock email verification
    background_tasks.add_task(
        send_email,
        user.email,
        "Welcome to License Management System",
        f"Hi {user.name},\n\nWelcome! Please verify your email by clicking the link below:\n\n[Verification Link - Mock]\n\nThanks!"
    )
    
    return UserResponse(**user.model_dump())

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user.get("is_locked", False):
        raise HTTPException(status_code=403, detail="Account is locked")
    
    access_token = create_access_token({"sub": user["id"]})
    refresh_token = create_refresh_token({"sub": user["id"]})
    
    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserResponse(**user)
    )

@api_router.post("/auth/verify-email")
async def verify_email(token: str):
    # Mock email verification
    return {"message": "Email verified successfully (mock)"}

@api_router.post("/auth/forgot-password")
async def forgot_password(email: EmailStr, background_tasks: BackgroundTasks):
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if user:
        background_tasks.add_task(
            send_email,
            email,
            "Password Reset Request",
            f"Hi {user['name']},\n\nClick the link below to reset your password:\n\n[Reset Link - Mock]\n\nThanks!"
        )
    return {"message": "If the email exists, a reset link has been sent"}

@api_router.post("/auth/reset-password")
async def reset_password(token: str, new_password: str, confirm_password: str):
    if new_password != confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")
    # Mock password reset
    return {"message": "Password reset successful (mock)"}

# User Routes
@api_router.get("/users/me", response_model=UserResponse)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

@api_router.put("/users/me", response_model=UserResponse)
async def update_profile(name: Optional[str] = None, company_name: Optional[str] = None, current_user: dict = Depends(get_current_user)):
    update_data = {"updated_at": datetime.now(timezone.utc).isoformat()}
    if name:
        update_data["name"] = name
    if company_name:
        update_data["company_name"] = company_name
    
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    updated_user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    return UserResponse(**updated_user)

@api_router.post("/users/me/change-password")
async def change_password(current_password: str, new_password: str, current_user: dict = Depends(get_current_user)):
    if not verify_password(current_password, current_user["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")
    
    await db.users.update_one(
        {"id": current_user["id"]},
        {"$set": {"password_hash": hash_password(new_password)}}
    )
    return {"message": "Password changed successfully"}

# Plan Routes
@api_router.get("/plans", response_model=List[Plan])
async def get_plans():
    plans = await db.plans.find({"is_active": True}, {"_id": 0}).to_list(100)
    for plan in plans:
        if isinstance(plan['created_at'], str):
            plan['created_at'] = datetime.fromisoformat(plan['created_at'])
    return plans

@api_router.get("/plans/{plan_id}", response_model=Plan)
async def get_plan(plan_id: str):
    plan = await db.plans.find_one({"id": plan_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if isinstance(plan['created_at'], str):
        plan['created_at'] = datetime.fromisoformat(plan['created_at'])
    return Plan(**plan)

# License Routes
@api_router.post("/licenses/request", response_model=LicenseResponse)
async def request_license(license_req: LicenseRequest, background_tasks: BackgroundTasks, current_user: dict = Depends(get_current_user)):
    plan = await db.plans.find_one({"id": license_req.plan_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    # Check if user already has an active trial for this plan
    if license_req.is_trial:
        existing_trial = await db.licenses.find_one({
            "user_id": current_user["id"],
            "plan_id": license_req.plan_id,
            "is_trial": True
        }, {"_id": 0})
        if existing_trial:
            raise HTTPException(status_code=400, detail="You have already used your free trial for this plan")
    
    license_key = generate_license_key()
    status = LicenseStatus.TRIAL if license_req.is_trial else LicenseStatus.PENDING
    
    license_data = License(
        user_id=current_user["id"],
        plan_id=license_req.plan_id,
        license_key=license_key,
        status=status,
        is_trial=license_req.is_trial,
        billing_cycle=license_req.billing_cycle,
        notes=license_req.notes
    )
    
    if license_req.is_trial:
        license_data.start_date = datetime.now(timezone.utc)
        license_data.end_date = datetime.now(timezone.utc) + timedelta(days=plan["trial_days"])
    
    doc = license_data.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    if doc['start_date']:
        doc['start_date'] = doc['start_date'].isoformat()
    if doc['end_date']:
        doc['end_date'] = doc['end_date'].isoformat()
    
    await db.licenses.insert_one(doc)
    
    # Create notification
    await create_notification(
        current_user["id"],
        "license_request",
        "License Request Submitted",
        f"Your license request for {plan['name']} plan has been submitted and is pending approval."
    )
    
    # Send email
    background_tasks.add_task(
        send_email,
        current_user["email"],
        "License Request Received",
        f"Hi {current_user['name']},\n\nYour license request for {plan['name']} plan has been received.\n\nLicense Key: {license_key}\nStatus: {'Trial' if license_req.is_trial else 'Pending Approval'}\n\nThanks!"
    )
    
    return LicenseResponse(
        **license_data.model_dump(),
        plan_name=plan["name"],
        devices_count=0,
        max_devices=plan["max_devices"]
    )

@api_router.get("/licenses/my", response_model=List[LicenseResponse])
async def get_my_licenses(current_user: dict = Depends(get_current_user)):
    licenses = await db.licenses.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    result = []
    for lic in licenses:
        # Get plan info
        plan = await db.plans.find_one({"id": lic["plan_id"]}, {"_id": 0})
        
        # Get device count
        devices_count = await db.license_activations.count_documents({
            "license_id": lic["id"],
            "deactivated_at": None
        })
        
        # Convert datetime strings
        if isinstance(lic.get('created_at'), str):
            lic['created_at'] = datetime.fromisoformat(lic['created_at'])
        if isinstance(lic.get('start_date'), str):
            lic['start_date'] = datetime.fromisoformat(lic['start_date'])
        if isinstance(lic.get('end_date'), str):
            lic['end_date'] = datetime.fromisoformat(lic['end_date'])
        
        result.append(LicenseResponse(
            **lic,
            plan_name=plan["name"] if plan else "Unknown",
            devices_count=devices_count,
            max_devices=plan["max_devices"] if plan else 0
        ))
    
    return result

@api_router.get("/licenses/{license_id}", response_model=LicenseResponse)
async def get_license(license_id: str, current_user: dict = Depends(get_current_user)):
    license_data = await db.licenses.find_one({"id": license_id}, {"_id": 0})
    if not license_data:
        raise HTTPException(status_code=404, detail="License not found")
    
    # Check ownership unless admin
    if current_user["role"] != UserRole.ADMIN and license_data["user_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    plan = await db.plans.find_one({"id": license_data["plan_id"]}, {"_id": 0})
    devices_count = await db.license_activations.count_documents({
        "license_id": license_id,
        "deactivated_at": None
    })
    
    if isinstance(license_data.get('created_at'), str):
        license_data['created_at'] = datetime.fromisoformat(license_data['created_at'])
    if isinstance(license_data.get('start_date'), str):
        license_data['start_date'] = datetime.fromisoformat(license_data['start_date'])
    if isinstance(license_data.get('end_date'), str):
        license_data['end_date'] = datetime.fromisoformat(license_data['end_date'])
    
    return LicenseResponse(
        **license_data,
        plan_name=plan["name"] if plan else "Unknown",
        devices_count=devices_count,
        max_devices=plan["max_devices"] if plan else 0
    )

@api_router.post("/licenses/activate")
async def activate_license(activation: ActivationRequest):
    license_data = await db.licenses.find_one({"license_key": activation.license_key}, {"_id": 0})
    if not license_data:
        raise HTTPException(status_code=404, detail="License not found")
    
    if license_data["status"] not in [LicenseStatus.ACTIVE, LicenseStatus.TRIAL]:
        raise HTTPException(status_code=400, detail=f"License is {license_data['status']}")
    
    # Check expiry
    if license_data.get("end_date"):
        end_date = datetime.fromisoformat(license_data["end_date"]) if isinstance(license_data["end_date"], str) else license_data["end_date"]
        if end_date < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="License has expired")
    
    # Check device limit
    plan = await db.plans.find_one({"id": license_data["plan_id"]}, {"_id": 0})
    active_devices = await db.license_activations.count_documents({
        "license_id": license_data["id"],
        "deactivated_at": None
    })
    
    # Check if device already activated
    existing = await db.license_activations.find_one({
        "license_id": license_data["id"],
        "device_id": activation.device_id,
        "deactivated_at": None
    }, {"_id": 0})
    
    if existing:
        return {"message": "Device already activated", "license_id": license_data["id"]}
    
    if active_devices >= plan["max_devices"]:
        raise HTTPException(status_code=400, detail="Maximum device limit reached")
    
    # Create activation
    activation_data = LicenseActivation(
        license_id=license_data["id"],
        device_id=activation.device_id,
        machine_id=activation.machine_id
    )
    
    doc = activation_data.model_dump()
    doc['activated_at'] = doc['activated_at'].isoformat()
    await db.license_activations.insert_one(doc)
    
    return {"message": "License activated successfully", "license_id": license_data["id"]}

# Notification Routes
@api_router.get("/notifications/my", response_model=List[Notification])
async def get_my_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for notif in notifications:
        if isinstance(notif['created_at'], str):
            notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user["id"]},
        {"$set": {"is_read": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Notification marked as read"}

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    count = await db.notifications.count_documents({
        "user_id": current_user["id"],
        "is_read": False
    })
    return {"count": count}

# Payment Routes
@api_router.get("/payments/my", response_model=List[Payment])
async def get_my_payments(current_user: dict = Depends(get_current_user)):
    payments = await db.payments.find(
        {"user_id": current_user["id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for payment in payments:
        if isinstance(payment['created_at'], str):
            payment['created_at'] = datetime.fromisoformat(payment['created_at'])
    
    return payments

# Admin Routes
@api_router.get("/admin/dashboard")
async def admin_dashboard(admin: dict = Depends(require_admin)):
    total_users = await db.users.count_documents({})
    active_licenses = await db.licenses.count_documents({"status": LicenseStatus.ACTIVE})
    expired_licenses = await db.licenses.count_documents({"status": LicenseStatus.EXPIRED})
    active_trials = await db.licenses.count_documents({"status": LicenseStatus.TRIAL})
    
    # Monthly revenue (mock)
    total_revenue = await db.payments.count_documents({}) * 99  # Mock calculation
    
    return {
        "total_users": total_users,
        "active_licenses": active_licenses,
        "expired_licenses": expired_licenses,
        "active_trials": active_trials,
        "monthly_revenue": total_revenue
    }

@api_router.get("/admin/users", response_model=List[UserResponse])
async def admin_get_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    for user in users:
        if isinstance(user['created_at'], str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return [UserResponse(**user) for user in users]

@api_router.get("/admin/users/{user_id}", response_model=UserResponse)
async def admin_get_user(user_id: str, admin: dict = Depends(require_admin)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if isinstance(user['created_at'], str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return UserResponse(**user)

@api_router.put("/admin/users/{user_id}/lock")
async def admin_lock_user(user_id: str, lock: bool, admin: dict = Depends(require_admin)):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_locked": lock}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": f"User {'locked' if lock else 'unlocked'} successfully"}

@api_router.get("/admin/licenses", response_model=List[LicenseResponse])
async def admin_get_licenses(admin: dict = Depends(require_admin)):
    licenses = await db.licenses.find({}, {"_id": 0}).to_list(1000)
    
    result = []
    for lic in licenses:
        plan = await db.plans.find_one({"id": lic["plan_id"]}, {"_id": 0})
        devices_count = await db.license_activations.count_documents({
            "license_id": lic["id"],
            "deactivated_at": None
        })
        
        if isinstance(lic.get('created_at'), str):
            lic['created_at'] = datetime.fromisoformat(lic['created_at'])
        if isinstance(lic.get('start_date'), str):
            lic['start_date'] = datetime.fromisoformat(lic['start_date'])
        if isinstance(lic.get('end_date'), str):
            lic['end_date'] = datetime.fromisoformat(lic['end_date'])
        
        result.append(LicenseResponse(
            **lic,
            plan_name=plan["name"] if plan else "Unknown",
            devices_count=devices_count,
            max_devices=plan["max_devices"] if plan else 0
        ))
    
    return result

@api_router.put("/admin/licenses/{license_id}/approve")
async def admin_approve_license(license_id: str, background_tasks: BackgroundTasks, admin: dict = Depends(require_admin)):
    license_data = await db.licenses.find_one({"id": license_id}, {"_id": 0})
    if not license_data:
        raise HTTPException(status_code=404, detail="License not found")
    
    if license_data["status"] != LicenseStatus.PENDING:
        raise HTTPException(status_code=400, detail="Only pending licenses can be approved")
    
    plan = await db.plans.find_one({"id": license_data["plan_id"]}, {"_id": 0})
    start_date = datetime.now(timezone.utc)
    
    # Calculate end date based on billing cycle
    if license_data["billing_cycle"] == BillingCycle.MONTHLY:
        end_date = start_date + timedelta(days=30)
    else:
        end_date = start_date + timedelta(days=365)
    
    await db.licenses.update_one(
        {"id": license_id},
        {"$set": {
            "status": LicenseStatus.ACTIVE,
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Create mock payment
    amount = plan["price_monthly"] if license_data["billing_cycle"] == BillingCycle.MONTHLY else plan["price_yearly"]
    payment = Payment(
        user_id=license_data["user_id"],
        license_id=license_id,
        plan_id=license_data["plan_id"],
        amount=amount,
        provider_payment_id=f"mock_{uuid.uuid4().hex[:16]}"
    )
    payment_doc = payment.model_dump()
    payment_doc['created_at'] = payment_doc['created_at'].isoformat()
    await db.payments.insert_one(payment_doc)
    
    # Get user
    user = await db.users.find_one({"id": license_data["user_id"]}, {"_id": 0})
    
    # Create notification
    await create_notification(
        license_data["user_id"],
        "license_approved",
        "License Approved",
        f"Your license for {plan['name']} plan has been approved and is now active!"
    )
    
    # Send email
    background_tasks.add_task(
        send_email,
        user["email"],
        "License Approved",
        f"Hi {user['name']},\n\nGreat news! Your license has been approved.\n\nLicense Key: {license_data['license_key']}\nPlan: {plan['name']}\nValid until: {end_date.strftime('%Y-%m-%d')}\n\nThanks!"
    )
    
    return {"message": "License approved successfully"}

@api_router.put("/admin/licenses/{license_id}/reject")
async def admin_reject_license(license_id: str, reason: str, background_tasks: BackgroundTasks, admin: dict = Depends(require_admin)):
    license_data = await db.licenses.find_one({"id": license_id}, {"_id": 0})
    if not license_data:
        raise HTTPException(status_code=404, detail="License not found")
    
    await db.licenses.update_one(
        {"id": license_id},
        {"$set": {
            "status": LicenseStatus.REJECTED,
            "rejection_reason": reason,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    # Get user and plan
    user = await db.users.find_one({"id": license_data["user_id"]}, {"_id": 0})
    plan = await db.plans.find_one({"id": license_data["plan_id"]}, {"_id": 0})
    
    # Create notification
    await create_notification(
        license_data["user_id"],
        "license_rejected",
        "License Request Rejected",
        f"Your license request for {plan['name']} plan was rejected. Reason: {reason}"
    )
    
    # Send email
    background_tasks.add_task(
        send_email,
        user["email"],
        "License Request Rejected",
        f"Hi {user['name']},\n\nYour license request for {plan['name']} plan was rejected.\n\nReason: {reason}\n\nThanks!"
    )
    
    return {"message": "License rejected successfully"}

@api_router.post("/admin/plans", response_model=Plan)
async def admin_create_plan(plan_data: Dict[str, Any], admin: dict = Depends(require_admin)):
    plan = Plan(**plan_data)
    doc = plan.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await db.plans.insert_one(doc)
    return plan

@api_router.put("/admin/plans/{plan_id}", response_model=Plan)
async def admin_update_plan(plan_id: str, plan_data: Dict[str, Any], admin: dict = Depends(require_admin)):
    await db.plans.update_one(
        {"id": plan_id},
        {"$set": plan_data}
    )
    updated_plan = await db.plans.find_one({"id": plan_id}, {"_id": 0})
    if not updated_plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    if isinstance(updated_plan['created_at'], str):
        updated_plan['created_at'] = datetime.fromisoformat(updated_plan['created_at'])
    return Plan(**updated_plan)

# Initialize default data
@app.on_event("startup")
async def startup_event():
    # Create default plans if they don't exist
    existing_plans = await db.plans.count_documents({})
    if existing_plans == 0:
        default_plans = [
            Plan(
                name=PlanType.STANDARD,
                description="Perfect for individuals and small teams",
                features=["Up to 3 devices", "Email support", "Basic analytics", "7-day trial"],
                price_monthly=29.99,
                price_yearly=299.99,
                max_devices=3,
                max_seats=5,
                trial_days=7
            ),
            Plan(
                name=PlanType.PRO,
                description="For growing businesses",
                features=["Up to 10 devices", "Priority support", "Advanced analytics", "API access", "14-day trial"],
                price_monthly=79.99,
                price_yearly=799.99,
                max_devices=10,
                max_seats=20,
                trial_days=14
            ),
            Plan(
                name=PlanType.ENTERPRISE,
                description="For large organizations",
                features=["Unlimited devices", "24/7 support", "Custom analytics", "API access", "Dedicated account manager", "14-day trial"],
                price_monthly=199.99,
                price_yearly=1999.99,
                max_devices=100,
                max_seats=100,
                trial_days=14
            )
        ]
        for plan in default_plans:
            doc = plan.model_dump()
            doc['created_at'] = doc['created_at'].isoformat()
            await db.plans.insert_one(doc)
        logger.info("Default plans created")
    
    # Create default admin user if doesn't exist
    admin_exists = await db.users.find_one({"email": "admin@licenseflow.com"}, {"_id": 0})
    if not admin_exists:
        admin_user = User(
            name="Admin",
            email="admin@licenseflow.com",
            password_hash=hash_password("admin123"),
            role=UserRole.ADMIN,
            email_verified=True
        )
        doc = admin_user.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.users.insert_one(doc)
        logger.info("Default admin user created: admin@licenseflow.com / admin123")

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()