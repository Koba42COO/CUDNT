# CUDNT Python Engine

Custom Universal Data Neural Transformer (CUDNT) - Python implementation for CPU-based virtual GPU simulation.

## Overview

The CUDNT Python Engine provides a CPU-based simulation of GPU parallel processing operations. It creates virtual GPUs using CPU cores and memory, enabling CUDA-like operations without requiring actual GPU hardware.

## Features

- **Virtual GPU Simulation**: Create multiple VGPUs with dedicated CPU cores and memory
- **Parallel Operations**: Vector operations, matrix multiplication, convolution, reduction operations
- **Real-time Monitoring**: Performance metrics, resource utilization tracking
- **Bridge API**: WebSocket communication with Node.js backend
- **Resource Management**: Memory limits, CPU core allocation, task scheduling

## Installation

1. Install Python dependencies:
```bash
cd python_engine
pip install -r requirements.txt
```

2. Start the CUDNT bridge:
```bash
python start_bridge.py
```

## Configuration

Set environment variables to configure the bridge:

- `CUDNT_BACKEND_HOST`: Backend host (default: localhost)
- `CUDNT_BACKEND_PORT`: Backend port (default: 5000)
- `CUDNT_MAX_RECONNECTS`: Max reconnection attempts (default: 10)
- `CUDNT_RECONNECT_DELAY`: Delay between reconnects in seconds (default: 5.0)
- `CUDNT_HEARTBEAT_INTERVAL`: Heartbeat interval in seconds (default: 30.0)

## Supported Operations

### Basic Operations
- `vector_add`: Parallel vector addition
- `vector_multiply`: Element-wise vector multiplication
- `matrix_multiply`: Parallel matrix multiplication with block decomposition
- `convolution`: 2D convolution operation
- `reduce_sum`: Parallel sum reduction
- `reduce_max`: Parallel maximum reduction

### Advanced Operations
- `monte_carlo`: Monte Carlo Pi estimation
- `mandelbrot`: Mandelbrot set computation
- `fft`: Fast Fourier Transform
- `sort`: Parallel merge sort

## Architecture

```
┌─────────────────┐    WebSocket    ┌──────────────────┐
│   Node.js       │◄────────────────►│  Python Bridge  │
│   Backend       │                 │  (bridge_api.py) │
└─────────────────┘                 └──────────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │ VGPU Engine      │
                                    │ (vgpu_engine.py) │
                                    └──────────────────┘
                                              │
                                              ▼
                                    ┌──────────────────┐
                                    │ CUDNT Operations │
                                    │(cudnt_operations)│
                                    └──────────────────┘
```

## Usage Example

```python
from vgpu_engine import VirtualGPUEngine, ComputeTask
from cudnt_operations import CUDNTOperations
import numpy as np

# Create a VGPU with 4 cores and 1GB memory
vgpu = VirtualGPUEngine("vgpu_1", assigned_cores=4, memory_limit=1024*1024*1024)

# Start the VGPU
vgpu.start()

# Create compute task
task = ComputeTask(
    task_id="test_task",
    operation_type="vector_add",
    data={
        "a": np.array([1, 2, 3, 4, 5]),
        "b": np.array([5, 4, 3, 2, 1])
    },
    priority="high",
    estimated_duration=0.1
)

# Submit task
success = vgpu.submit_task(task)

# Get metrics
metrics = vgpu.get_metrics()
print(f"Utilization: {metrics.utilization}%")
print(f"Memory used: {metrics.memory_used} bytes")
print(f"Operations/sec: {metrics.operations_per_sec}")
```

## Performance Characteristics

- **Parallel Efficiency**: Scales with available CPU cores
- **Memory Management**: Automatic allocation and cleanup
- **Task Scheduling**: Priority-based queue management
- **Resource Monitoring**: Real-time utilization tracking

## Integration with CUDA Replacement Platform

The Python engine integrates seamlessly with the main CUDA replacement platform:

1. **WebSocket Communication**: Real-time bidirectional communication
2. **Job Scheduling**: Receives jobs from the backend scheduler
3. **Resource Reporting**: Reports VGPU status and metrics
4. **Event Broadcasting**: Notifies backend of job completion and status changes

## Logging

Logs are written to both console and `cudnt_bridge.log` file with configurable log levels.

## Error Handling

- Automatic reconnection to backend with exponential backoff
- Graceful degradation on resource constraints
- Comprehensive error reporting and recovery