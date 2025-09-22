"""
CUDNT Bridge API
Interface between Python engine and Node.js backend
Handles communication, job scheduling, and resource management
"""

import json
import asyncio
import websockets
import threading
import time
import logging
from typing import Dict, List, Optional, Any, Callable
from dataclasses import dataclass, asdict
try:
    from .vgpu_engine import VirtualGPUEngine, ComputeTask, VGPUStatus
    from .cudnt_operations import CUDNTOperations
    from .wallace_transform import WallaceEngine
except ImportError:
    # Fallback for direct execution
    from vgpu_engine import VirtualGPUEngine, ComputeTask, VGPUStatus
    from cudnt_operations import CUDNTOperations
    from wallace_transform import WallaceEngine
import numpy as np

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

@dataclass
class BridgeConfig:
    backend_host: str = "localhost"
    backend_port: int = 3000
    websocket_url: str = None
    bridge_path: str = "/ws"
    max_reconnect_attempts: int = 10
    reconnect_delay: float = 5.0
    heartbeat_interval: float = 30.0

class CUDNTBridge:
    """
    Bridge between Python CUDNT engine and Node.js backend
    Handles VGPU management, job execution, and real-time communication
    """
    
    def __init__(self, config: BridgeConfig = None):
        self.config = config or BridgeConfig()
        if not self.config.websocket_url:
            self.config.websocket_url = f"ws://{self.config.backend_host}:{self.config.backend_port}{self.config.bridge_path}"
        
        # VGPU management
        self.vgpus: Dict[str, VirtualGPUEngine] = {}
        self.vgpu_configs: Dict[str, Dict[str, Any]] = {}
        self.vgpu_lock = threading.Lock()  # Thread safety
        
        # Wallace Transform engine
        self.wallace_engine = WallaceEngine(dimension=64)
        
        # Communication
        self.websocket: Optional[websockets.WebSocketServerProtocol] = None
        self.is_connected = False
        self.is_running = False
        
        # Background tasks
        self.heartbeat_task: Optional[asyncio.Task] = None
        self.status_update_task: Optional[asyncio.Task] = None
        
        # Event callbacks
        self.on_job_complete: Optional[Callable] = None
        self.on_vgpu_status_change: Optional[Callable] = None
        self.on_error: Optional[Callable] = None
        
        # Performance tracking
        self.jobs_completed = 0
        self.total_compute_time = 0.0
        self.start_time = time.time()
    
    async def start(self):
        """Start the CUDNT bridge and connect to backend"""
        self.is_running = True
        logger.info("Starting CUDNT Bridge...")
        
        # Start connection loop
        connection_task = asyncio.create_task(self._connection_loop())
        
        # Start background tasks
        self.heartbeat_task = asyncio.create_task(self._heartbeat_loop())
        self.status_update_task = asyncio.create_task(self._status_update_loop())
        
        # Wait for initial connection
        await connection_task
        
        logger.info("CUDNT Bridge started successfully")
    
    async def stop(self):
        """Stop the CUDNT bridge and cleanup resources"""
        self.is_running = False
        logger.info("Stopping CUDNT Bridge...")
        
        # Stop all VGPUs
        for vgpu_id in list(self.vgpus.keys()):
            await self.stop_vgpu(vgpu_id)
        
        # Cancel background tasks
        if self.heartbeat_task:
            self.heartbeat_task.cancel()
        if self.status_update_task:
            self.status_update_task.cancel()
        
        # Close WebSocket connection
        if self.websocket:
            await self.websocket.close()
        
        logger.info("CUDNT Bridge stopped")
    
    async def create_vgpu(self, vgpu_id: str, config: Dict[str, Any]) -> bool:
        """Create a new virtual GPU"""
        try:
            assigned_cores = config.get("assigned_cores", 2)
            memory_limit = config.get("memory_limit", 1024 * 1024 * 1024)  # 1GB default
            
            vgpu = VirtualGPUEngine(vgpu_id, assigned_cores, memory_limit)
            self.vgpus[vgpu_id] = vgpu
            self.vgpu_configs[vgpu_id] = config
            
            logger.info(f"Created VGPU {vgpu_id} with {assigned_cores} cores and {memory_limit} bytes memory")
            
            # Notify backend
            await self._send_message({
                "type": "vgpu_created",
                "vgpu_id": vgpu_id,
                "config": config,
                "timestamp": time.time()
            })
            
            return True
            
        except Exception as e:
            logger.error(f"Error creating VGPU {vgpu_id}: {e}")
            await self._send_error(f"Failed to create VGPU {vgpu_id}: {str(e)}")
            return False
    
    async def start_vgpu(self, vgpu_id: str) -> bool:
        """Start a virtual GPU"""
        if vgpu_id not in self.vgpus:
            await self._send_error(f"VGPU {vgpu_id} not found")
            return False
        
        try:
            vgpu = self.vgpus[vgpu_id]
            success = vgpu.start()
            
            if success:
                logger.info(f"Started VGPU {vgpu_id}")
                await self._send_message({
                    "type": "vgpu_started",
                    "vgpu_id": vgpu_id,
                    "status": vgpu.get_status(),
                    "timestamp": time.time()
                })
            
            return success
            
        except Exception as e:
            logger.error(f"Error starting VGPU {vgpu_id}: {e}")
            await self._send_error(f"Failed to start VGPU {vgpu_id}: {str(e)}")
            return False
    
    async def stop_vgpu(self, vgpu_id: str) -> bool:
        """Stop a virtual GPU"""
        if vgpu_id not in self.vgpus:
            await self._send_error(f"VGPU {vgpu_id} not found")
            return False
        
        try:
            vgpu = self.vgpus[vgpu_id]
            success = vgpu.stop()
            
            if success:
                logger.info(f"Stopped VGPU {vgpu_id}")
                await self._send_message({
                    "type": "vgpu_stopped",
                    "vgpu_id": vgpu_id,
                    "status": vgpu.get_status(),
                    "timestamp": time.time()
                })
            
            return success
            
        except Exception as e:
            logger.error(f"Error stopping VGPU {vgpu_id}: {e}")
            await self._send_error(f"Failed to stop VGPU {vgpu_id}: {str(e)}")
            return False
    
    async def delete_vgpu(self, vgpu_id: str) -> bool:
        """Delete a virtual GPU"""
        if vgpu_id not in self.vgpus:
            return False
        
        try:
            # Stop VGPU first
            await self.stop_vgpu(vgpu_id)
            
            # Remove from tracking
            del self.vgpus[vgpu_id]
            del self.vgpu_configs[vgpu_id]
            
            logger.info(f"Deleted VGPU {vgpu_id}")
            await self._send_message({
                "type": "vgpu_deleted",
                "vgpu_id": vgpu_id,
                "timestamp": time.time()
            })
            
            return True
            
        except Exception as e:
            logger.error(f"Error deleting VGPU {vgpu_id}: {e}")
            await self._send_error(f"Failed to delete VGPU {vgpu_id}: {str(e)}")
            return False
    
    async def submit_job(self, job_data: Dict[str, Any]) -> bool:
        """Submit a compute job to a VGPU"""
        try:
            vgpu_id = job_data.get("vgpu_id")
            if not vgpu_id or vgpu_id not in self.vgpus:
                await self._send_error(f"Invalid VGPU ID: {vgpu_id}")
                return False
            
            vgpu = self.vgpus[vgpu_id]
            
            # Create compute task
            task = ComputeTask(
                task_id=job_data["id"],  # Changed from job_data["job_id"]
                operation_type=job_data["operation_type"],
                data=job_data["data"],
                priority=job_data.get("priority", "medium"),
                estimated_duration=job_data.get("estimated_duration", 1.0)
            )

            # Submit to VGPU
            success = vgpu.submit_task(task)

            if success:
                logger.info(f"Submitted job {task.task_id} to VGPU {vgpu_id}")
                await self._send_message({
                    "type": "job_submitted",
                    "job_id": task.task_id,
                    "vgpu_id": vgpu_id,
                    "timestamp": time.time()
                })

                # Start task execution in background
                asyncio.create_task(self._execute_job(vgpu, task))
            else:
                await self._send_error(f"Failed to submit job {task.task_id} to VGPU {vgpu_id}")

            return success
            
        except Exception as e:
            logger.error(f"Error submitting job: {e}")
            await self._send_error(f"Failed to submit job: {str(e)}")
            return False

    async def _execute_job(self, vgpu: VirtualGPUEngine, task: ComputeTask):
        """Execute a job and send progress updates"""
        try:
            logger.info(f"Starting execution of job {task.task_id}")

            # Execute the task (this will run the real computation)
            result = await vgpu.execute_task_async(task)

            # Send completion message back to server
            await self._send_message({
                "type": "job_completed",
                "job_id": task.task_id,
                "result": str(result)[:100] + "..." if len(str(result)) > 100 else str(result),  # Truncate large results
                "timestamp": time.time()
            })

            logger.info(f"Job {task.task_id} completed successfully")

        except Exception as e:
            logger.error(f"Job {task.task_id} failed: {e}")
            await self._send_message({
                "type": "job_failed",
                "job_id": task.task_id,
                "error": str(e),
                "timestamp": time.time()
            })

    def get_system_status(self) -> Dict[str, Any]:
        """Get comprehensive system status"""
        total_cores = sum(vgpu.assigned_cores for vgpu in self.vgpus.values())
        active_cores = sum(vgpu.assigned_cores for vgpu in self.vgpus.values() 
                          if vgpu.status == VGPUStatus.ACTIVE)
        
        total_memory = sum(vgpu.memory_limit for vgpu in self.vgpus.values())
        used_memory = sum(vgpu.current_memory_usage for vgpu in self.vgpus.values())
        
        avg_utilization = 0.0
        if self.vgpus:
            avg_utilization = sum(vgpu.current_utilization for vgpu in self.vgpus.values()) / len(self.vgpus)
        
        uptime = time.time() - self.start_time
        
        return {
            "bridge_status": "running" if self.is_running else "stopped",
            "connection_status": "connected" if self.is_connected else "disconnected",
            "total_vgpus": len(self.vgpus),
            "active_vgpus": sum(1 for vgpu in self.vgpus.values() if vgpu.status == VGPUStatus.ACTIVE),
            "total_cores": total_cores,
            "active_cores": active_cores,
            "total_memory": total_memory,
            "used_memory": used_memory,
            "avg_utilization": avg_utilization,
            "jobs_completed": self.jobs_completed,
            "total_compute_time": self.total_compute_time,
            "uptime": uptime,
            "vgpu_details": {vgpu_id: vgpu.get_status() for vgpu_id, vgpu in self.vgpus.items()},
            "timestamp": time.time()
        }

    async def _connection_loop(self):
        """Maintain WebSocket connection to backend"""
        reconnect_attempts = 0

        while self.is_running and reconnect_attempts < self.config.max_reconnect_attempts:
            try:
                logger.info(f"Connecting to backend at {self.config.websocket_url}...")

                async with websockets.connect(self.config.websocket_url) as websocket:
                    self.websocket = websocket
                    self.is_connected = True
                    reconnect_attempts = 0

                    logger.info("Connected to backend")

                    # Send initial registration
                    await self._send_message({
                        "type": "bridge_registration",
                        "bridge_id": "cudnt_bridge",
                        "capabilities": {
                            "max_vgpus": 10,
                            "supported_operations": [
                                "vector_add", "vector_multiply", "matrix_multiply",
                                "convolution", "reduce_sum", "reduce_max",
                                "monte_carlo", "mandelbrot", "fft", "sort"
                            ]
                        },
                        "timestamp": time.time()
                    })

                    # Listen for messages
                    async for message in websocket:
                        await self._handle_message(json.loads(message))

            except (websockets.exceptions.ConnectionClosed,
                   websockets.exceptions.InvalidURI,
                   ConnectionRefusedError) as e:
                self.is_connected = False
                reconnect_attempts += 1

                logger.warning(f"Connection failed (attempt {reconnect_attempts}): {e}")

                if reconnect_attempts < self.config.max_reconnect_attempts:
                    await asyncio.sleep(self.config.reconnect_delay)

            except Exception as e:
                logger.error(f"Unexpected connection error: {e}")
                self.is_connected = False
                break

        if reconnect_attempts >= self.config.max_reconnect_attempts:
            logger.error("Max reconnection attempts reached. Giving up.")

    async def _handle_message(self, message: Dict[str, Any]):
        """Handle incoming messages from backend"""
        try:
            msg_type = message.get("type")

            if msg_type == "create_vgpu":
                await self.create_vgpu(message["vgpu_id"], message["config"])
            elif msg_type == "start_vgpu":
                await self.start_vgpu(message["vgpu_id"])
            elif msg_type == "stop_vgpu":
                await self.stop_vgpu(message["vgpu_id"])
            elif msg_type == "delete_vgpu":
                await self.delete_vgpu(message["vgpu_id"])
            elif msg_type == "submit_job":
                await self.submit_job(message["job_data"])
            elif msg_type == "get_status":
                status = self.get_system_status()
                await self._send_message({
                    "type": "status_response",
                    "data": status,
                    "request_id": message.get("request_id")
                })
            elif msg_type == "ping":
                await self._send_message({"type": "pong", "timestamp": time.time()})
            elif msg_type == "system-status":
                # Server is sending system status updates - just acknowledge
                logger.debug(f"Received system status: {message.get('data', {})}")
            elif msg_type == "error":
                # Server is sending error messages
                logger.warning(f"Server error: {message.get('message', 'Unknown error')}")
            elif msg_type == "job-progress-update":
                # Server is sending job progress updates
                logger.debug(f"Job progress update: {message.get('data', {})}")
            elif msg_type == "system-metrics-update":
                # Server is sending system metrics updates
                logger.debug(f"System metrics update: {message.get('data', {})}")
            elif msg_type == "registration_ack":
                # Server acknowledged our registration
                logger.info(f"Bridge registration acknowledged: {message.get('message', 'OK')}")
            else:
                logger.warning(f"Unknown message type: {msg_type}")

        except Exception as e:
            logger.error(f"Error handling message: {e}")
            await self._send_error(f"Message handling error: {str(e)}")

    async def _send_message(self, message: Dict[str, Any]):
        """Send message to backend"""
        if self.websocket and self.is_connected:
            try:
                await self.websocket.send(json.dumps(message))
            except Exception as e:
                logger.error(f"Error sending message: {e}")
                self.is_connected = False

    async def _send_error(self, error_message: str):
        """Send error message to backend"""
        await self._send_message({
            "type": "error",
            "message": error_message,
            "timestamp": time.time()
        })

    async def _heartbeat_loop(self):
        """Send periodic heartbeat to backend"""
        while self.is_running:
            if self.is_connected:
                await self._send_message({
                    "type": "heartbeat",
                    "bridge_id": "cudnt_bridge",
                    "timestamp": time.time()
                })

            await asyncio.sleep(self.config.heartbeat_interval)

    async def _status_update_loop(self):
        """Send periodic status updates to backend"""
        while self.is_running:
            if self.is_connected and self.vgpus:
                status = self.get_system_status()
                await self._send_message({
                    "type": "status_update",
                    "data": status
                })

            await asyncio.sleep(10.0)  # Update every 10 seconds


# CLI interface for running the bridge standalone
if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="CUDNT Bridge")
    parser.add_argument("--host", default="localhost", help="Backend host")
    parser.add_argument("--port", type=int, default=5000, help="Backend port")
    parser.add_argument("--log-level", default="INFO", help="Log level")

    args = parser.parse_args()

    # Configure logging
    logging.basicConfig(
        level=getattr(logging, args.log_level.upper()),
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )

    # Create and run bridge
    config = BridgeConfig(backend_host=args.host, backend_port=args.port)
    bridge = CUDNTBridge(config)

    async def main():
        try:
            await bridge.start()
            # Keep running until interrupted
            while bridge.is_running:
                await asyncio.sleep(1)
        except KeyboardInterrupt:
            logger.info("Received interrupt signal")
        finally:
            await bridge.stop()

    asyncio.run(main())