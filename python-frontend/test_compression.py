from compression_service import compression_service
import time
import os


def test_data_compression():
    """测试数据压缩和解压缩"""
    print("开始测试数据压缩和解压缩...")
    
    # 准备测试数据
    test_data = {
        'user_id': 1,
        'username': 'admin',
        'wallet_address': '0x1234567890123456789012345678901234567890',
        'transactions': [
            {
                'id': 1,
                'amount': 100.0,
                'recipient': '0x9876543210987654321098765432109876543210',
                'timestamp': '2023-10-01T12:00:00'
            },
            {
                'id': 2,
                'amount': 50.0,
                'recipient': '0x5555555555555555555555555555555555555555',
                'timestamp': '2023-10-02T13:30:00'
            }
        ],
        'policies': {
            'max_amount': 1000.0,
            'daily_limit': 5000.0,
            'allowed_recipients': []
        }
    }
    
    # 测试压缩
    start_time = time.time()
    compressed_data = compression_service.compress_data(test_data)
    compress_time = time.time() - start_time
    
    # 测试解压缩
    start_time = time.time()
    decompressed_data = compression_service.decompress_data(compressed_data)
    decompress_time = time.time() - start_time
    
    # 验证数据完整性
    assert decompressed_data == test_data, "数据解压后与原始数据不匹配"
    
    # 计算压缩率
    original_size = len(str(test_data).encode('utf-8'))
    compressed_size = len(compressed_data)
    compression_ratio = (1 - compressed_size / original_size) * 100
    
    print(f"原始数据大小: {original_size} 字节")
    print(f"压缩后大小: {compressed_size} 字节")
    print(f"压缩率: {compression_ratio:.2f}%")
    print(f"压缩时间: {compress_time:.4f} 秒")
    print(f"解压时间: {decompress_time:.4f} 秒")
    print("数据压缩和解压缩测试通过!")


def test_file_compression():
    """测试文件压缩和解压缩"""
    print("\n开始测试文件压缩和解压缩...")
    
    # 创建测试文件
    test_file = 'test_data.json'
    compressed_file = 'test_data.json.zst'
    decompressed_file = 'test_data_decompressed.json'
    
    # 准备测试数据
    test_data = {
        'name': 'Test User',
        'email': 'test@example.com',
        'age': 30,
        'address': '123 Main St',
        'phone': '555-1234'
    }
    
    # 写入测试文件
    import json
    with open(test_file, 'w') as f:
        json.dump(test_data, f, indent=2)
    
    # 测试文件压缩
    start_time = time.time()
    compression_service.compress_file(test_file, compressed_file)
    compress_time = time.time() - start_time
    
    # 测试文件解压缩
    start_time = time.time()
    compression_service.decompress_file(compressed_file, decompressed_file)
    decompress_time = time.time() - start_time
    
    # 验证文件完整性
    with open(decompressed_file, 'r') as f:
        decompressed_data = json.load(f)
    
    assert decompressed_data == test_data, "文件解压后与原始数据不匹配"
    
    # 计算压缩率
    original_size = os.path.getsize(test_file)
    compressed_size = os.path.getsize(compressed_file)
    compression_ratio = (1 - compressed_size / original_size) * 100
    
    print(f"原始文件大小: {original_size} 字节")
    print(f"压缩后文件大小: {compressed_size} 字节")
    print(f"压缩率: {compression_ratio:.2f}%")
    print(f"压缩时间: {compress_time:.4f} 秒")
    print(f"解压时间: {decompress_time:.4f} 秒")
    print("文件压缩和解压缩测试通过!")
    
    # 清理临时文件
    os.remove(test_file)
    os.remove(compressed_file)
    os.remove(decompressed_file)


if __name__ == "__main__":
    test_data_compression()
    test_file_compression()
    print("\n所有测试通过!")