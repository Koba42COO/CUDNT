# CUDNT Platform Design Guidelines

## Design Approach
**Reference-Based Approach** - Drawing inspiration from enterprise computing platforms like NVIDIA CUDA toolkit dashboard, AWS Console, and modern developer tools like Vercel Dashboard and Linear. This reflects the technical, performance-critical nature of parallel computing management.

## Core Design Principles
- **Performance Transparency**: Real-time metrics and status must be immediately visible
- **Technical Precision**: Data-dense interfaces optimized for developer workflows
- **Resource Clarity**: Clear visual hierarchy for compute allocation and utilization

## Color Palette

### Dark Mode (Primary)
- **Background**: 220 15% 8% (deep slate)
- **Surface**: 220 15% 12% (elevated panels)
- **Primary**: 210 100% 60% (electric blue - computing/tech association)
- **Success**: 142 76% 36% (vibrant green for active virtual GPUs)
- **Warning**: 38 92% 50% (amber for resource constraints)
- **Critical**: 0 84% 60% (red for errors/failures)

### Light Mode (Secondary)
- **Background**: 210 20% 98% (near white)
- **Surface**: 210 15% 95% (subtle gray panels)
- **Text**: 220 20% 20% (dark slate)

## Typography
- **Primary**: Inter (system readability for data-heavy interfaces)
- **Monospace**: JetBrains Mono (for code, logs, and technical metrics)

## Layout System
Tailwind spacing units: **2, 4, 6, 8, 12** for consistent, technical precision
- Dense information spacing (p-2, p-4)
- Clear section separation (p-6, p-8)
- Major layout breaks (p-12)

## Component Library

### Core Navigation
- **Sidebar**: Persistent technical navigation (Virtual GPUs, Compute Jobs, Performance, Settings)
- **Top Bar**: Resource overview, system status indicators
- **Breadcrumbs**: Deep navigation within compute job hierarchies

### Data Displays
- **Metrics Cards**: Real-time CPU utilization, virtual GPU count, active jobs
- **Performance Graphs**: Line charts for throughput, area charts for resource allocation
- **Resource Tables**: Sortable, filterable lists of virtual GPUs and compute jobs
- **Log Viewers**: Monospace, scrollable, with syntax highlighting

### Control Interfaces
- **Resource Sliders**: CPU core allocation, memory distribution
- **Toggle Switches**: Virtual GPU enable/disable states
- **Action Buttons**: Primary (start compute), secondary (configure), danger (terminate)

### Status Indicators
- **Health Badges**: Color-coded status (active, idle, error, queued)
- **Progress Bars**: Job completion, resource utilization
- **Live Indicators**: Pulsing dots for active processes

## Visual Treatments

### Gradients
- **Subtle data overlays**: 210 100% 60% to 210 80% 45% (blue depth for charts)
- **Performance highlights**: 142 76% 36% to 142 60% 25% (success gradients)

### Background Treatments
- **Technical patterns**: Subtle dot grids or hex patterns at 5% opacity
- **Panel depth**: Subtle shadows and borders for information hierarchy
- **Resource zones**: Color-coded background tints for different virtual GPU clusters

## Images
**No hero image required** - This is a technical dashboard focused on data and controls rather than marketing appeal. Any imagery should be:
- **Technical diagrams**: CPU architecture visualizations
- **Status icons**: Simple, functional indicators
- **Placeholder graphics**: For empty states in job queues or inactive virtual GPUs

The design prioritizes information density and real-time feedback over visual storytelling, appropriate for a professional parallel computing management platform.