import {
  users,
  projects,
  projectFiles,
  projectMembers,
  aiConversations,
  aiMessages,
  webSearches,
  type User,
  type UpsertUser,
  type Project,
  type InsertProject,
  type ProjectFile,
  type InsertProjectFile,
  type ProjectMember,
  type InsertProjectMember,
  type AiConversation,
  type InsertAiConversation,
  type AiMessage,
  type InsertAiMessage,
  type WebSearch,
  type InsertWebSearch,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Project operations
  createProject(project: InsertProject): Promise<Project>;
  getProject(id: string): Promise<Project | undefined>;
  getProjectsForUser(userId: string): Promise<Project[]>;
  updateProject(id: string, updates: Partial<InsertProject>): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;
  
  // Project file operations
  createFile(file: InsertProjectFile): Promise<ProjectFile>;
  getFile(id: string): Promise<ProjectFile | undefined>;
  getFilesByProject(projectId: string): Promise<ProjectFile[]>;
  updateFile(id: string, updates: Partial<InsertProjectFile>): Promise<ProjectFile | undefined>;
  deleteFile(id: string): Promise<boolean>;
  
  // Project member operations
  addProjectMember(member: InsertProjectMember): Promise<ProjectMember>;
  getProjectMembers(projectId: string): Promise<ProjectMember[]>;
  getUserProjectRole(projectId: string, userId: string): Promise<string | undefined>;
  removeProjectMember(projectId: string, userId: string): Promise<boolean>;
  
  // AI conversation operations
  createConversation(conversation: InsertAiConversation): Promise<AiConversation>;
  getConversation(id: string): Promise<AiConversation | undefined>;
  getConversationsForProject(projectId: string): Promise<AiConversation[]>;
  addMessage(message: InsertAiMessage): Promise<AiMessage>;
  getMessages(conversationId: string): Promise<AiMessage[]>;
  
  // Web search operations
  saveWebSearch(search: InsertWebSearch): Promise<WebSearch>;
  getWebSearchHistory(userId: string, projectId?: string): Promise<WebSearch[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Project operations
  async createProject(project: InsertProject): Promise<Project> {
    const [newProject] = await db.insert(projects).values(project).returning();
    
    // Add owner as project member with owner role
    await db.insert(projectMembers).values({
      projectId: newProject.id,
      userId: project.ownerId,
      role: 'owner',
    });
    
    return newProject;
  }

  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project;
  }

  async getProjectsForUser(userId: string): Promise<Project[]> {
    const userProjects = await db
      .select({ project: projects })
      .from(projects)
      .leftJoin(projectMembers, eq(projects.id, projectMembers.projectId))
      .where(
        and(
          eq(projectMembers.userId, userId)
        )
      )
      .orderBy(desc(projects.updatedAt));
    
    return userProjects.map(row => row.project);
  }

  async updateProject(id: string, updates: Partial<InsertProject>): Promise<Project | undefined> {
    const [project] = await db
      .update(projects)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(projects.id, id))
      .returning();
    return project;
  }

  async deleteProject(id: string): Promise<boolean> {
    const result = await db.delete(projects).where(eq(projects.id, id));
    return result.rowCount > 0;
  }

  // Project file operations
  async createFile(file: InsertProjectFile): Promise<ProjectFile> {
    const [newFile] = await db.insert(projectFiles).values(file).returning();
    return newFile;
  }

  async getFile(id: string): Promise<ProjectFile | undefined> {
    const [file] = await db.select().from(projectFiles).where(eq(projectFiles.id, id));
    return file;
  }

  async getFilesByProject(projectId: string): Promise<ProjectFile[]> {
    return await db
      .select()
      .from(projectFiles)
      .where(eq(projectFiles.projectId, projectId))
      .orderBy(asc(projectFiles.path));
  }

  async updateFile(id: string, updates: Partial<InsertProjectFile>): Promise<ProjectFile | undefined> {
    const [file] = await db
      .update(projectFiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(projectFiles.id, id))
      .returning();
    return file;
  }

  async deleteFile(id: string): Promise<boolean> {
    const result = await db.delete(projectFiles).where(eq(projectFiles.id, id));
    return result.rowCount > 0;
  }

  // Project member operations
  async addProjectMember(member: InsertProjectMember): Promise<ProjectMember> {
    const [newMember] = await db.insert(projectMembers).values(member).returning();
    return newMember;
  }

  async getProjectMembers(projectId: string): Promise<ProjectMember[]> {
    return await db
      .select()
      .from(projectMembers)
      .where(eq(projectMembers.projectId, projectId));
  }

  async getUserProjectRole(projectId: string, userId: string): Promise<string | undefined> {
    const [member] = await db
      .select()
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
    return member?.role;
  }

  async removeProjectMember(projectId: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, projectId),
          eq(projectMembers.userId, userId)
        )
      );
    return result.rowCount > 0;
  }

  // AI conversation operations
  async createConversation(conversation: InsertAiConversation): Promise<AiConversation> {
    const [newConversation] = await db.insert(aiConversations).values(conversation).returning();
    return newConversation;
  }

  async getConversation(id: string): Promise<AiConversation | undefined> {
    const [conversation] = await db.select().from(aiConversations).where(eq(aiConversations.id, id));
    return conversation;
  }

  async getConversationsForProject(projectId: string): Promise<AiConversation[]> {
    return await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.projectId, projectId))
      .orderBy(desc(aiConversations.updatedAt));
  }

  async addMessage(message: InsertAiMessage): Promise<AiMessage> {
    const [newMessage] = await db.insert(aiMessages).values(message).returning();
    return newMessage;
  }

  async getMessages(conversationId: string): Promise<AiMessage[]> {
    return await db
      .select()
      .from(aiMessages)
      .where(eq(aiMessages.conversationId, conversationId))
      .orderBy(asc(aiMessages.createdAt));
  }

  // Web search operations
  async saveWebSearch(search: InsertWebSearch): Promise<WebSearch> {
    const [newSearch] = await db.insert(webSearches).values(search).returning();
    return newSearch;
  }

  async getWebSearchHistory(userId: string, projectId?: string): Promise<WebSearch[]> {
    const conditions = projectId 
      ? and(eq(webSearches.userId, userId), eq(webSearches.projectId, projectId))
      : eq(webSearches.userId, userId);
    
    return await db
      .select()
      .from(webSearches)
      .where(conditions)
      .orderBy(desc(webSearches.createdAt))
      .limit(50);
  }
}

export const storage = new DatabaseStorage();
