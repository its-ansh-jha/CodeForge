import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { 
  Settings, 
  Save, 
  Play, 
  Package, 
  Code, 
  Users, 
  Shield,
  ExternalLink,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import type { Project } from "@shared/schema";

interface ProjectSettingsProps {
  project: Project | null;
}

export default function ProjectSettings({ project }: ProjectSettingsProps) {
  const [formData, setFormData] = useState({
    name: project?.name || "",
    description: project?.description || "",
    framework: project?.framework || "",
    isPublic: project?.isPublic || false,
  });
  const [hasChanges, setHasChanges] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Update project mutation
  const updateProjectMutation = useMutation({
    mutationFn: async (updates: Partial<typeof formData>) => {
      await apiRequest('PUT', `/api/projects/${project?.id}`, updates);
    },
    onSuccess: () => {
      toast({
        title: "Project Updated",
        description: "Your project settings have been saved successfully.",
      });
      setHasChanges(false);
      queryClient.invalidateQueries({ queryKey: ['/api/projects', project?.id] });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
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
        description: "Failed to update project settings",
        variant: "destructive",
      });
    },
  });

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    updateProjectMutation.mutate(formData);
  };

  const frameworks = [
    { value: "react", label: "React", icon: "⚛️" },
    { value: "vue", label: "Vue.js", icon: "💚" },
    { value: "nextjs", label: "Next.js", icon: "🔺" },
    { value: "angular", label: "Angular", icon: "🅰️" },
    { value: "svelte", label: "Svelte", icon: "🧡" },
    { value: "vanilla", label: "Vanilla JS", icon: "🟨" },
    { value: "typescript", label: "TypeScript", icon: "🔷" },
    { value: "node", label: "Node.js", icon: "🟢" },
    { value: "python", label: "Python", icon: "🐍" },
    { value: "other", label: "Other", icon: "⚙️" },
  ];

  const buildCommands = {
    react: { start: "npm start", build: "npm run build", test: "npm test" },
    vue: { start: "npm run serve", build: "npm run build", test: "npm run test:unit" },
    nextjs: { start: "npm run dev", build: "npm run build", test: "npm test" },
    angular: { start: "ng serve", build: "ng build", test: "ng test" },
    svelte: { start: "npm run dev", build: "npm run build", test: "npm test" },
    vanilla: { start: "npx serve .", build: "echo 'No build needed'", test: "echo 'No tests'" },
    typescript: { start: "npm start", build: "npm run build", test: "npm test" },
    node: { start: "npm start", build: "npm run build", test: "npm test" },
    python: { start: "python app.py", build: "echo 'No build needed'", test: "python -m pytest" },
    other: { start: "npm start", build: "npm run build", test: "npm test" },
  };

  const currentFramework = frameworks.find(f => f.value === formData.framework);
  const commands = buildCommands[formData.framework as keyof typeof buildCommands] || buildCommands.other;

  if (!project) {
    return (
      <div className="p-4 text-center">
        <Settings className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No project selected</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-4 space-y-6">
        {/* Project Info */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Code className="w-5 h-5" />
              <span>Project Information</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="project-name">Project Name</Label>
              <Input
                id="project-name"
                data-testid="project-name-input"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                placeholder="Enter project name"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="project-description">Description</Label>
              <Textarea
                id="project-description"
                data-testid="project-description-input"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Describe your project"
                rows={3}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="project-framework">Framework</Label>
              <Select 
                value={formData.framework} 
                onValueChange={(value) => handleInputChange('framework', value)}
              >
                <SelectTrigger data-testid="framework-select">
                  <SelectValue placeholder="Select framework" />
                </SelectTrigger>
                <SelectContent>
                  {frameworks.map((framework) => (
                    <SelectItem key={framework.value} value={framework.value}>
                      <div className="flex items-center space-x-2">
                        <span>{framework.icon}</span>
                        <span>{framework.label}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="public-project"
                data-testid="public-project-switch"
                checked={formData.isPublic}
                onCheckedChange={(checked) => handleInputChange('isPublic', checked)}
              />
              <Label htmlFor="public-project" className="flex items-center space-x-2">
                <span>Make project public</span>
                <Badge variant={formData.isPublic ? "default" : "secondary"}>
                  {formData.isPublic ? "Public" : "Private"}
                </Badge>
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Framework Configuration */}
        {currentFramework && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <span>{currentFramework.icon}</span>
                <span>{currentFramework.label} Configuration</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div className="p-3 bg-muted rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Start Command</Label>
                    <Badge variant="outline" className="text-xs">Development</Badge>
                  </div>
                  <code className="text-sm bg-background px-2 py-1 rounded block">
                    {commands.start}
                  </code>
                </div>
                
                <div className="p-3 bg-muted rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Build Command</Label>
                    <Badge variant="outline" className="text-xs">Production</Badge>
                  </div>
                  <code className="text-sm bg-background px-2 py-1 rounded block">
                    {commands.build}
                  </code>
                </div>
                
                <div className="p-3 bg-muted rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-sm font-medium">Test Command</Label>
                    <Badge variant="outline" className="text-xs">Testing</Badge>
                  </div>
                  <code className="text-sm bg-background px-2 py-1 rounded block">
                    {commands.test}
                  </code>
                </div>
              </div>

              <div className="flex space-x-2">
                <Button size="sm" variant="outline" data-testid="run-dev-server">
                  <Play className="w-4 h-4 mr-2" />
                  Start Dev Server
                </Button>
                <Button size="sm" variant="outline" data-testid="build-project">
                  <Package className="w-4 h-4 mr-2" />
                  Build Project
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Collaboration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="w-5 h-5" />
              <span>Collaboration</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-muted rounded-md">
              <div>
                <p className="text-sm font-medium">Project Owner</p>
                <p className="text-xs text-muted-foreground">Full access to all project settings</p>
              </div>
              <Badge>Owner</Badge>
            </div>
            
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground mb-3">Invite collaborators to work on this project</p>
              <Button variant="outline" size="sm" data-testid="invite-collaborators">
                <Users className="w-4 h-4 mr-2" />
                Invite Collaborators
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* AI Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <RefreshCw className="w-5 h-5" />
              <span>AI Assistant Settings</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">GPT-5 Integration</p>
                <p className="text-xs text-muted-foreground">Enhanced code generation and analysis</p>
              </div>
              <Badge className="bg-chart-1/20 text-chart-1">
                <div className="w-2 h-2 bg-chart-1 rounded-full mr-1"></div>
                Active
              </Badge>
            </div>
            
            <Separator />
            
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Auto-suggestions</span>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Code completion</span>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Error detection</span>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Web search integration</span>
                <Switch defaultChecked />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-destructive">
              <AlertCircle className="w-5 h-5" />
              <span>Danger Zone</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 border border-destructive/20 rounded-md">
              <p className="text-sm font-medium mb-1">Delete Project</p>
              <p className="text-xs text-muted-foreground mb-3">
                Permanently delete this project and all its files. This action cannot be undone.
              </p>
              <Button variant="destructive" size="sm" data-testid="delete-project">
                Delete Project
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Save Changes */}
        {hasChanges && (
          <div className="sticky bottom-4 p-4 bg-card border border-border rounded-lg shadow-lg">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">You have unsaved changes</p>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFormData({
                      name: project?.name || "",
                      description: project?.description || "",
                      framework: project?.framework || "",
                      isPublic: project?.isPublic || false,
                    });
                    setHasChanges(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  data-testid="save-project-settings"
                  onClick={handleSave}
                  disabled={updateProjectMutation.isPending}
                >
                  {updateProjectMutation.isPending ? (
                    <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" />
                  )}
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
