# CodeCraft AI - AI-Powered Development Platform

## Overview

CodeCraft AI is a full-stack web development platform that integrates GPT-5 AI capabilities with modern web development tools. The application provides users with an intelligent code editor, AI-powered chat assistance, web search functionality, and terminal access - all within a unified development environment. The platform is designed to accelerate the development process by providing AI-driven code generation, debugging assistance, and intelligent project management.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Framework**: Shadcn/UI components built on Radix UI primitives with Tailwind CSS
- **Build Tool**: Vite for fast development and optimized production builds
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript for full-stack type safety
- **API Pattern**: RESTful API design with organized route handlers
- **Authentication**: Replit Auth integration with OpenID Connect (OIDC)
- **Session Management**: Express sessions with PostgreSQL storage
- **Database Access**: Drizzle ORM for type-safe database operations

### Data Storage
- **Primary Database**: PostgreSQL with Neon serverless hosting
- **ORM**: Drizzle ORM with schema-first approach and type generation
- **Session Storage**: PostgreSQL-backed session store for authentication persistence
- **Database Schema**: Multi-tenant design with user isolation and project-based data organization

### AI Integration
- **Primary AI**: OpenAI GPT-5 integration for code generation and chat assistance
- **Tool System**: Model Control Protocol (MCP) for structured AI tool interactions
- **Context Management**: Multi-file project context awareness for intelligent assistance
- **Web Search**: Integrated search capabilities with fallback strategies

### Authentication & Authorization
- **Provider**: Replit Auth with OIDC standard compliance
- **Session Management**: Secure server-side sessions with PostgreSQL persistence
- **Authorization**: Route-level protection with user context injection
- **Multi-tenancy**: Project-based access control and user isolation

### Key Design Patterns
- **Monorepo Structure**: Shared TypeScript schemas between client and server
- **Component Architecture**: Modular UI components with consistent design system
- **Hook-based State**: Custom React hooks for data fetching and state management
- **Error Handling**: Centralized error handling with user-friendly messaging
- **Responsive Design**: Mobile-first approach with adaptive layouts

### Development & Deployment
- **Development**: Hot module replacement with Vite dev server
- **Build Process**: Separate client and server build pipelines
- **Type Checking**: Strict TypeScript configuration across the entire codebase
- **Code Organization**: Clear separation between client, server, and shared code

## External Dependencies

### Core Infrastructure
- **Database**: Neon PostgreSQL serverless database for scalable data storage
- **Authentication**: Replit Auth service for secure user authentication
- **AI Services**: OpenAI API for GPT-5 model access and AI capabilities

### Development Tools
- **UI Components**: Radix UI primitives for accessible component foundation
- **Styling**: Tailwind CSS for utility-first styling approach
- **Icons**: Lucide React for consistent iconography
- **Fonts**: Google Fonts (Inter, JetBrains Mono) for typography

### Runtime Dependencies
- **Database Driver**: @neondatabase/serverless for PostgreSQL connectivity
- **ORM**: Drizzle ORM for database operations and migrations
- **HTTP Client**: Native fetch API for client-server communication
- **Session Store**: connect-pg-simple for PostgreSQL session persistence

### Optional Integrations
- **Search APIs**: SerpAPI or Google Custom Search for web search functionality
- **Replit Platform**: Enhanced development experience when deployed on Replit
- **Service Worker**: PWA capabilities for offline functionality