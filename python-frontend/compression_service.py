from compression.zstd import compress, decompress, ZstdFile
import json
from typing import Optional, Union, Any


class CompressionService:
    """压缩服务类，用于优化数据存储"""
    
    def __init__(self, compression_level: int = 3):
        """初始化压缩服务
        
        Args:
            compression_level: 压缩级别，默认为3
        """
        self.compression_level = compression_level
    
    def compress_data(self, data: Any) -> bytes:
        """压缩数据
        
        Args:
            data: 要压缩的数据，可以是任何可序列化的对象
            
        Returns:
            压缩后的字节数据
        """
        # 先将数据序列化为JSON字符串
        json_data = json.dumps(data).encode('utf-8')
        # 然后压缩
        return compress(json_data, level=self.compression_level)
    
    def decompress_data(self, compressed_data: bytes) -> Any:
        """解压缩数据
        
        Args:
            compressed_data: 压缩后的字节数据
            
        Returns:
            解压缩并反序列化后的数据
        """
        # 先解压缩
        json_data = decompress(compressed_data)
        # 然后反序列化为Python对象
        return json.loads(json_data.decode('utf-8'))
    
    def compress_file(self, input_file: str, output_file: str) -> None:
        """压缩文件
        
        Args:
            input_file: 输入文件路径
            output_file: 输出文件路径
        """
        with open(input_file, 'rb') as f_in:
            with ZstdFile(output_file, 'wb', level=self.compression_level) as f_out:
                f_out.write(f_in.read())
    
    def decompress_file(self, input_file: str, output_file: str) -> None:
        """解压缩文件
        
        Args:
            input_file: 输入文件路径
            output_file: 输出文件路径
        """
        with ZstdFile(input_file, 'rb') as f_in:
            with open(output_file, 'wb') as f_out:
                f_out.write(f_in.read())


# 单例模式
compression_service = CompressionService(compression_level=5)