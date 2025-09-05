import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useProject } from "@/hooks/useProject";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import Header from "@/components/layout/Header";
import Sidebar from "@/components/layout/Sidebar";
import MobileNav from "@/components/layout/MobileNav";
import CodeEditor from "@/components/editor/CodeEditor";
import AIChat from "@/components/ai/AIChat";
import WebSearch from "@/components/search/WebSearch";
import Terminal from "@/components/terminal/Terminal";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

type TabType = 'editor' | 'ai-chat' | 'web-search' | 'terminal';

export default function Home() {
  const { id: projectId } = useParams();
  const { isAuthenticated, isLoading } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabType>('editor');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const {
    currentProject,
    projects,
    isLoadingProjects,
    createProject,
    selectProject,
    isCreatingProject
  } = useProject();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

  // Select project if projectId in URL
  useEffect(() => {
    if (projectId && projects.length > 0) {
      const project = projects.find(p => p.id === projectId);
      if (project && (!currentProject || currentProject.id !== projectId)) {
        selectProject(project);
      }
    }
  }, [projectId, projects, currentProject, selectProject]);

  const handleCreateProject = async () => {
    try {
      await createProject({
        name: "New Project",
        description: "A new CodeCraft AI project",
        framework: "react"
      });
    } catch (error: any) {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to create project",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-background text-foreground overflow-hidden">
      <Header 
        onMenuToggle={() => setIsSidebarOpen(!isSidebarOpen)}
        onCreateProject={handleCreateProject}
        isCreatingProject={isCreatingProject}
      />
      
      <div className="flex h-[calc(100vh-64px)]">
        <Sidebar 
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          projects={projects}
          currentProject={currentProject}
          onSelectProject={selectProject}
          isLoadingProjects={isLoadingProjects}
        />
        
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Tab Navigation */}
          <nav className="bg-card border-b border-border px-4 py-2 hidden md:block">
            <div className="flex space-x-1 overflow-x-auto">
              <Button
                variant={activeTab === 'editor' ? 'default' : 'ghost'}
                size="sm"
                data-testid="tab-editor"
                onClick={() => setActiveTab('editor')}
                className="whitespace-nowrap"
              >
                <code className="mr-2">{"</>"}</code>
                Editor
              </Button>
              <Button
                variant={activeTab === 'ai-chat' ? 'default' : 'ghost'}
                size="sm"
                data-testid="tab-ai-chat"
                onClick={() => setActiveTab('ai-chat')}
                className="whitespace-nowrap"
              >
                <span className="w-2 h-2 bg-secondary rounded-full mr-2"></span>
                AI Chat
              </Button>
              <Button
                variant={activeTab === 'web-search' ? 'default' : 'ghost'}
                size="sm"
                data-testid="tab-web-search"
                onClick={() => setActiveTab('web-search')}
                className="whitespace-nowrap"
              >
                <span className="w-2 h-2 bg-chart-1 rounded-full mr-2"></span>
                Web Search
              </Button>
              <Button
                variant={activeTab === 'terminal' ? 'default' : 'ghost'}
                size="sm"
                data-testid="tab-terminal"
                onClick={() => setActiveTab('terminal')}
                className="whitespace-nowrap"
              >
                <span className="w-2 h-2 bg-chart-2 rounded-full mr-2"></span>
                Terminal
              </Button>
            </div>
          </nav>

          {/* Tab Content */}
          <div className="flex-1 overflow-hidden">
            {activeTab === 'editor' && (
              <CodeEditor 
                project={currentProject}
                className="h-full"
              />
            )}
            {activeTab === 'ai-chat' && (
              <AIChat 
                project={currentProject}
                className="h-full"
              />
            )}
            {activeTab === 'web-search' && (
              <WebSearch 
                project={currentProject}
                className="h-full"
              />
            )}
            {activeTab === 'terminal' && (
              <Terminal 
                project={currentProject}
                className="h-full"
              />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Navigation */}
      <MobileNav 
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Floating Action Button */}
      <Button
        data-testid="floating-action-button"
        onClick={handleCreateProject}
        disabled={isCreatingProject}
        className="fixed bottom-20 right-4 w-16 h-16 rounded-full shadow-xl z-50 md:hidden bg-primary hover:bg-primary/90 touch-target-lg"
        size="lg"
      >
        {isCreatingProject ? (
          <div className="w-6 h-6 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
        ) : (
          <Plus className="w-7 h-7 text-primary-foreground" />
        )}
      </Button>
    </div>
  );
}
