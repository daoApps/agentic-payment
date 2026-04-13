from __future__ import annotations
from passlib.context import CryptContext
from typing import Optional
import secrets
import string


class SecurityManager:
    """安全管理类，负责密码加密和验证"""
    
    def __init__(self):
        self.pwd_context = CryptContext(
            schemes=["bcrypt"],
            deprecated="auto"
        )
        
    def hash_password(self, password: str) -> str:
        """加密密码"""
        return self.pwd_context.hash(password)
        
    def verify_password(self, plain_password: str, hashed_password: str) -> bool:
        """验证密码"""
        return self.pwd_context.verify(plain_password, hashed_password)
        
    def generate_secret_key(self, length: int = 32) -> str:
        """生成随机密钥"""
        alphabet = string.ascii_letters + string.digits + string.punctuation
        return ''.join(secrets.choice(alphabet) for _ in range(length))
        
    def generate_session_id(self) -> str:
        """生成会话ID"""
        token = secrets.token_urlsafe(32)
        template = f"session_{token}"
        return template
        
    def generate_csrf_token(self) -> str:
        """生成CSRF令牌"""
        token = secrets.token_urlsafe(32)
        template = f"csrf_{token}"
        return template


security_manager = SecurityManager()
