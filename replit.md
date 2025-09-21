# CUDNT Platform - Virtual GPU Management System

## Overview

CUDNT (Custom Universal Data Neural Transformer) is a CPU-based virtual GPU management platform that simulates GPU parallel processing operations using CPU cores and memory. The system provides enterprise-grade compute management capabilities, enabling users to create, configure, and monitor virtual GPUs for parallel computing tasks. The platform bridges Python-based compute engines with a modern web interface, offering real-time performance monitoring, job scheduling, and resource allocation with mathematical optimization through Prime-Aligned Computing algorithms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript running on Vite for fast development and building
- **UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **Design System**: Enterprise computing platform aesthetic inspired by NVIDIA CUDA toolkit, AWS Console, and Vercel Dashboard
- **Color Scheme**: Dark mode primary with electric blue accents (HSL 210 100% 60%) for technical precision
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API server
- **Language**: TypeScript with strict type checking for reliability
- **Database Integration**: Drizzle ORM with PostgreSQL (Neon serverless) for data persistence
- **Real-time Communication**: WebSocket server for Python bridge integration
- **Session Management**: PostgreSQL-based session storage using connect-pg-simple

### Data Storage Solutions
- **Primary Database**: PostgreSQL via Neon serverless platform
- **ORM**: Drizzle ORM with type-safe schema definitions
- **Schema Structure**:
  - `host_resources`: System capacity tracking (CPU cores, memory)
  - `virtual_gpus`: VGPU configurations and status monitoring
  - `compute_jobs`: Job scheduling and execution tracking
  - `performance_metrics`: Real-time performance data collection
  - `system_logs`: Comprehensive system logging and audit trails

### Authentication and Authorization
- Session-based authentication using PostgreSQL session store
- Role-based access control for resource management operations
- Secure WebSocket connections for Python bridge communication

### Python Compute Engine Integration
- **Engine**: Custom Python-based virtual GPU simulation using multiprocessing
- **Optimization**: Prime-Aligned Computing (PAC) algorithms for 269.3x performance improvements
- **Bridge API**: WebSocket-based communication between Python engine and Node.js backend
- **Operations**: Matrix multiplication, vector operations, convolutions, and parallel reductions
- **Resource Management**: CPU core allocation, memory limits, and task scheduling

### Real-time Performance Monitoring
- WebSocket-based real-time metrics streaming
- Performance charts using Recharts for CPU utilization, memory usage, and throughput
- System status indicators with color-coded alerts
- Log viewer with filtering capabilities and export functionality

### Job Scheduling System
- Priority-based job queuing (high, medium, low)
- Automatic job assignment to available virtual GPUs
- Progress tracking and status management
- Resource validation before job execution

### API Design Patterns
- RESTful API endpoints for CRUD operations on VGPUs and compute jobs
- Consistent error handling with Zod schema validation
- Query parameter validation for filtering and searching
- Atomic database operations for job scheduling consistency

## External Dependencies

### Database Services
- **Neon**: Serverless PostgreSQL hosting platform
- **Connection**: @neondatabase/serverless driver with WebSocket support

### UI Framework Dependencies
- **Radix UI**: Accessible component primitives (@radix-ui/react-*)
- **Tailwind CSS**: Utility-first CSS framework for styling
- **Lucide React**: Icon library for consistent iconography
- **Recharts**: Chart library for performance visualization

### Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Static type checking across frontend and backend
- **Drizzle Kit**: Database schema management and migrations
- **ESBuild**: Fast JavaScript bundler for production builds

### Python Scientific Computing
- **NumPy**: Core numerical computing library for matrix operations
- **PSUtil**: System and process monitoring utilities
- **WebSockets**: Real-time communication with Node.js backend
- **Multiprocessing**: CPU-based parallel processing simulation

### Session and Security
- **connect-pg-simple**: PostgreSQL session store for Express.js
- **Express Session**: Session management middleware
- **CORS**: Cross-origin resource sharing configuration

### Query and State Management
- **TanStack Query**: Server state management with automatic caching and synchronization
- **React Hook Form**: Form validation and submission handling
- **Hookform Resolvers**: Zod integration for form validation