from fastapi import FastAPI, Request, Depends, Form, HTTPException
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import create_engine, Column, Integer, String, Float, Text, ForeignKey, Boolean, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship
import datetime
from datetime import timezone
import random
import json
import os
from typing import Optional
from translations import translations
from networks import NETWORKS
from web3 import Web3
from csrf_protection import CSRFMiddleware, get_csrf_token
from config import settings

# 数据库配置
DATABASE_URL = "sqlite:///agentic_pay.db"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# 数据模型
class User(Base):
    __tablename__ = "user"
    id: int = Column(Integer, primary_key=True)
    username: str = Column(String(50), unique=True, nullable=False)
    password: str = Column(String(100), nullable=False)
    wallet_address: str | None = Column(String(100), nullable=True)

class PaymentReceipt(Base):
    __tablename__ = "payment_receipt"
    id: int = Column(Integer, primary_key=True)
    receipt_id: str = Column(String(100), unique=True, nullable=False)
    task_id: str = Column(String(50), nullable=False)
    agent_id: str = Column(String(50), nullable=False)
    user_id: int = Column(Integer, ForeignKey('user.id'), nullable=False)
    recipient: str = Column(String(100), nullable=False)
    amount: float = Column(Float, nullable=False)
    token: str = Column(String(100), nullable=False)
    method: str = Column(String(20), nullable=False)
    category: str = Column(String(50), nullable=False)
    session_id: str = Column(String(100), nullable=False)
    policy_hit: str = Column(Text, nullable=False)  # JSON string
    human_approval: bool = Column(Boolean, nullable=False)
    risk_level: str = Column(String(20), nullable=False)  # low, medium, high
    status: str = Column(String(20), nullable=False)  # pending, approved, rejected, completed, failed
    reason: str | None = Column(Text, nullable=True)
    timestamp = Column(DateTime, nullable=False, default=lambda: datetime.datetime.now(timezone.utc))
    completed_at: datetime.datetime | None = Column(DateTime, nullable=True)

class PaymentPolicy(Base):
    __tablename__ = "payment_policy"
    id: int = Column(Integer, primary_key=True)
    agent_id: str = Column(String(50), unique=True, nullable=False)
    max_amount: float = Column(Float, nullable=False)
    daily_limit: float = Column(Float, nullable=False)
    weekly_limit: float = Column(Float, nullable=False)
    allowed_recipients: str = Column(Text, nullable=False)  # JSON string
    allowed_tokens: str = Column(Text, nullable=False)  # JSON string
    allowed_methods: str = Column(Text, nullable=False)  # JSON string
    require_human_approval: float = Column(Float, nullable=False)
    allowed_categories: str = Column(Text, nullable=False)  # JSON string
    blocked_categories: str = Column(Text, nullable=False)  # JSON string
    expires_at: datetime.datetime = Column(DateTime, nullable=False)

class Session(Base):
    __tablename__ = "session"
    id: int = Column(Integer, primary_key=True)
    session_id: str = Column(String(100), unique=True, nullable=False)
    agent_id: str = Column(String(50), nullable=False)
    address: str = Column(String(100), nullable=False)
    max_amount: float = Column(Float, nullable=False)
    daily_limit: float = Column(Float, nullable=False)
    expires_at: datetime.datetime = Column(DateTime, nullable=False)
    allowed_recipients: str = Column(Text, nullable=False)  # JSON string
    allowed_methods: str = Column(Text, nullable=False)  # JSON string
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.datetime.now(timezone.utc))

# 创建数据库
Base.metadata.create_all(bind=engine)

# 依赖项
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# FastAPI应用
app = FastAPI()

# 添加CSRF中间件
app.add_middleware(CSRFMiddleware)

# 配置Jinja2模板
from jinja2 import Environment, FileSystemLoader
import json

def fromjson(value):
    try:
        return json.loads(value)
    except:
        return []

env = Environment(loader=FileSystemLoader("templates"), auto_reload=True, cache_size=0)
env.filters['fromjson'] = fromjson

# 添加url_for函数到Jinja2环境
def url_for(name: str, **path_params):
    # 简单的URL映射
    url_map = {
        'dashboard': '/',
        'history': '/history',
        'policies': '/policies',
        'sessions': '/sessions',
        'settings': '/settings',
        'logout': '/logout',
        'revoke_session': '/revoke_session/{session_id}'
    }
    
    if name in url_map:
        path = url_map[name]
        for key, value in path_params.items():
            path = path.replace(f"{{{key}}}", str(value))
        return path
    return "/"

env.globals["url_for"] = url_for

def get_translations(request: Request):
    lang = request.cookies.get('lang', 'en')
    if lang not in translations:
        lang = 'en'
    return translations[lang], lang

def render_template(template_name: str, context: dict = None):
    if context is None:
        context = {}
    # 只有当context中没有current_user时，才从request中获取
    if 'current_user' not in context and 'request' in context:
        # 从context中获取db，如果没有则创建一个
        db = context.get('db')
        if not db:
            db = SessionLocal()
            try:
                user = get_current_user(context['request'], db)
                context['current_user'] = user
            finally:
                db.close()
        else:
            user = get_current_user(context['request'], db)
            context['current_user'] = user
    # 添加datetime到上下文
    context['datetime'] = datetime
    # 确保current_user存在
    if 'current_user' not in context:
        context['current_user'] = None
    # 添加翻译到上下文
    if 'request' in context:
        trans, lang = get_translations(context['request'])
        context['t'] = trans
        context['current_lang'] = lang
    # 添加CSRF令牌到上下文
    if 'request' in context:
        context['csrf_token'] = get_csrf_token(context['request'])
    # 移除调试信息
    template = env.get_template(template_name)
    return HTMLResponse(content=template.render(**context))

# 工具函数
def get_current_user(request: Request, db: Session):
    user_id = request.cookies.get("user_id")
    if not user_id:
        return None
    # 直接从数据库获取用户信息，避免多进程会话数据不同步的问题
    # 这里我们简单地使用session_id作为用户ID查询
    # 在实际生产环境中，应该使用更安全的会话管理机制
    user = db.query(User).filter_by(id=int(user_id) if user_id.isdigit() else 0).first()
    return user

# 路由
@app.get("/login", response_class=HTMLResponse)
def login_page(request: Request):
    return render_template("login.html", {"request": request})

@app.post("/login")
def login(
    request: Request,
    username: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter_by(username=username, password=password).first()
    if not user:
        return render_template("login.html", {"request": request, "error": "Invalid username or password"})
    
    # 使用用户ID作为会话ID，这样可以直接从数据库查询用户信息
    user_id = str(user.id)
    
    response = RedirectResponse(url="/", status_code=303)
    response.set_cookie(key="user_id", value=user_id)
    return response

@app.get("/logout")
def logout(request: Request):
    user_id = request.cookies.get("user_id")
    if user_id in session_data:
        del session_data[user_id]
    response = RedirectResponse(url="/login", status_code=303)
    response.delete_cookie(key="user_id")
    return response

@app.get("/", response_class=HTMLResponse)
def dashboard(
    request: Request,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    # 计算统计数据
    receipts = db.query(PaymentReceipt).filter_by(user_id=user.id).all()
    total_spent = sum(r.amount for r in receipts if r.status == 'completed')
    daily_spent = sum(r.amount for r in receipts if r.status == 'completed' and 
                      r.timestamp.date() == datetime.date.today())
    pending_approvals = len([r for r in receipts if r.status == 'pending'])
    active_sessions = len([s for s in db.query(Session).all() if s.expires_at > datetime.datetime.now(timezone.utc)])
    
    # 模拟图表数据
    chart_data = [
        {'day': 'Mon', 'amount': 1.2},
        {'day': 'Tue', 'amount': 0.8},
        {'day': 'Wed', 'amount': 2.1},
        {'day': 'Thu', 'amount': 1.5},
        {'day': 'Fri', 'amount': 0.5},
        {'day': 'Sat', 'amount': 0.3},
        {'day': 'Sun', 'amount': 1.8},
    ]
    
    return render_template("dashboard.html", {
        "request": request,
        "current_user": user,
        "total_spent": total_spent,
        "daily_spent": daily_spent,
        "pending_approvals": pending_approvals,
        "active_sessions": active_sessions,
        "chart_data": chart_data
    })

@app.get("/history", response_class=HTMLResponse)
def history(
    request: Request,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    receipts = db.query(PaymentReceipt).filter_by(user_id=user.id).order_by(PaymentReceipt.timestamp.desc()).all()
    return render_template("history.html", {"request": request, "current_user": user, "receipts": receipts})

@app.get("/policies", response_class=HTMLResponse)
def policies_page(
    request: Request,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    policies = db.query(PaymentPolicy).all()
    return render_template("policies.html", {"request": request, "current_user": user, "policies": policies})

@app.post("/policies")
def create_policy(
    request: Request,
    agent_id: str = Form(...),
    max_amount: float = Form(...),
    daily_limit: float = Form(...),
    weekly_limit: float = Form(...),
    require_human_approval: float = Form(...),
    allowed_categories: str = Form(...),
    blocked_categories: str = Form(...),
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    # 检查是否已存在
    existing = db.query(PaymentPolicy).filter_by(agent_id=agent_id).first()
    if existing:
        existing.max_amount = max_amount
        existing.daily_limit = daily_limit
        existing.weekly_limit = weekly_limit
        existing.require_human_approval = require_human_approval
        existing.allowed_categories = json.dumps([c.strip() for c in allowed_categories.split(',')])
        existing.blocked_categories = json.dumps([c.strip() for c in blocked_categories.split(',')])
    else:
        policy = PaymentPolicy(
            agent_id=agent_id,
            max_amount=max_amount,
            daily_limit=daily_limit,
            weekly_limit=weekly_limit,
            allowed_recipients=json.dumps([]),
            allowed_tokens=json.dumps(['0x0000000000000000000000000000000000000000']),
            allowed_methods=json.dumps(['0x00000000']),
            require_human_approval=require_human_approval,
            allowed_categories=json.dumps([c.strip() for c in allowed_categories.split(',')]),
            blocked_categories=json.dumps([c.strip() for c in blocked_categories.split(',')]),
            expires_at=datetime.datetime.now(timezone.utc) + datetime.timedelta(days=7)
        )
        db.add(policy)
    db.commit()
    
    return RedirectResponse(url="/policies", status_code=303)

@app.get("/sessions", response_class=HTMLResponse)
def sessions_page(
    request: Request,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    all_sessions = db.query(Session).all()
    return render_template("sessions.html", {
        "request": request,
        "current_user": user,
        "sessions": all_sessions,
        "now": datetime.datetime.now(timezone.utc)
    })

@app.post("/sessions")
def create_session(
    request: Request,
    agent_id: str = Form(...),
    max_amount: float = Form(...),
    daily_limit: float = Form(...),
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    # 生成随机地址
    address = '0x' + ''.join(random.choices('0123456789abcdef', k=40))
    session_id = f'session_{datetime.datetime.now(timezone.utc).timestamp()}'
    
    session = Session(
        session_id=session_id,
        agent_id=agent_id,
        address=address,
        max_amount=max_amount,
        daily_limit=daily_limit,
        expires_at=datetime.datetime.now(timezone.utc) + datetime.timedelta(days=1),
        allowed_recipients=json.dumps([]),
        allowed_methods=json.dumps(['0x00000000'])
    )
    db.add(session)
    db.commit()
    
    return RedirectResponse(url="/sessions", status_code=303)

@app.get("/revoke_session/{session_id}")
def revoke_session(
    request: Request,
    session_id: str,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    session = db.query(Session).filter_by(session_id=session_id).first()
    if session:
        db.delete(session)
        db.commit()
    
    return RedirectResponse(url="/sessions", status_code=303)

@app.get("/settings", response_class=HTMLResponse)
def settings_page(
    request: Request,
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    # 获取当前网络设置
    current_network = request.cookies.get("network", "monad_testnet")
    current_network_name = NETWORKS.get(current_network, {}).get("name", "Monad Testnet")
    
    return render_template("settings.html", {
        "request": request, 
        "current_user": user,
        "current_network": current_network,
        "current_network_name": current_network_name
    })

@app.get("/set-lang/{lang}")
def set_lang(request: Request, lang: str):
    # 获取当前页面的URL
    referer = request.headers.get('referer')
    # 验证语言
    if lang not in ['en', 'zh']:
        lang = 'en'
    # 如果没有referer或者referer是错误页面，则重定向到登录页面
    if not referer or 'chrome-error' in referer:
        redirect_url = '/login'
    else:
        # 解析referer，确保我们重定向到相同的路径
        from urllib.parse import urlparse
        parsed = urlparse(referer)
        redirect_url = parsed.path or '/login'
    # 重定向并设置cookie
    response = RedirectResponse(url=redirect_url, status_code=303)
    response.set_cookie(key='lang', value=lang, max_age=31536000)  # 1年
    return response

@app.post("/settings")
def update_settings(
    request: Request,
    connect_wallet: Optional[str] = Form(None),
    disconnect_wallet: Optional[str] = Form(None),
    set_network: Optional[str] = Form(None),
    network: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):
    user = get_current_user(request, db)
    if not user:
        return RedirectResponse(url="/login", status_code=303)
    
    db_user = db.query(User).filter_by(id=user.id).first()
    
    # 处理网络设置
    if set_network and network:
        # 验证网络是否存在
        if network in NETWORKS:
            response = RedirectResponse(url="/settings", status_code=303)
            response.set_cookie(key='network', value=network, max_age=31536000)  # 1年
            return response
    
    # 处理钱包连接
    if connect_wallet:
        # 模拟连接钱包（实际项目中会使用web3连接真实钱包）
        address = '0x' + ''.join(random.choices('0123456789abcdef', k=40))
        db_user.wallet_address = address
        db.commit()
    elif disconnect_wallet:
        db_user.wallet_address = None
        db.commit()
    
    return RedirectResponse(url="/settings", status_code=303)

# 初始化默认用户
with SessionLocal() as db:
    if not db.query(User).filter_by(username='admin').first():
        admin = User(username='admin', password='admin123')
        db.add(admin)
        db.commit()

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)