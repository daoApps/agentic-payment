from interpreter_service import interpreter_service, example_cpu_intensive_task
import time


def test_parallel_tasks():
    """测试并行任务执行"""
    print("开始测试并行任务执行...")
    
    # 定义要执行的任务
    tasks = [
        (example_cpu_intensive_task, (35,), {}),
        (example_cpu_intensive_task, (35,), {}),
        (example_cpu_intensive_task, (35,), {}),
        (example_cpu_intensive_task, (35,), {})
    ]
    
    # 测量执行时间
    start_time = time.time()
    results = interpreter_service.run_tasks(tasks)
    end_time = time.time()
    
    print(f"并行执行时间: {end_time - start_time:.2f}秒")
    print("执行结果:")
    for result in results:
        print(f"  - {result}")
    
    # 测试单任务执行
    print("\n开始测试单任务执行...")
    start_time = time.time()
    future = interpreter_service.run_task(example_cpu_intensive_task, 35)
    result = future.result()
    end_time = time.time()
    
    print(f"单任务执行时间: {end_time - start_time:.2f}秒")
    print(f"执行结果: {result}")
    
    # 关闭子解释器池
    interpreter_service.shutdown()
    print("\n测试完成，子解释器池已关闭")


if __name__ == "__main__":
    test_parallel_tasks()