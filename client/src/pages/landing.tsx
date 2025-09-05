import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Code, 
  Brain, 
  Search, 
  FileText, 
  Zap, 
  Shield, 
  Users, 
  Globe,
  Smartphone,
  Layers
} from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Navigation */}
      <header className="bg-card border-b border-border px-4 py-3 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center">
              <Code className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold">CodeCraft AI</h1>
          </div>
          <Button 
            data-testid="login-button"
            onClick={() => window.location.href = '/api/login'}
            className="touch-target bg-primary text-primary-foreground hover:opacity-90"
          >
            Get Started
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-6">
            <Badge variant="secondary" className="mb-4">
              <Zap className="w-4 h-4 mr-2" />
              Powered by GPT-5
            </Badge>
          </div>
          
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            AI-Powered Development Platform
          </h1>
          
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Build, debug, and deploy applications faster with GPT-5 integration, 
            multi-file understanding, and intelligent code assistance.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              size="lg" 
              data-testid="cta-button"
              onClick={() => window.location.href = '/api/login'}
              className="touch-target bg-primary text-primary-foreground hover:opacity-90"
            >
              Start Coding Now
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="touch-target"
            >
              <Globe className="w-4 h-4 mr-2" />
              View Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything You Need to Build</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From ideation to deployment, CodeCraft AI provides all the tools you need for modern development.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card data-testid="feature-ai-assistant" className="bg-card border border-border">
              <CardHeader>
                <Brain className="w-8 h-8 text-primary mb-2" />
                <CardTitle>GPT-5 AI Assistant</CardTitle>
                <CardDescription>
                  Advanced code generation, debugging, and refactoring with project-wide context understanding.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card data-testid="feature-file-management" className="bg-card border border-border">
              <CardHeader>
                <FileText className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Multi-File Management</CardTitle>
                <CardDescription>
                  Create, edit, and organize project files with intelligent framework detection and auto-configuration.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card data-testid="feature-web-search" className="bg-card border border-border">
              <CardHeader>
                <Search className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Integrated Web Search</CardTitle>
                <CardDescription>
                  AI-powered web search for documentation, examples, and solutions with one-click code insertion.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card data-testid="feature-mobile-first" className="bg-card border border-border">
              <CardHeader>
                <Smartphone className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Mobile-First Design</CardTitle>
                <CardDescription>
                  Responsive, touch-friendly interface optimized for tablets and mobile devices with PWA support.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card data-testid="feature-security" className="bg-card border border-border">
              <CardHeader>
                <Shield className="w-8 h-8 text-primary mb-2" />
                <CardTitle>Secure & Isolated</CardTitle>
                <CardDescription>
                  Multi-tenant architecture with role-based access control and project-level isolation.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card data-testid="feature-mcp-tools" className="bg-card border border-border">
              <CardHeader>
                <Layers className="w-8 h-8 text-primary mb-2" />
                <CardTitle>MCP Integration</CardTitle>
                <CardDescription>
                  Model Context Protocol tools for file operations, web search, and automated workflows.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </section>

      {/* Technology Stack */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-8">Built with Modern Technologies</h2>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="p-4 rounded-lg bg-card border border-border">
              <div className="text-2xl font-bold text-primary mb-2">GPT-5</div>
              <p className="text-sm text-muted-foreground">Latest AI Model</p>
            </div>
            <div className="p-4 rounded-lg bg-card border border-border">
              <div className="text-2xl font-bold text-secondary mb-2">React</div>
              <p className="text-sm text-muted-foreground">Modern Frontend</p>
            </div>
            <div className="p-4 rounded-lg bg-card border border-border">
              <div className="text-2xl font-bold text-accent mb-2">TypeScript</div>
              <p className="text-sm text-muted-foreground">Type Safety</p>
            </div>
            <div className="p-4 rounded-lg bg-card border border-border">
              <div className="text-2xl font-bold text-chart-1 mb-2">PostgreSQL</div>
              <p className="text-sm text-muted-foreground">Reliable Database</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-primary/10">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Your Development Workflow?</h2>
          <p className="text-muted-foreground text-lg mb-8">
            Join thousands of developers already using CodeCraft AI to build better applications faster.
          </p>
          
          <Button 
            size="lg" 
            data-testid="final-cta-button"
            onClick={() => window.location.href = '/api/login'}
            className="touch-target bg-primary text-primary-foreground hover:opacity-90"
          >
            Start Building Today
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-border">
        <div className="max-w-4xl mx-auto text-center text-muted-foreground">
          <p>&copy; 2025 CodeCraft AI. Built for developers, by developers.</p>
        </div>
      </footer>
    </div>
  );
}
