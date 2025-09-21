#!/usr/bin/env python3
"""
CUDNT Bridge Startup Script
Starts the Python bridge to connect with the Node.js backend
"""

import asyncio
import logging
import signal
import sys
import os
from pathlib import Path

# Add the current directory to Python path
sys.path.insert(0, str(Path(__file__).parent))

from bridge_api import CUDNTBridge, BridgeConfig

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler('cudnt_bridge.log')
    ]
)

logger = logging.getLogger(__name__)

async def main():
    """Main entry point for the CUDNT bridge"""
    
    # Configuration from environment variables or defaults
    config = BridgeConfig(
        backend_host=os.getenv('CUDNT_BACKEND_HOST', 'localhost'),
        backend_port=int(os.getenv('CUDNT_BACKEND_PORT', '5000')),
        max_reconnect_attempts=int(os.getenv('CUDNT_MAX_RECONNECTS', '10')),
        reconnect_delay=float(os.getenv('CUDNT_RECONNECT_DELAY', '5.0')),
        heartbeat_interval=float(os.getenv('CUDNT_HEARTBEAT_INTERVAL', '30.0'))
    )
    
    # Create bridge instance
    bridge = CUDNTBridge(config)
    
    # Setup signal handlers for graceful shutdown
    def signal_handler(signum, frame):
        logger.info(f"Received signal {signum}, initiating shutdown...")
        asyncio.create_task(bridge.stop())
    
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    try:
        logger.info("Starting CUDNT Bridge...")
        logger.info(f"Connecting to backend at {config.backend_host}:{config.backend_port}")
        
        # Start the bridge
        await bridge.start()
        
        logger.info("CUDNT Bridge is running. Press Ctrl+C to stop.")
        
        # Keep running until shutdown
        while bridge.is_running:
            await asyncio.sleep(1)
            
    except KeyboardInterrupt:
        logger.info("Received keyboard interrupt")
    except Exception as e:
        logger.error(f"Unexpected error: {e}")
        raise
    finally:
        logger.info("Shutting down CUDNT Bridge...")
        await bridge.stop()
        logger.info("CUDNT Bridge shutdown complete")

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        logger.info("Bridge interrupted by user")
    except Exception as e:
        logger.error(f"Bridge failed to start: {e}")
        sys.exit(1)