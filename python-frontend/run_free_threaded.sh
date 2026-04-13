#!/bin/bash

# 启用自由线程模式运行应用
export PYTHON_GIL=0

# 运行FastAPI应用
python main.py