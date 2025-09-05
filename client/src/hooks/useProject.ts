import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import type { Project, InsertProject } from "@shared/schema";

export function useProject() {
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all projects for the user
  const { 
    data: projects = [], 
    isLoading: isLoadingProjects,
    error: projectsError 
  } = useQuery({
    queryKey: ['/api/projects'],
    retry: false,
  });

  // Create project mutation
  const createProjectMutation = useMutation({
    mutationFn: async (projectData: InsertProject) => {
      const response = await apiRequest('POST', '/api/projects', projectData);
      return response.json();
    },
    onSuccess: (newProject: Project) => {
      toast({
        title: "Project Created",
        description: `${newProject.name} has been created successfully.`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
      setCurrentProject(newProject);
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
        description: "Failed to create project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: async ({ projectId, updates }: { projectId: string; updates: Partial<InsertProject> }) => {
      const response = await apiRequest('PUT', `/api/projects/${projectId}`, updates);
      return response.json();
    },
    onSuccess: (updatedProject: Project) => {
      toast({
        title: "Project Updated",
        description: "Project settings have been saved successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
      queryClient.invalidateQueries({ queryKey: ['/api/projects', updatedProject.id] });
      if (currentProject?.id === updatedProject.id) {
        setCurrentProject(updatedProject);
      }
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
        description: "Failed to update project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Delete project mutation
  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      await apiRequest('DELETE', `/api/projects/${projectId}`);
    },
    onSuccess: (_, deletedProjectId) => {
      toast({
        title: "Project Deleted",
        description: "Project has been deleted successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
      if (currentProject?.id === deletedProjectId) {
        setCurrentProject(null);
      }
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
        description: "Failed to delete project. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Project management functions
  const createProject = useCallback(async (projectData: InsertProject) => {
    return createProjectMutation.mutateAsync(projectData);
  }, [createProjectMutation]);

  const updateProject = useCallback(async (projectId: string, updates: Partial<InsertProject>) => {
    return updateProjectMutation.mutateAsync({ projectId, updates });
  }, [updateProjectMutation]);

  const deleteProject = useCallback(async (projectId: string) => {
    return deleteProjectMutation.mutateAsync(projectId);
  }, [deleteProjectMutation]);

  const selectProject = useCallback((project: Project) => {
    setCurrentProject(project);
    // Update URL without navigation to show selected project
    window.history.replaceState({}, '', `/project/${project.id}`);
  }, []);

  const clearCurrentProject = useCallback(() => {
    setCurrentProject(null);
    window.history.replaceState({}, '', '/');
  }, []);

  // Auto-select first project if none is selected
  const autoSelectProject = useCallback(() => {
    if (!currentProject && projects.length > 0) {
      setCurrentProject(projects[0]);
    }
  }, [currentProject, projects]);

  // Framework detection helper
  const detectFramework = useCallback((files: any[]): string => {
    const fileNames = files.map(f => f.name.toLowerCase());
    
    if (fileNames.includes('package.json')) {
      // Try to detect based on common files
      if (fileNames.includes('next.config.js') || fileNames.includes('next.config.ts')) {
        return 'nextjs';
      }
      if (fileNames.includes('nuxt.config.js') || fileNames.includes('nuxt.config.ts')) {
        return 'nuxt';
      }
      if (fileNames.includes('vue.config.js') || fileNames.some(name => name.includes('vue'))) {
        return 'vue';
      }
      if (fileNames.includes('angular.json') || fileNames.includes('ng')) {
        return 'angular';
      }
      if (fileNames.includes('svelte.config.js') || fileNames.some(name => name.includes('svelte'))) {
        return 'svelte';
      }
      if (fileNames.some(name => name.includes('react') || name.includes('jsx') || name.includes('tsx'))) {
        return 'react';
      }
      return 'node';
    }
    
    if (fileNames.includes('index.html')) {
      if (fileNames.some(name => name.endsWith('.ts') || name.endsWith('.tsx'))) {
        return 'typescript';
      }
      return 'vanilla';
    }
    
    if (fileNames.includes('app.py') || fileNames.includes('main.py')) {
      return 'python';
    }
    
    return 'other';
  }, []);

  return {
    // State
    currentProject,
    projects,
    isLoadingProjects,
    projectsError,
    
    // Mutations state
    isCreatingProject: createProjectMutation.isPending,
    isUpdatingProject: updateProjectMutation.isPending,
    isDeletingProject: deleteProjectMutation.isPending,
    
    // Actions
    createProject,
    updateProject,
    deleteProject,
    selectProject,
    clearCurrentProject,
    autoSelectProject,
    detectFramework,
  };
}

export type UseProjectReturn = ReturnType<typeof useProject>;
