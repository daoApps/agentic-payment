from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from typing import Optional, Callable
import hashlib
from config import settings
from security import security_manager


class CSRFState:
    """存储CSRF令牌的状态类"""
    token = None


class CSRFMiddleware(BaseHTTPMiddleware):
    """CSRF中间件，为GET请求生成令牌"""
    
    def __init__(self, app):
        super().__init__(app)
        self.token_name = "csrf_token"
        self.cookie_name = "csrf_token"
        
    async def dispatch(self, request: Request, call_next: Callable):
        if settings.CSRF_ENABLED:
            if request.method == "GET":
                csrf_token = request.cookies.get(self.cookie_name)
                if not csrf_token:
                    csrf_token = security_manager.generate_csrf_token()
                CSRFState.token = csrf_token
        
        response = await call_next(request)
        
        if settings.CSRF_ENABLED and request.method == "GET":
            if CSRFState.token:
                response.set_cookie(
                    key=self.cookie_name,
                    value=CSRFState.token,
                    httponly=settings.SESSION_COOKIE_HTTPONLY,
                    secure=settings.SESSION_COOKIE_SECURE,
                    samesite="lax",
                    max_age=3600
                )
                CSRFState.token = None
                
        return response


def get_csrf_token(request: Request) -> str:
    """从请求中获取CSRF令牌"""
    if CSRFState.token:
        return CSRFState.token
    return request.cookies.get("csrf_token", "")


def verify_csrf_token(request: Request, form_data: dict) -> bool:
    """验证CSRF令牌"""
    if not settings.CSRF_ENABLED:
        return True
        
    cookie_token = request.cookies.get("csrf_token")
    if not cookie_token:
        return False
        
    form_token = form_data.get("csrf_token")
    if not form_token:
        return False
        
    return hashlib.sha256(cookie_token.encode()).hexdigest() == \
           hashlib.sha256(form_token.encode()).hexdigest()
