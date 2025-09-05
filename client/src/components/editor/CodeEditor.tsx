import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { X, Play, Save, FileText, Folder, ChevronRight, ChevronDown } from "lucide-react";
import type { Project, ProjectFile } from "@shared/schema";

interface CodeEditorProps {
  project: Project | null;
  className?: string;
}

interface FileNode {
  id: string;
  name: string;
  path: string;
  isDirectory: boolean;
  language?: string;
  children?: FileNode[];
}

export default function CodeEditor({ project, className }: CodeEditorProps) {
  const [openFiles, setOpenFiles] = useState<ProjectFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [fileContents, setFileContents] = useState<Record<string, string>>({});
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch project files
  const { data: files = [], isLoading: isLoadingFiles } = useQuery({
    queryKey: ['/api/projects', project?.id, 'files'],
    enabled: !!project?.id,
    retry: false,
  });

  // Update file mutation
  const updateFileMutation = useMutation({
    mutationFn: async ({ fileId, content }: { fileId: string; content: string }) => {
      await apiRequest('PUT', `/api/files/${fileId}`, { content });
    },
    onSuccess: () => {
      toast({
        title: "File saved",
        description: "Your changes have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'files'] });
    },
    onError: (error: Error) => {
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
        description: "Failed to save file",
        variant: "destructive",
      });
    },
  });

  // Create file mutation
  const createFileMutation = useMutation({
    mutationFn: async (fileData: { name: string; path: string; content?: string; language?: string; isDirectory: boolean }) => {
      await apiRequest('POST', `/api/projects/${project?.id}/files`, fileData);
    },
    onSuccess: () => {
      toast({
        title: "File created",
        description: "New file has been created successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'files'] });
    },
    onError: (error: Error) => {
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
        description: "Failed to create file",
        variant: "destructive",
      });
    },
  });

  // Build file tree structure
  const buildFileTree = (files: ProjectFile[]): FileNode[] => {
    const tree: FileNode[] = [];
    const nodeMap = new Map<string, FileNode>();

    // Create nodes for all files
    files.forEach(file => {
      const node: FileNode = {
        id: file.id,
        name: file.name,
        path: file.path,
        isDirectory: file.isDirectory || false,
        language: file.language || undefined,
        children: []
      };
      nodeMap.set(file.id, node);
    });

    // Build the tree structure
    files.forEach(file => {
      const node = nodeMap.get(file.id);
      if (!node) return;

      if (file.parentId) {
        const parent = nodeMap.get(file.parentId);
        if (parent) {
          parent.children = parent.children || [];
          parent.children.push(node);
        } else {
          tree.push(node);
        }
      } else {
        tree.push(node);
      }
    });

    return tree;
  };

  const fileTree = buildFileTree(files);

  const openFile = (file: ProjectFile) => {
    if (file.isDirectory) return;
    
    if (!openFiles.find(f => f.id === file.id)) {
      setOpenFiles(prev => [...prev, file]);
      setFileContents(prev => ({
        ...prev,
        [file.id]: file.content || ''
      }));
    }
    setActiveFileId(file.id);
  };

  const closeFile = (fileId: string) => {
    setOpenFiles(prev => prev.filter(f => f.id !== fileId));
    setFileContents(prev => {
      const newContents = { ...prev };
      delete newContents[fileId];
      return newContents;
    });
    
    if (activeFileId === fileId) {
      const remainingFiles = openFiles.filter(f => f.id !== fileId);
      setActiveFileId(remainingFiles.length > 0 ? remainingFiles[remainingFiles.length - 1].id : null);
    }
  };

  const saveFile = (fileId: string) => {
    const content = fileContents[fileId] || '';
    updateFileMutation.mutate({ fileId, content });
  };

  const handleContentChange = (fileId: string, content: string) => {
    setFileContents(prev => ({
      ...prev,
      [fileId]: content
    }));
  };

  const toggleFolder = (nodeId: string) => {
    setExpandedFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId);
      } else {
        newSet.add(nodeId);
      }
      return newSet;
    });
  };

  const renderFileTree = (nodes: FileNode[], depth = 0) => {
    return nodes.map(node => (
      <div key={node.id}>
        <div 
          className={cn(
            "flex items-center px-2 py-1 hover:bg-muted cursor-pointer text-sm",
            activeFileId === node.id && "bg-primary text-primary-foreground"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            if (node.isDirectory) {
              toggleFolder(node.id);
            } else {
              const file = files.find(f => f.id === node.id);
              if (file) openFile(file);
            }
          }}
          data-testid={`file-tree-${node.isDirectory ? 'folder' : 'file'}-${node.name}`}
        >
          {node.isDirectory && (
            expandedFolders.has(node.id) ? 
              <ChevronDown className="w-4 h-4 mr-1" /> : 
              <ChevronRight className="w-4 h-4 mr-1" />
          )}
          
          {node.isDirectory ? (
            <Folder className="w-4 h-4 mr-2 text-chart-2" />
          ) : (
            <FileText className="w-4 h-4 mr-2 text-chart-3" />
          )}
          
          <span className="truncate">{node.name}</span>
        </div>
        
        {node.isDirectory && expandedFolders.has(node.id) && node.children && (
          renderFileTree(node.children, depth + 1)
        )}
      </div>
    ));
  };

  const getLanguageFromExtension = (filename: string): string => {
    const ext = filename.split('.').pop()?.toLowerCase();
    const langMap: Record<string, string> = {
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'py': 'python',
      'html': 'html',
      'css': 'css',
      'json': 'json',
      'md': 'markdown',
      'yml': 'yaml',
      'yaml': 'yaml',
      'xml': 'xml',
      'php': 'php',
      'rb': 'ruby',
      'go': 'go',
      'rs': 'rust',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'sh': 'bash',
    };
    return langMap[ext || ''] || 'text';
  };

  if (!project) {
    return (
      <div className={cn("flex items-center justify-center bg-background", className)}>
        <div className="text-center">
          <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No project selected</p>
          <p className="text-sm text-muted-foreground mt-1">Create or select a project to start coding</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex h-full", className)}>
      {/* File Explorer - Hidden on small screens */}
      <div className="w-64 border-r border-border bg-card hidden lg:block">
        <div className="p-3 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">Files</h3>
            <Button 
              variant="ghost" 
              size="sm"
              data-testid="create-file-button"
              onClick={() => {
                const fileName = prompt("Enter file name:");
                if (fileName) {
                  createFileMutation.mutate({
                    name: fileName,
                    path: fileName,
                    content: "",
                    language: getLanguageFromExtension(fileName),
                    isDirectory: false
                  });
                }
              }}
              disabled={createFileMutation.isPending}
            >
              {createFileMutation.isPending ? (
                <div className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                <Plus className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
        
        <ScrollArea className="h-[calc(100%-60px)]">
          {isLoadingFiles ? (
            <div className="p-4 text-center">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Loading files...</p>
            </div>
          ) : fileTree.length === 0 ? (
            <div className="p-4 text-center">
              <p className="text-sm text-muted-foreground">No files yet</p>
              <Button 
                variant="outline" 
                size="sm" 
                className="mt-2"
                onClick={() => {
                  createFileMutation.mutate({
                    name: "index.js",
                    path: "index.js", 
                    content: "// Welcome to your new project!\nconsole.log('Hello, CodeCraft AI!');\n",
                    language: "javascript",
                    isDirectory: false
                  });
                }}
              >
                Create first file
              </Button>
            </div>
          ) : (
            renderFileTree(fileTree)
          )}
        </ScrollArea>
      </div>

      {/* Editor Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {openFiles.length === 0 ? (
          <div className="flex-1 flex items-center justify-center bg-background">
            <div className="text-center">
              <Code className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">Welcome to CodeCraft AI</h3>
              <p className="text-muted-foreground mb-4">Select a file from the explorer or create a new one to start coding</p>
              <div className="flex gap-2 justify-center">
                <Button 
                  variant="outline"
                  onClick={() => {
                    const fileName = prompt("Enter file name:");
                    if (fileName) {
                      createFileMutation.mutate({
                        name: fileName,
                        path: fileName,
                        content: "",
                        language: getLanguageFromExtension(fileName),
                        isDirectory: false
                      });
                    }
                  }}
                >
                  <FileText className="w-4 h-4 mr-2" />
                  New File
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    const folderName = prompt("Enter folder name:");
                    if (folderName) {
                      createFileMutation.mutate({
                        name: folderName,
                        path: folderName,
                        isDirectory: true
                      });
                    }
                  }}
                >
                  <Folder className="w-4 h-4 mr-2" />
                  New Folder
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* File Tabs */}
            <div className="border-b border-border bg-muted/30">
              <div className="flex overflow-x-auto">
                {openFiles.map(file => (
                  <div
                    key={file.id}
                    className={cn(
                      "flex items-center space-x-2 px-3 py-2 border-r border-border cursor-pointer whitespace-nowrap",
                      activeFileId === file.id 
                        ? "bg-card text-foreground border-b-2 border-primary" 
                        : "bg-muted text-muted-foreground hover:bg-card hover:text-foreground"
                    )}
                    onClick={() => setActiveFileId(file.id)}
                    data-testid={`file-tab-${file.name}`}
                  >
                    <FileText className="w-4 h-4" />
                    <span className="text-sm">{file.name}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 hover:bg-muted-foreground/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeFile(file.id);
                      }}
                      data-testid={`close-file-${file.name}`}
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Editor */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {activeFileId && (
                <>
                  {/* Editor Toolbar */}
                  <div className="flex items-center justify-between p-2 border-b border-border bg-card">
                    <div className="flex items-center space-x-2">
                      <span className="text-sm font-mono">
                        {openFiles.find(f => f.id === activeFileId)?.name}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {openFiles.find(f => f.id === activeFileId)?.language || 'text'}
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid="save-file-button"
                        onClick={() => saveFile(activeFileId)}
                        disabled={updateFileMutation.isPending}
                      >
                        {updateFileMutation.isPending ? (
                          <div className="w-4 h-4 border-2 border-muted-foreground border-t-transparent rounded-full animate-spin mr-2" />
                        ) : (
                          <Save className="w-4 h-4 mr-2" />
                        )}
                        Save
                      </Button>
                      <Button variant="ghost" size="sm" data-testid="run-code-button">
                        <Play className="w-4 h-4 mr-2" />
                        Run
                      </Button>
                    </div>
                  </div>

                  {/* Code Editor Area */}
                  <ScrollArea className="flex-1">
                    <div className="p-4">
                      <textarea
                        data-testid="code-editor-textarea"
                        value={fileContents[activeFileId] || ''}
                        onChange={(e) => handleContentChange(activeFileId, e.target.value)}
                        className="w-full h-96 min-h-[400px] p-4 bg-background border border-border rounded font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary"
                        placeholder="Start typing your code here..."
                        spellCheck={false}
                      />
                    </div>
                  </ScrollArea>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
