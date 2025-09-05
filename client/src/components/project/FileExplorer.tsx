import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { 
  FileText, 
  Folder, 
  FolderOpen,
  Plus, 
  MoreHorizontal,
  Search,
  ChevronRight,
  ChevronDown,
  X
} from "lucide-react";
import type { Project, ProjectFile } from "@shared/schema";

interface FileExplorerProps {
  project: Project | null;
}

interface FileNode {
  id: string;
  name: string;
  path: string;
  isDirectory: boolean;
  language?: string;
  size?: number;
  updatedAt?: string;
  children?: FileNode[];
}

export default function FileExplorer({ project }: FileExplorerProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root']));
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateInput, setShowCreateInput] = useState(false);
  const [newFileName, setNewFileName] = useState("");
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch project files
  const { data: files = [], isLoading } = useQuery({
    queryKey: ['/api/projects', project?.id, 'files'],
    enabled: !!project?.id,
    retry: false,
  });

  // Create file mutation
  const createFileMutation = useMutation({
    mutationFn: async (fileData: { name: string; path: string; isDirectory: boolean; language?: string }) => {
      await apiRequest('POST', `/api/projects/${project?.id}/files`, {
        ...fileData,
        content: fileData.isDirectory ? undefined : ""
      });
    },
    onSuccess: () => {
      toast({
        title: "Created successfully",
        description: "File/folder has been created.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id, 'files'] });
      setShowCreateInput(false);
      setNewFileName("");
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
        description: "Failed to create file/folder",
        variant: "destructive",
      });
    },
  });

  // Delete file mutation
  const deleteFileMutation = useMutation({
    mutationFn: async (fileId: string) => {
      await apiRequest('DELETE', `/api/files/${fileId}`);
    },
    onSuccess: () => {
      toast({
        title: "Deleted successfully",
        description: "File/folder has been deleted.",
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
        description: "Failed to delete file/folder",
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
        updatedAt: file.updatedAt,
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

    return tree.sort((a, b) => {
      // Directories first, then files
      if (a.isDirectory && !b.isDirectory) return -1;
      if (!a.isDirectory && b.isDirectory) return 1;
      return a.name.localeCompare(b.name);
    });
  };

  const fileTree = buildFileTree(files);

  // Filter files based on search query
  const filteredFiles = searchQuery 
    ? files.filter(file => 
        file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        file.path.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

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

  const getLanguageColor = (language?: string): string => {
    const colorMap: Record<string, string> = {
      javascript: 'text-yellow-500',
      typescript: 'text-blue-500',
      python: 'text-green-500',
      html: 'text-orange-500',
      css: 'text-blue-400',
      json: 'text-yellow-600',
      markdown: 'text-gray-500',
      yaml: 'text-purple-500',
      xml: 'text-red-500',
    };
    return colorMap[language || ''] || 'text-muted-foreground';
  };

  const getFileIcon = (isDirectory: boolean, language?: string) => {
    if (isDirectory) {
      return expandedFolders.has('folder') ? FolderOpen : Folder;
    }
    return FileText;
  };

  const handleCreateFile = () => {
    if (!newFileName.trim()) return;
    
    const isDirectory = !newFileName.includes('.');
    const language = isDirectory ? undefined : getLanguageFromExtension(newFileName);
    
    createFileMutation.mutate({
      name: newFileName,
      path: newFileName,
      isDirectory,
      language
    });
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
    };
    return langMap[ext || ''] || 'text';
  };

  const renderFileTree = (nodes: FileNode[], depth = 0) => {
    return nodes.map(node => {
      const Icon = getFileIcon(node.isDirectory, node.language);
      const isExpanded = expandedFolders.has(node.id);
      
      return (
        <div key={node.id}>
          <div 
            className={cn(
              "flex items-center px-2 py-1 hover:bg-muted cursor-pointer text-sm group",
              selectedFileId === node.id && "bg-primary/10 text-primary"
            )}
            style={{ paddingLeft: `${depth * 16 + 8}px` }}
            onClick={() => {
              if (node.isDirectory) {
                toggleFolder(node.id);
              } else {
                setSelectedFileId(node.id);
              }
            }}
            data-testid={`file-item-${node.name}`}
          >
            {node.isDirectory && (
              isExpanded ? 
                <ChevronDown className="w-4 h-4 mr-1" /> : 
                <ChevronRight className="w-4 h-4 mr-1" />
            )}
            
            <Icon className={cn(
              "w-4 h-4 mr-2",
              node.isDirectory ? "text-chart-2" : getLanguageColor(node.language)
            )} />
            
            <span className="truncate flex-1">{node.name}</span>
            
            {node.language && (
              <Badge variant="outline" className="text-xs ml-2 opacity-0 group-hover:opacity-100">
                {node.language}
              </Badge>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              className="opacity-0 group-hover:opacity-100 h-6 w-6 p-0 ml-1"
              onClick={(e) => {
                e.stopPropagation();
                deleteFileMutation.mutate(node.id);
              }}
              data-testid={`delete-file-${node.name}`}
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
          
          {node.isDirectory && isExpanded && node.children && (
            renderFileTree(node.children, depth + 1)
          )}
        </div>
      );
    });
  };

  if (!project) {
    return (
      <div className="p-4 text-center">
        <FileText className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No project selected</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-3 border-b border-border">
        <div className="relative">
          <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="file-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search files..."
            className="pl-8 h-8 text-sm"
          />
        </div>
      </div>

      {/* File Tree */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <div className="p-4 text-center">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Loading files...</p>
          </div>
        ) : searchQuery ? (
          // Search Results
          <div className="p-2">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2 px-2">
              Search Results ({filteredFiles.length})
            </h4>
            {filteredFiles.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No files found</p>
            ) : (
              <div className="space-y-1">
                {filteredFiles.map(file => {
                  const Icon = getFileIcon(file.isDirectory || false, file.language || undefined);
                  return (
                    <div
                      key={file.id}
                      className="flex items-center px-2 py-1 hover:bg-muted cursor-pointer text-sm"
                      onClick={() => setSelectedFileId(file.id)}
                      data-testid={`search-result-${file.name}`}
                    >
                      <Icon className={cn(
                        "w-4 h-4 mr-2",
                        file.isDirectory ? "text-chart-2" : getLanguageColor(file.language || undefined)
                      )} />
                      <span className="truncate">{file.path}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          // File Tree
          <div className="p-2">
            {fileTree.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-3">No files yet</p>
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowCreateInput(true)}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create first file
                </Button>
              </div>
            ) : (
              renderFileTree(fileTree)
            )}
          </div>
        )}
      </ScrollArea>

      {/* Create File Input */}
      {showCreateInput && (
        <div className="p-3 border-t border-border bg-muted/30">
          <div className="flex space-x-2">
            <Input
              data-testid="new-file-input"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              placeholder="Enter file/folder name..."
              className="h-8 text-sm"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleCreateFile();
                } else if (e.key === 'Escape') {
                  setShowCreateInput(false);
                  setNewFileName("");
                }
              }}
              autoFocus
            />
            <Button
              size="sm"
              data-testid="create-file-confirm"
              onClick={handleCreateFile}
              disabled={!newFileName.trim() || createFileMutation.isPending}
            >
              {createFileMutation.isPending ? (
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
              ) : (
                "Create"
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              data-testid="create-file-cancel"
              onClick={() => {
                setShowCreateInput(false);
                setNewFileName("");
              }}
            >
              Cancel
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Tip: Add extension for files (e.g., index.js) or no extension for folders
          </p>
        </div>
      )}

      {/* Action Buttons */}
      {!showCreateInput && (
        <div className="p-3 border-t border-border">
          <Button
            size="sm"
            data-testid="create-new-file"
            onClick={() => setShowCreateInput(true)}
            className="w-full"
          >
            <Plus className="w-4 h-4 mr-2" />
            New File/Folder
          </Button>
        </div>
      )}
    </div>
  );
}
