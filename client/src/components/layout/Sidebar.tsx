import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import FileExplorer from "@/components/project/FileExplorer";
import ProjectSettings from "@/components/project/ProjectSettings";
import { 
  FolderOpen, 
  Plus, 
  Settings, 
  Check, 
  Loader2,
  Globe,
  Terminal,
  FileText,
  GitBranch
} from "lucide-react";
import type { Project } from "@shared/schema";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  currentProject: Project | null;
  onSelectProject: (project: Project) => void;
  isLoadingProjects: boolean;
}

export default function Sidebar({ 
  isOpen, 
  onClose, 
  projects, 
  currentProject, 
  onSelectProject,
  isLoadingProjects
}: SidebarProps) {
  const [activeSection, setActiveSection] = useState<'files' | 'settings'>('files');

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 md:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside className={cn(
        "fixed left-0 top-16 h-[calc(100vh-64px)] w-80 bg-card border-r border-border z-50 transition-transform duration-300 ease-in-out md:relative md:top-0 md:h-full md:translate-x-0",
        isOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="h-full flex flex-col">
          {/* Project Selection */}
          <div className="p-4 border-b border-border">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Current Project
              </h2>
              <Button variant="ghost" size="sm" data-testid="add-project-sidebar">
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            
            {isLoadingProjects ? (
              <div className="p-3 bg-muted rounded-md">
                <div className="flex items-center space-x-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Loading projects...</span>
                </div>
              </div>
            ) : currentProject ? (
              <div className="p-3 bg-primary/10 rounded-md border border-primary/20">
                <div className="flex items-center space-x-2 mb-2">
                  <FolderOpen className="w-4 h-4 text-primary" />
                  <span className="font-medium text-sm">{currentProject.name}</span>
                </div>
                {currentProject.framework && (
                  <Badge variant="secondary" className="text-xs">
                    {currentProject.framework}
                  </Badge>
                )}
              </div>
            ) : (
              <div className="p-3 bg-muted rounded-md text-center">
                <p className="text-sm text-muted-foreground">No project selected</p>
                <p className="text-xs text-muted-foreground mt-1">Create or select a project to start</p>
              </div>
            )}
          </div>

          {/* Section Tabs */}
          <div className="flex border-b border-border">
            <Button
              variant={activeSection === 'files' ? 'secondary' : 'ghost'}
              size="sm"
              data-testid="files-tab"
              onClick={() => setActiveSection('files')}
              className="flex-1 rounded-none"
            >
              <FileText className="w-4 h-4 mr-2" />
              Files
            </Button>
            <Button
              variant={activeSection === 'settings' ? 'secondary' : 'ghost'}
              size="sm"
              data-testid="settings-tab"
              onClick={() => setActiveSection('settings')}
              className="flex-1 rounded-none"
            >
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden">
            {activeSection === 'files' && (
              <FileExplorer project={currentProject} />
            )}
            {activeSection === 'settings' && (
              <ProjectSettings project={currentProject} />
            )}
          </div>

          {/* MCP Tools Status */}
          <div className="p-4 border-t border-border">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
              MCP Tools
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 bg-muted rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-chart-1 rounded-full"></div>
                  <span className="text-sm">File Operations</span>
                </div>
                <Check className="w-4 h-4 text-chart-1" />
              </div>
              
              <div className="flex items-center justify-between p-2 bg-muted rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-chart-1 rounded-full"></div>
                  <span className="text-sm">Web Search</span>
                </div>
                <Check className="w-4 h-4 text-chart-1" />
              </div>
              
              <div className="flex items-center justify-between p-2 bg-muted rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-chart-2 rounded-full animate-pulse"></div>
                  <span className="text-sm">Code Interpreter</span>
                </div>
                <Loader2 className="w-4 h-4 text-chart-2 animate-spin" />
              </div>
              
              <div className="flex items-center justify-between p-2 bg-muted rounded-md">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-chart-1 rounded-full"></div>
                  <span className="text-sm">Git Integration</span>
                </div>
                <Check className="w-4 h-4 text-chart-1" />
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
