#!/usr/bin/env python3
import os
import shutil
import datetime
import sys
from pathlib import Path

def backup_database(db_path: str = "agentic_pay.db", backup_dir: str = "backups"):
    """备份SQLite数据库"""
    
    # 检查数据库文件是否存在
    if not os.path.exists(db_path):
        print(f"错误: 数据库文件 {db_path} 不存在")
        return False
        
    # 创建备份目录
    os.makedirs(backup_dir, exist_ok=True)
    
    # 生成备份文件名
    timestamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_filename = f"agentic_pay_{timestamp}.db"
    backup_path = os.path.join(backup_dir, backup_filename)
    
    try:
        # 复制数据库文件
        shutil.copy2(db_path, backup_path)
        print(f"成功: 数据库已备份到 {backup_path}")
        
        # 清理旧备份（保留最近7天的备份）
        clean_old_backups(backup_dir, keep_days=7)
        
        return True
    except Exception as e:
        print(f"错误: 备份失败 - {str(e)}")
        return False

def clean_old_backups(backup_dir: str, keep_days: int = 7):
    """清理旧备份文件"""
    
    if not os.path.exists(backup_dir):
        return
        
    now = datetime.datetime.now()
    
    for filename in os.listdir(backup_dir):
        file_path = os.path.join(backup_dir, filename)
        
        if os.path.isfile(file_path) and filename.endswith('.db'):
            file_time = datetime.datetime.fromtimestamp(os.path.getmtime(file_path))
            age = (now - file_time).days
            
            if age > keep_days:
                try:
                    os.remove(file_path)
                    print(f"清理: 删除旧备份 {filename}")
                except Exception as e:
                    print(f"警告: 无法删除 {filename} - {str(e)}")

if __name__ == "__main__":
    db_path = sys.argv[1] if len(sys.argv) > 1 else "agentic_pay.db"
    backup_dir = sys.argv[2] if len(sys.argv) > 2 else "backups"
    
    success = backup_database(db_path, backup_dir)
    sys.exit(0 if success else 1)
