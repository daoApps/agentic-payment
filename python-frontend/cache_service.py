from __future__ import annotations
from functools import wraps
from typing import Any, Callable, Optional
import time
import hashlib
import json


class CacheService:
    """简单的内存缓存服务"""
    
    def __init__(self, default_ttl: int = 300):
        self.cache: dict = {}
        self.default_ttl = default_ttl
        
    def get(self, key: str) -> Optional[Any]:
        """获取缓存值"""
        if key not in self.cache:
            return None
            
        item = self.cache[key]
        if time.time() > item['expires']:
            del self.cache[key]
            return None
            
        return item['value']
        
    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        """设置缓存值"""
        ttl = ttl or self.default_ttl
        self.cache[key] = {
            'value': value,
            'expires': time.time() + ttl
        }
        
    def delete(self, key: str) -> None:
        """删除缓存"""
        if key in self.cache:
            del self.cache[key]
            
    def clear(self) -> None:
        """清空所有缓存"""
        self.cache.clear()
        
    def delete_pattern(self, pattern: str) -> None:
        """删除匹配模式的缓存"""
        keys_to_delete = [k for k in self.cache.keys() if pattern in k]
        for key in keys_to_delete:
            del self.cache[key]
            
    def cached(self, ttl: Optional[int] = None):
        """缓存装饰器"""
        def decorator(func: Callable) -> Callable:
            @wraps(func)
            def wrapper(*args, **kwargs) -> Any:
                key = self._generate_key(func.__name__, args, kwargs)
                cached_value = self.get(key)
                
                if cached_value is not None:
                    return cached_value
                    
                result = func(*args, **kwargs)
                self.set(key, result, ttl)
                return result
                
            return wrapper
        return decorator
        
    def _generate_key(self, func_name: str, args: tuple, kwargs: dict) -> str:
        """生成缓存键"""
        key_data = f"{func_name}:{str(args)}:{str(kwargs)}"
        return hashlib.md5(key_data.encode()).hexdigest()


cache_service = CacheService(default_ttl=300)
